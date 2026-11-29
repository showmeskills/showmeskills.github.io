export function adjacentSlide(index, step, count) {
  return (index + step + count) % count
}

export function swipeStep(horizontal, vertical) {
  if (Math.abs(horizontal) < 48 || Math.abs(horizontal) < Math.abs(vertical) * 1.25) return 0
  return horizontal < 0 ? 1 : -1
}
