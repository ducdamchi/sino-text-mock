import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: App })

function App() {
  const chapters = [
    { id: 1, file_path: '/ddj-1-fa.json' },
    { id: 2, file_path: '/ddj-2-fa.json' },
  ]
  return (
    <div className="min-h-screen">
      <div className="p-10">
        <h1 className="font-bold">Table of Contents</h1>
        <div>
          {chapters.map((chapter, key) => (
            <Link
              key={key}
              to="/chapters/$id"
              params={{ id: chapter.id.toString() }}
              className="hover:text-blue-600"
            >
              <h1>Chapter {chapter.id}</h1>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

// console.log('pointerRef.current:', pointerRef.current)

// while (p > 0 && p + 1 < segments.length) {
//   const nextStart = segments[p + 1].start
//   const nextNextStart = segments[p + 2].start

//   /* Non-edge case: if current pointer is 2+ away last segment */
//   if (p + 2 < segments.length) {
//     /* if nextStart is not null */
//     if (nextStart !== null) {
//       if (t >= nextStart) {
//         p += 1
//       }

//       /* if nextStart is null */
//     } else {
//       if (t >= nextNextStart) {
//         p += 2
//       }
//     }

//     /* Edge case: if current pointer is 1 away from last segment */
//   } else {
//     // simply break because the last segment will always be a full stop.
//     break
//   }
// }

// while (p > 0) {
//   console.log('second while loop')
//   const currStart = segments[p].start
//   if (currStart !== null && t < currStart + EPS) {
//     p -= 1
//   } else if (currStart === null && p - 2 >= 0) {
//     p -= 2
//   } else {
//     break
//   }
// }

// let activePointer
// if (p >= 0 && p < segments.length) {
//   // if (segments[p].start !== null && segments[p].end !== null) {
//   //   if (t >= segments[p].start - EPS && t < segments[p].end - EPS) {
//   //     activePointer = p
//   //   }
//   // }
//   activePointer = p
// } else {
//   activePointer = -1
// }

// console.log(`p: ${p}, pointerRef: ${pointerRef.current}`)
// if (activePointer !== pointerRef.current) {
//   pointerRef.current = activePointer //update pointerRef for next while loop
//   console.log('setting current index:', activePointer)
//   setCurrentIndex(activePointer)
// }
