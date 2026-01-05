import React, { useState } from 'react'
import { Button } from './ui/button'
import { Spinner } from './ui/spinner'
import { HiMiniSpeakerWave } from 'react-icons/hi2'

type ClickedCharData = {
  character: string
  pinyin: string | null
  audio_url: string
  translation: string | null
} | null

export default function CharPopupCard({
  loading,
  clickedCharData,
}: {
  loading: boolean
  clickedCharData: ClickedCharData
}) {
  const [audioLoading, setAudioLoading] = useState<boolean>(false)

  async function playCharacterAudio(abs_link: string): Promise<void> {
    // If we found an audio URL, attempt to play it right away.
    if (abs_link) {
      // Helper that tries to play a URL and returns true on success.
      const tryPlay = async (url: string) => {
        try {
          setAudioLoading(true)
          const a = new Audio(url)
          a.preload = 'auto'
          // Do not set crossOrigin here; if we set it and the upstream
          // lacks CORS headers, the browser will block the fetch. We'll
          // use a proxied URL (same-origin) when needed instead.
          await a.play()
          // console.log('Playing character audio:', url)
          setAudioLoading(false)
          return true
        } catch (err) {
          console.warn('Play failed for', url, err)
          setAudioLoading(false)
          return false
        }
      }
      // Try to play the upstream URL directly first (may work even without CORS).
      // const directOk = await tryPlay(audio_url_absolute)
      // if (!directOk) {
      // Fallback: route the audio through our backend proxy so it's same-origin
      // and the proxy will set CORS headers.
      const proxied = `/api/zdic/audio?u=${encodeURIComponent(abs_link)}`
      const proxyOk = await tryPlay(proxied)
      if (!proxyOk) {
        console.warn('Proxied playback failed for', abs_link)
      }
    }
  }

  return (
    <div>
      {loading && (
        <div className="flex items-center justify-center">
          <Button variant="ghost">
            <Spinner className="size-6" /> Fetching data...
          </Button>
        </div>
      )}

      {!loading && clickedCharData && (
        <div className="text-xl p-2 flex flex-col gap-2">
          <div className="border-b-1 pb-2 flex justify-between">
            <a
              className="hover:text-blue-800 flex gap-1 items-center justify-start"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://www.zdic.net/hans/${encodeURIComponent(clickedCharData.character)}`}
            >
              <span className="font-bold text-2xl">
                {clickedCharData.character}
              </span>
              <span className="">{`[${clickedCharData.pinyin}]`}</span>
            </a>
            <Button
              size="sm"
              variant={'ghost'}
              onClick={() => {
                playCharacterAudio(clickedCharData.audio_url)
              }}
            >
              {audioLoading && <Spinner />}
              <HiMiniSpeakerWave className="" />
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <div>{clickedCharData.translation}</div>
            <div className="text-xs">
              powered by{' '}
              <a
                className="hover:text-blue-800"
                target="_blank"
                rel="noopener noreferrer"
                href={`https://www.zdic.net`}
              >
                zdic.net
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
