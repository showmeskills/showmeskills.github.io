export const filmLanguageChange='terry:film-language-change'

const column={en:0,zh:1}

// Start times (English, Chinese) of matching lines in the two finished cuts.
const cues=[
  [0,0], [4.32,9.36], [7.89,12.89],
  [11.95,17.81], [15.05,22.85],
  [20.31,27.02], [23.53,29.64], [25.95,33.04],
  [28.99,36.14], [29.72,37.75], [35.33,42.94], // Terry, scale, custom agents
  [39.12,46.46], [42.21,49.57], [47.04,56.82],
  [53.23,62.62], [56.49,68.16], [58.86,70.97],
  [62.71,76.49], [66.44,83.89], [68.07,87.30], // With U
  [72.47,90.61], [76.54,93.32], [79.97,97.79],
  [82.65,100.37], [85.85,105.51], [87.21,106.88],
]

export function matchingFilmTime(seconds,from,to){
  if(!Number.isFinite(seconds)||!Object.hasOwn(column,from)||!Object.hasOwn(column,to))return null
  const source=column[from], target=column[to]
  const end=cues.at(-1)
  // Older records stored the final playback time instead of resetting it.
  // The durations in the cue table are rounded to centiseconds.
  if(seconds>=end[source]-.005)return 0
  const position=Math.max(0,seconds)
  const next=cues.findIndex(cue=>cue[source]>=position)
  if(next===0)return 0
  const a=cues[next-1], b=cues[next]
  const progress=(position-a[source])/(b[source]-a[source])
  return Math.min(a[target]+progress*(b[target]-a[target]),end[target]-.25)
}
