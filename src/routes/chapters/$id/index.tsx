import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import * as cheerio from 'cheerio'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import ToggleTwo from '@/components/ToggleTwo'
import CharPopupCard from '@/components/CharPopupCard'
import { IoPlayOutline } from 'react-icons/io5'
import { MdKeyboardArrowLeft, MdKeyboardArrowRight } from 'react-icons/md'
import { AuthorPicker } from '@/components/AuthorPicker'

import { VscWholeWord } from 'react-icons/vsc'
import { BsTextParagraph } from 'react-icons/bs'

// exported mutable variable to hold the current chapter id set by the loader
let chapter_id: string | null = null
type LoaderParams = { params: { id: string } }
const loaderFn = ({ params }: LoaderParams) => {
  // set the module-level chapter_id so other modules can read it if needed
  chapter_id = params.id
  console.log('chapter_id: ', chapter_id)
  return { chapter_id }
}

export const Route = createFileRoute('/chapters/$id/')({
  component: RouteComponent,
  loader: ({ params }) => loaderFn({ params }),
})

type RawSegment = { text: string; start: number | null; end: number | null }
type TimedSegment = RawSegment & { rawIndex: number }
type RawSegmentWithIndex = RawSegment & { rawIndex: number }
type FAJson = { characters?: RawSegment[]; words?: unknown[]; loss?: number }
type ClickedCharData = {
  character: string
  pinyin: string | null
  audio_url: string
  translation: string | null
} | null

function buildTimedMappings(raw: RawSegment[]) {
  // Build timed array with rawIndex attached and only include entries with numeric start/end
  const timed: TimedSegment[] = raw
    .map((s, i) => ({ ...s, rawIndex: i }))
    .filter((s) => s.start !== null && s.end !== null)
    .sort((a, b) => a.start! - b.start!) // non-null asserted for sort

  // console.log('timed segments:', timed)

  // timedIndex -> rawIndex (just timed.map(s => s.rawIndex))
  const timedToRaw = timed.map((s) => s.rawIndex)
  // console.log('timed to raw mapping:', timedToRaw)

  // rawIndex -> timedIndex (or -1 if raw has no timing)
  const rawToTimed = new Array<number>(raw.length).fill(-1)
  timed.forEach((s, timedIdx) => {
    rawToTimed[s.rawIndex] = timedIdx
  })

  // Group characters by sentence: split on full stop (。)
  // Each item in rawBySentence includes the original rawIndex so indices match
  const rawBySentence: RawSegmentWithIndex[][] = []
  let currentSentence: RawSegmentWithIndex[] = []

  for (let i = 0; i < raw.length; i++) {
    const segment = raw[i]
    const segmentWithIndex: RawSegmentWithIndex = { ...segment, rawIndex: i }
    currentSentence.push(segmentWithIndex)
    // Check if this segment is a full stop
    if (segment.text === '。') {
      rawBySentence.push(currentSentence)
      currentSentence = []
    }
  }

  // Push any remaining characters (in case the text doesn't end with a full stop)
  if (currentSentence.length > 0) {
    rawBySentence.push(currentSentence)
  }

  // console.log('raw to timed mapping:', rawToTimed)
  // console.log(rawBySentence)

  return { timed, timedToRaw, rawToTimed, rawBySentence }
}

function RouteComponent() {
  const loaderData = Route.useLoaderData()
  const chapterId = parseInt(loaderData.chapter_id, 10)
  // console.log('chapterId: ', chapterId)
  const [segments, setSegments] = useState<RawSegment[]>([])
  const timedRef = useRef<TimedSegment[]>([])
  const timedToRawRef = useRef<number[]>([])
  const rawToTimedRef = useRef<number[]>([])
  const rawBySentenceRef = useRef<RawSegmentWithIndex[][]>([])
  // const [chapterId, setChapterId] = useState<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState<number | null>(null)

  const [clickedChar, setClickedChar] = useState<number | null>(null)
  const [clickedCharData, setClickedCharData] =
    useState<ClickedCharData | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  // compute audio URL from the stateful chapterId so UI updates correctly
  const audioUrl: string = chapterId ? `/ddj-${chapterId}.mp3` : ''
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const pointerRef = useRef<number>(0)
  const EPS: number = 0.00001 //epsilon value to handle delays
  const translations = [
    {
      author_id: 1,
      author_name: 'D. C. Lau',
      translation: [
        {
          id: 1,
          num_sentences: 6,
          sentences: [
            {
              id: 1,
              text: `The way that can be spoken of\nIs not the constant way.`,
            },
            {
              id: 2,
              text: `The name that can be named\nIs not the constant name.`,
            },
            {
              id: 3,
              text: `The nameless was the beginning of heaven and earth;\nThe named was the mother of the myriad creatures.`,
            },
            {
              id: 4,
              text: `Hence always rid yourself of desires in order to observe its secrets;\nBut always allow yourself to have desires in order to observe its manifestations.`,
            },
            {
              id: 5,
              text: `These two are the same\nBut diverge in name as they issue forth.\nBeing the same they are called mysteries.`,
            },
            {
              id: 6,
              text: `Mystery upon mystery -\nThe gateway of the manifold secrets.`,
            },
          ],
        },
        {
          id: 2,
          num_sentences: 6,
          sentences: [
            {
              id: 1,
              text: `The whole world recognizes the beautiful as the beautiful, yet this is only the ugly.`,
            },
            {
              id: 2,
              text: `The whole world recognizes the good as the good, yet this is only the bad.`,
            },
            {
              id: 3,
              text: `Thus Something and Nothing produce each other;\nThe difficult and the easy complement each other;\nThe long and the short off-set each other;\nThe high and the low incline towards each other;\nNote and sound harmonize with each other;\nBefore and after follow each other.`,
            },
            {
              id: 4,
              text: `Therefore the sage keeps to the deed that consists in taking no action and practises the teaching that uses no words.\nThe myriad creatures rise from it yet it claims no authority;\nIt gives them life yet claims no possession.`,
            },
            {
              id: 5,
              text: `It benefits them yet exacts no gratitude;\nIt accomplishes its task yet lays claim to no merit.`,
            },
            {
              id: 6,
              text: `It is because it lays claim to no merit\nThat its merit never deserts it.`,
            },
          ],
        },
      ],
    },
    {
      author_id: 2,
      author_name: 'Ursula K. Le Guin',
      translation: [
        {
          id: 1,
          num_sentences: 6,
          sentences: [
            {
              id: 1,
              text: `The way you can go\nisn’t the real way.`,
            },
            {
              id: 2,
              text: `The name you can say\nisn’t the real name.`,
            },
            {
              id: 3,
              text: `Heaven and earth\nbegin in the unnamed:\nname’s the mother\nof the ten thousand things.`,
            },
            {
              id: 4,
              text: `So the unwanting soul\nsees what’s hidden,\nand the ever-wanting soul\nsees only what it wants.`,
            },
            {
              id: 5,
              text: `Two things, one origin,\nbut different in name,\nwhose identity is mystery.`,
            },
            {
              id: 6,
              text: `Mystery of all mysteries!\nThe door to the hidden.`,
            },
          ],
        },
        {
          id: 2,
          num_sentences: 6,
          sentences: [
            {
              id: 1,
              text: `Everybody on earth knowing\nthat beauty is beautiful\nmakes ugliness.`,
            },
            {
              id: 2,
              text: `Everybody knowing\nthat goodness is good\nmakes wickedness.`,
            },
            {
              id: 3,
              text: `For being and nonbeing\narise together;\nhard and easy\ncomplete each other;\nlong and short\nshape each other;\nhigh and low\ndepend on each other;\nnote and voice\nmake the music together;\nbefore and after\nfollow each other.`,
            },
            {
              id: 4,
              text: `That’s why the wise soul\ndoes without doing,\nteaches without talking.\nThe things of this world\nexist, they are;\nyou can’t refuse them.`,
            },
            {
              id: 5,
              text: `To bear and not to own;\nto act and not lay claim;\nto do the work and let it go:`,
            },
            {
              id: 6,
              text: `for just letting it go\nis what makes it stay.`,
            },
          ],
        },
      ],
    },
  ]

  const [selectedAuthors, setSelectedAuthors] = useState<number[]>([1])

  const [viewMode, setViewMode] = useState<string>('Chapter')

  const onTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio) return

    const t = audio.currentTime
    let p = pointerRef.current
    const timed = timedRef.current

    if (p < 0) p = 0

    // fast-forward common case
    while (p + 1 < timed.length && t >= timed[p + 1].start! - EPS) {
      p++
    }

    // step backwards if needed (seek back)
    while (p > 0 && t < timed[p].start! - EPS) {
      p--
    }

    if (p !== pointerRef.current) {
      // map to raw index and set highlight
      const rawIdx = timed[p].rawIndex
      pointerRef.current = p
      setCurrentIndex(rawIdx)
    }
  }

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await fetch(`/ddj-${chapterId}-fa.json`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = (await res.json()) as FAJson

        // Or keep full segments (text + times)
        const charSegments: RawSegment[] = (data.characters ?? []).map((c) => ({
          text: String(c.text),
          start: c.start == null ? null : Number(c.start),
          end: c.end == null ? null : Number(c.end),
        }))

        if (!mounted) return
        setSegments(charSegments)

        const { timed, timedToRaw, rawToTimed, rawBySentence } =
          buildTimedMappings(charSegments)

        timedRef.current = timed
        timedToRawRef.current = timedToRaw
        rawToTimedRef.current = rawToTimed
        rawBySentenceRef.current = rawBySentence
      } catch (e: any) {
        if (!mounted) return
        setError(e?.message ?? String(e))
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [loaderData])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.addEventListener('timeupdate', onTimeUpdate)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
    }
  }, [onTimeUpdate])

  // Scroll the highlighted character into view smoothly
  useEffect(() => {
    if (currentIndex === null) return

    // Find the span element with data-index matching currentIndex
    const highlightedSpan = document.querySelector(
      `span[data-index="${currentIndex}"]`,
    )
    if (highlightedSpan) {
      highlightedSpan.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      })
    }
  }, [currentIndex])

  function charIsPunctuation(charIdx: number): boolean {
    if (rawToTimedRef.current) {
      // console.log(rawToTimedRef.current[charIdx])
      if (rawToTimedRef.current[charIdx] === -1) return true
    }
    return false
  }

  async function getCharacterData(
    char: string,
  ): Promise<ClickedCharData | undefined> {
    try {
      // 1. Construct URL and Fetch HTML
      // const url = `https://www.zdic.net/hans/${encodeURIComponent(char)}`

      setLoading(true)
      // console.log('encoded character: ', encodeURIComponent(char))
      const res = await fetch(`/api/zdic/hans/${encodeURIComponent(char)}`)
      const html = await res.text()
      const $ = cheerio.load(html)

      // 2. Extract Pinyin
      // Zdic stores pinyin in a div with class 'z_d'
      // const pinyinText = $('.z_d').first().text().trim()

      const audioAnchor = $('a.audio_play_button[title*="拼音"]').first()

      let character_audio_url = ''
      let audio_url_absolute = ''
      let character_audio_token: string | null = null
      let extractedText = ''

      if (audioAnchor && audioAnchor.length) {
        // 2) read the data-src-mp3 attribute
        const raw = audioAnchor.attr('data-src-mp3') ?? ''

        // 3) remove the first two leading slashes '//' if present
        // (this turns a protocol-relative url like //img.zdic.net/... into img.zdic.net/...)
        character_audio_url = raw.startsWith('//') ? raw.slice(2) : raw

        // optional: if you want an absolute URL usable by fetch/play:
        audio_url_absolute = character_audio_url.startsWith('http')
          ? character_audio_url
          : 'https:' + (raw.startsWith('//') ? raw : '//' + character_audio_url)

        // 4) extract the token between the final '/' and '.mp3'
        // matches the last path segment before .mp3 (handles query strings too)
        const m = character_audio_url.match(/\/([^\/?#]+?)\.mp3(?:[?#].*)?$/)
        if (m) {
          character_audio_token = m[1] // e.g. 'string_to_be_extracted'
        }
      }

      // 3. Extract English Translation
      // Search the basic explanation section for the "英语" label
      // let english = ''
      // $('.dicpy').each((i, el) => {
      //   const text = $(el).text()
      //   if (text.includes('英语')) {
      //     english = text.replace('英语', '').trim()
      //   }
      // })

      // 1. Find the span that contains "英语"
      const targetSpan = $('span').filter(function () {
        return $(this).text().trim() === '英语'
      })
      if (targetSpan.length > 0) {
        // CASE A: Text is in the SAME <p> (next sibling)
        const sibling = targetSpan[0].nextSibling
        if (sibling && 'nodeType' in sibling && sibling.nodeType === 3) {
          extractedText = (sibling as any).data.trim()
        }

        // CASE B: Text is in the NEXT <p> (sibling of the parent)
        // If extractedText is still empty, check the next element
        if (!extractedText) {
          const nextParagraph = targetSpan.parent().next('p')
          if (nextParagraph.length > 0) {
            extractedText = nextParagraph.text().trim()
          }
        }

        // console.log('Extracted English:', extractedText)
      }

      // 4. Generate Audio Link
      // Map common tone marks to numbers (e.g., à -> a4)
      // const audioLink = generateAudioUrl(pinyinText)
      console.log(
        `char: ${char}, pinyin: ${character_audio_token}, audio_url: ${audio_url_absolute}, translation: ${extractedText}`,
      )

      setLoading(false)
      return {
        character: char,
        pinyin: character_audio_token,
        audio_url: audio_url_absolute,
        translation:
          extractedText !== '' ? extractedText : 'Error loading translation.',
        // english: english,
        // audio: audioLink,
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error fetching data:', error.message)
      } else {
        console.error('Error fetching data:', String(error))
      }
    }
  }

  function playAudioFromSentence(sentenceIndex: number) {
    const sentences = rawBySentenceRef.current
    const audio = audioRef.current
    if (sentences && audio) {
      const startTime = sentences[sentenceIndex][0].start
      if (startTime !== null && typeof startTime === 'number') {
        audio.currentTime = startTime
        audio.play().catch((err) => {
          console.warn('Failed to play audio:', err)
        })
      } else {
        console.warn('Invalid startTime for sentence:', sentenceIndex)
      }
    }
  }

  // useEffect(() => {
  //   // console.log('authorId: ', authorId)
  //   console.log('selected authors: ', selectedAuthors)
  // }, [selectedAuthors])

  return (
    <div className="min-h-screen mb-20 mt-10">
      <div className="w-full flex items-center justify-center p-5 gap-2">
        <Button variant="ghost" size="icon-lg">
          {chapterId > 1 && (
            <Link
              className="w-full h-full flex items-center justify-center"
              to="/chapters/$id"
              params={{ id: (chapterId - 1).toString() }}
            >
              <MdKeyboardArrowLeft />
            </Link>
          )}
        </Button>
        <h1 className="">Chapter {chapterId}</h1>
        {chapterId < 81 && (
          <Button variant="ghost" size="icon-lg">
            <Link
              className="w-full h-full flex items-center justify-center"
              to="/chapters/$id"
              params={{ id: (chapterId + 1).toString() }}
            >
              <MdKeyboardArrowRight />
            </Link>
          </Button>
        )}
      </div>

      <div className="">
        <ToggleTwo
          state={viewMode}
          setState={setViewMode}
          stateDetails={{
            1: {
              value: 'Chapter',
              label: (
                <span className="flex items-center justify-center gap-2">
                  Per Chapter
                  <BsTextParagraph className="text-xl" />
                </span>
              ),
            },
            2: {
              value: 'Sentence',
              label: (
                <span className="flex items-center justify-center gap-2">
                  Per Sentence
                  <VscWholeWord className="text-xl" />
                </span>
              ),
            },
          }}
          label="View Mode"
        />
      </div>

      <div className="ml-20 mr-20 mt-10">
        <AuthorPicker
          translations={translations}
          selectedAuthors={selectedAuthors}
          setSelectedAuthors={setSelectedAuthors}
          // authorId={authorId}
          // setAuthorId={setAuthorId}
        />
      </div>

      {viewMode === 'Chapter' && (
        <div className="border-0 p-10 flex flex-col gap-2 w-full">
          <div className="w-full flex justify-around">
            {selectedAuthors.map(
              (authorId) =>
                selectedAuthors.length > 0 && (
                  <div
                    key={authorId}
                    className="p-10 whitespace-pre-wrap border-r-1 flex "
                    style={{
                      width: `calc(100% / ${selectedAuthors.length + 1})`,
                    }}
                  >
                    <div className="mb-15">
                      {selectedAuthors.length > 1 && (
                        <div className="font-bold mb-2">
                          {translations[authorId - 1].author_name}
                        </div>
                      )}
                      {translations[authorId - 1].translation[
                        chapterId - 1
                      ].sentences.map((sentence, key) => (
                        <div key={`${authorId}-${key}`}>
                          <div className="mb-4">{sentence.text}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
            )}

            <div
              className="dao-main-font [writing-mode:vertical-rl] max-w-[20rem] max-h-[50rem] p-5 pt-10 flex items-center flex items-center justify-center border-0"
              style={{ width: `calc(100% / ${selectedAuthors.length + 1})` }}
            >
              <div className="">
                {segments.map((segment, index) => (
                  <Popover key={index}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          if (!charIsPunctuation(index)) {
                            setClickedChar(index)
                            getCharacterData(segment.text).then((data) => {
                              setClickedCharData(data ?? null)
                            })
                          }
                        }}
                      >
                        <span
                          data-index={index}
                          style={{
                            color: index === currentIndex ? 'red' : 'black',
                          }}
                          className="text-4xl cursor-pointer transition-all ease-out duration-100 relative"
                        >
                          {segment.text}
                        </span>
                      </Button>
                    </PopoverTrigger>
                    {clickedChar === index && (
                      <PopoverContent>
                        <CharPopupCard
                          loading={loading}
                          clickedCharData={clickedCharData}
                        />
                      </PopoverContent>
                    )}
                  </Popover>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {viewMode === 'Sentence' && (
        <div className="border-0 p-10 w-full">
          {rawBySentenceRef.current &&
            rawBySentenceRef.current.map((sentence, sentenceIndex) => (
              <div key={sentenceIndex} className="flex border-b-1 ">
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    onClick={() => playAudioFromSentence(sentenceIndex)}
                  >
                    <IoPlayOutline />
                  </Button>
                </div>
                <div className="p-5 flex flex-col items-start justify-center gap-0">
                  <div className="text-4xl dao-main-font p-2">
                    {sentence.map((char, index) => (
                      <Popover key={index}>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="icon-lg">
                            <span
                              data-index={char.rawIndex}
                              style={{
                                color:
                                  char.rawIndex === currentIndex
                                    ? 'red'
                                    : 'black',
                              }}
                              className="text-4xl cursor-pointer transition-all ease-out duration-100 relative"
                              onClick={() => {
                                if (!charIsPunctuation(char.rawIndex)) {
                                  setClickedChar(char.rawIndex)
                                  getCharacterData(char.text).then((data) => {
                                    setClickedCharData(data ?? null)
                                  })
                                }
                              }}
                            >
                              {char.text}
                            </span>
                          </Button>
                        </PopoverTrigger>
                        {clickedChar === char.rawIndex && (
                          <PopoverContent>
                            <CharPopupCard
                              loading={loading}
                              clickedCharData={clickedCharData}
                            />
                          </PopoverContent>
                        )}
                      </Popover>
                    ))}
                  </div>
                  <div className="p-4 pt-0 whitespace-pre-wrap">
                    {selectedAuthors.map((authorId) => (
                      <div key={authorId} className="mt-8">
                        {selectedAuthors.length > 1 && (
                          <div className="font-bold mb-2">
                            {translations[authorId - 1].author_name}
                          </div>
                        )}
                        {
                          translations[authorId - 1].translation[chapterId - 1]
                            .sentences[sentenceIndex]?.text
                        }
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}
      <div className="border-1 p-5 flex flex-col gap-2 w-full fixed bottom-0 bg-black">
        {/* <h1>Audio Player</h1> */}
        <audio ref={audioRef} controls src={audioUrl} className="w-full" />
      </div>
    </div>
  )
}
