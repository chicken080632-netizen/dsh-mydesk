// 根据卡片类型打开对应的灵感详情页。
import React from 'react'
import { ArtStudio } from './art.jsx'
import { closeItem, useDesk } from './desk.js'
import { revealCard } from './focus-motion.js'
import { GalleryStudio } from './gallery.jsx'
import { t } from './i18n.js'
import { RecordStudio } from './record.jsx'

export function Studio() {
  const id = useDesk(s => s.focusId)
  const item = useDesk(s => s.state?.items.find(i => i.id === s.focusId))
  const origin = useDesk(s => s.sheetOrigin)
  const ref = React.useRef(null)
  const scrim = React.useRef(null)
  const sourcePreview = React.useRef(null)

  // 从卡片的位置展开成整个工作区
  React.useLayoutEffect(() => {
    const sheet = ref.current
    if (!sheet) return
    return revealCard(sheet, origin, {
      scrim: scrim.current,
      sourcePreview: sourcePreview.current,
      header: sheet.querySelector('.myd-art-head, .myd-rec-head'),
      detail: sheet.querySelectorAll('.myd-art-stage, .myd-rec-scroll, .myd-rec-foot, .myd-gal-main > :not(header)'),
      side: sheet.querySelector('.myd-art-panel, .myd-gal-panel'),
    })
  }, [id, origin])

  React.useEffect(() => {
    if (!id) return undefined
    const onKey = (event) => {
      // 有格子放大或大图打开时，Esc 只收回它们
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('.myd-tile.is-open,.myd-viewer') && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) closeItem()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id])

  // 打开的这条被删掉或撤销掉时，退回灵感墙，不留空白页
  React.useEffect(() => { if (id && !item) closeItem() }, [id, item])
  if (!item) return null
  const isMedia = item.kind === 'image' || item.kind === 'video'
  const isGallery = item.kind === 'gallery'
  return (
    <>
      {origin ? <div ref={scrim} className="myd-focus-scrim" aria-hidden="true" /> : null}
      <div className={`myd-studio is-${isMedia ? 'art' : isGallery ? 'gallery' : 'record'}`} ref={ref} role="dialog" aria-label={t('灵感')}>
        {isMedia ? <ArtStudio key={item.id} item={item} /> : isGallery ? <GalleryStudio item={item} /> : <RecordStudio item={item} />}
      </div>
      {origin?.source ? <div ref={sourcePreview} className="myd-focus-source" aria-hidden="true" /> : null}
    </>
  )
}
