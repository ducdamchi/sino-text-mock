import express from 'express'
import axios from 'axios'

const app = express()
const PORT = process.env.PORT || 4000

// Basic CORS handling for dev and direct requests from the browser.
// When using the Vite proxy this isn't strictly necessary, but it's
// convenient when testing the backend directly at :4000.
app.use((req, res, next) => {
  // Allow only dev frontend origin; change in production as needed.
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:3000')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

app.get('/api/zdic/hans/:char', async (req, res) => {
  const char = req.params.char
  const url = `https://www.zdic.net/hans/${encodeURIComponent(char)}`
  console.log(url)
  try {
    const resp = await axios.get(url, {
      headers: { 'User-Agent': 'daodejing-mock/1.0' },
      timeout: 10000,
      responseType: 'text',
    })
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(resp.data)
  } catch (err) {
    console.error('Proxy error', err?.message ?? err)
    res.status(502).send('Upstream fetch failed')
  }
})

// Proxy audio files (stream) so the frontend can fetch them same-origin and avoid CORS issues.
// Usage: /api/zdic/audio?u=<encoded-upstream-audio-url>
app.get('/api/zdic/audio', async (req, res) => {
  const u = req.query.u
  if (!u)
    return res.status(400).send('Missing query param `u` (upstream audio URL)')

  let url = String(u)
  // If the client double-encoded the URL (common when encodeURIComponent is used
  // on a URL that already contains percent-escapes), try to decode once.
  try {
    const decoded = decodeURIComponent(url)
    // If decoding changed the string, prefer the decoded one.
    if (decoded !== url) url = decoded
  } catch (e) {
    // ignore decode errors and use original
  }
  console.log('Audio proxy fetching:', url)
  try {
    // Basic host allowlist to avoid turning this into an open proxy.
    try {
      const parsed = new URL(url)
      const host = parsed.hostname
      if (!host.endsWith('zdic.net') && host !== 'img.zdic.net') {
        console.warn('Blocked audio proxy request to disallowed host:', host)
        return res.status(400).send('Upstream host not allowed')
      }
    } catch (parseErr) {
      console.warn('Invalid upstream audio URL:', url)
      return res.status(400).send('Invalid upstream audio URL')
    }
    const resp = await axios.get(url, {
      responseType: 'stream',
      headers: { 'User-Agent': 'daodejing-mock/1.0' },
      timeout: 15000,
    })

    // forward content-type if available
    const contentType = resp.headers['content-type'] || 'audio/mpeg'
    res.setHeader('Content-Type', contentType)
    // Ensure CORS is allowed to the dev frontend
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:3000')
    // Stream the audio upstream -> downstream
    resp.data.pipe(res)
  } catch (err) {
    console.error('Audio proxy error', err?.message ?? err)
    res.status(502).send('Upstream audio fetch failed')
  }
})

app.listen(PORT, () =>
  console.log(`Proxy listening on http://localhost:${PORT}`),
)
