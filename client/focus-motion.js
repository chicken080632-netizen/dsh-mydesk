import { reducedMotion } from './util.js'

// 对焦展开沿用 Codex 预览里第二套方案的关键帧、时间和缓动。
const cubic = 'cubic-bezier(.2,.77,.25,1)'
const timingScale = 2

function inset(top, right, bottom, left, round) {
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${round}px)`
}

export function cardOrigin(element) {
  if (!element) return null
  const { left, top, width, height } = element.getBoundingClientRect()
  return width && height ? {
    x: left, y: top, w: width, h: height, layoutWidth: element.offsetWidth, source: element,
  } : null
}

// React 替换就地编辑的卡片时，保留一个只用于对焦的静态副本。
function sourceFor(container, source, { x, y, width, height, layoutWidth }) {
  if (!source || source.isConnected || !container) return source
  container.inert = true
  Object.assign(container.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` })
  const copy = source.cloneNode(true)
  copy.removeAttribute('id')
  for (const child of copy.querySelectorAll('[id]')) child.removeAttribute('id')
  const naturalWidth = layoutWidth || width
  Object.assign(copy.style, { width: `${naturalWidth}px`, zoom: width / naturalWidth })
  container.append(copy)
  return copy
}

export function revealCard(sheet, origin, { scrim, sourcePreview, inline = false, header, detail = [], side } = {}) {
  if (!sheet?.animate || reducedMotion()) return
  const active = []
  function play(element, frames, duration, delay = 0) {
    if (!element) return
    const animation = element.animate(frames, {
      duration: duration * timingScale,
      delay: delay * timingScale,
      easing: cubic,
      fill: 'both',
    })
    active.push(animation)
    return animation
  }

  let proxy
  let last
  if (origin) {
    const to = sheet.getBoundingClientRect()
    // DOMRect 是视口坐标，缩放画布上的就地编辑器需要换回自身坐标。
    const sx = to.width / sheet.offsetWidth || 1
    const sy = to.height / sheet.offsetHeight || 1
    const x = (origin.x - to.left) / sx
    const y = (origin.y - to.top) / sy
    const width = origin.w / sx
    const height = origin.h / sy
    const delay = 125
    const duration = 355
    const start = inset(y, (to.right - origin.x - origin.w) / sx, (to.bottom - origin.y - origin.h) / sy, x, 16)
    const finished = inset(0, 0, 0, 0, inline ? 16 : 0)
    const selected = sourceFor(sourcePreview, origin.source, { x, y, width, height, layoutWidth: origin.layoutWidth })
    if (selected !== origin.source) proxy = selected
    const fromInline = !inline && origin.source?.hasAttribute('data-inline')

    play(selected, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.28)' }, { filter: 'brightness(1)' }], 165)
    play(sheet, [{ clipPath: start, opacity: 0 }, { clipPath: start, opacity: 1, offset: .1 }, { clipPath: finished, opacity: 1 }], duration, delay)
    play(scrim, [{ opacity: fromInline ? .34 : 0 }, { opacity: .48 }], 160)
    play(header, [{ opacity: 0 }, { opacity: 1 }], 170, delay + 95)
    for (const region of detail) {
      play(region, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], 200, delay + 120)
    }
    play(side, [{ opacity: 0, transform: 'translateX(8px)' }, { opacity: 1, transform: 'none' }], 180, delay + 225)
    last = active.reduce((longest, animation) => (
      !longest || animation.effect.getComputedTiming().endTime > longest.effect.getComputedTiming().endTime
        ? animation : longest
    ), null)
  } else {
    last = play(sheet, [{ opacity: 0 }, { opacity: 1 }], 230)
  }

  const clear = () => {
    for (const animation of active) animation.cancel()
    proxy?.remove()
  }
  if (last) last.onfinish = clear
  return clear
}
