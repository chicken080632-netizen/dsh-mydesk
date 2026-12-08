// 画布上的二级页：笔记、金句就地放大成一张能直接改的卡片，不跳到全屏。
// 还留在基础画布上（相机、别的卡片都还在），再点「放大到全屏」才是三级（RecordStudio）。
import React from 'react'
import { closeInline, dispatchOps, editNote, getDesk, openItem, saveNote, useDesk } from './desk.js'
import { cardOrigin, revealCard } from './focus-motion.js'
import { t } from './i18n.js'
import { Grow, IconButton } from './ui.jsx'
import { KIND_LABEL, fmtWhen, textLength } from './util.js'

export function InlineCard({ item }) {
  const kind = item.kind
  const id = item.id
  const isNote = kind === 'note'
  const draft = useDesk(s => s.noteDrafts[id])
  const origin = useDesk(s => s.sheetOrigin)
  const sheet = React.useRef(null)
  const sourcePreview = React.useRef(null)
  React.useLayoutEffect(() => {
    const card = sheet.current
    if (!card) return
    return revealCard(card, origin, {
      sourcePreview: sourcePreview.current,
      inline: true,
      header: card.querySelector('.myd-inline-head'),
      detail: card.querySelectorAll('textarea, .myd-inline-foot'),
    })
  }, [id, origin])
  const title = item.title || t(KIND_LABEL[kind])
  const commit = fields => dispatchOps([{ op: 'update_item', id: item.id, ...fields }], { label: t('改《{title}》', { title }), silent: true })
  const noteTitle = draft?.title ?? item.title ?? ''
  const noteBody = draft?.body ?? item.body ?? ''
  const words = textLength(noteTitle) + textLength(noteBody)
  React.useEffect(() => {
    if (isNote) return () => { void saveNote(id) }
  }, [id, isNote])

  const leave = async action => {
    if (isNote && !(await saveNote(id))) return
    if (getDesk().inlineId === id) action()
  }
  // 就地删除：服务端留一步撤销
  const remove = async () => {
    if (isNote && !(await saveNote(id))) return
    if (getDesk().inlineId !== id) return
    closeInline()
    await dispatchOps([{ op: 'delete_item', id: item.id }], { label: t('删除《{title}》', { title }) })
  }

  return (
    <div className="myd-inline-transition">
      {origin?.source ? <div ref={sourcePreview} className="myd-focus-source" aria-hidden="true" /> : null}
      <article ref={sheet} className={`myd-inline kind-${kind}`} data-inline={item.id}>
        <header className="myd-inline-head">
          <span className="myd-inline-kind">
            <i className="myd-dot myd-kind-dot" aria-hidden="true" />
            {t(KIND_LABEL[kind])}
          </span>
          <span className="myd-inline-time">{fmtWhen(item.createdAt)}</span>
          <span className="myd-inline-gap" />
          <IconButton icon="expand" label={t('放大到全屏')} onClick={() => leave(() => openItem(id, cardOrigin(sheet.current)))} />
          <IconButton icon="trash" label={t('删除卡片')} onClick={remove} />
          <IconButton icon="close" label={t('收起')} onClick={() => leave(closeInline)} />
        </header>

        {kind === 'quote' ? (
          <Grow className="myd-inline-quote" label={t('金句')} placeholder={t('写一句值得记住的话')} value={item.title} onCommit={next => commit({ title: next })} />
        ) : (
          <>
            <Grow className="myd-inline-title" label={t('标题')} placeholder={t('标题')} value={noteTitle} maxLength={40000} onChange={next => editNote(id, 'title', next)} onBlur={() => saveNote(id)} />
            <Grow className="myd-inline-body" label={t('正文')} placeholder={t('写点什么')} value={noteBody} maxLength={40000} onChange={next => editNote(id, 'body', next)} onBlur={() => saveNote(id)} />
          </>
        )}

        <footer className="myd-inline-foot">
          <span>{t('{n} 字', { n: words })}</span>
          <span className="myd-inline-dot" aria-hidden="true">·</span>
          <span>{t(isNote ? (draft ? '等待保存…' : '改动自动保存') : '改动在失焦时自动保存')}</span>
        </footer>
      </article>
    </div>
  )
}
