import { useEffect, useRef, useState } from 'react'
import { COURSE } from './course.js'
import { useTranslation } from 'react-i18next'

const recordKey = 'pieqianqiu-spring-records'
function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(recordKey))
    if (Number.isSafeInteger(saved?.strokes) && saved.strokes > 0 &&
      Number.isSafeInteger(saved.score) && saved.score >= 0) return saved
  } catch { /* Storage may be unavailable in a private window. */ }
  return null
}

function Trophy() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 27" shapeRendering="crispEdges">
      <path fill="#233b50" d="M7 1h18v3h6v7h-2v3h-3v2h-5v2h-2v3h4v2h2v4H7v-4h2v-2h4v-3h-2v-2H6v-2H3v-3H1V4h6z"/>
      <path fill="#ffb239" d="M3 6h5v2H5v3h2v1h3v2H7v-1H5v-2H3zm26 0h-5v2h3v3h-2v1h-3v2h3v-1h2v-2h2zM9 3h14v9h-2v2h-2v2h-2v6h-2v-6h-2v-2h-2v-2H9z"/>
      <path fill="#ffe16e" d="M9 3h12v8h-2v3h-6v-2h-2v-2H9zm2 20h10v2H11z"/>
      <path fill="#fff8dc" d="M15 4h2v3h3v2h-3v3h-2V9h-3V7h3z"/>
    </svg>
  )
}

export function Finish({ status, onSkip, onRestart, onMenu }) {
  const { t } = useTranslation()
  const [previous] = useState(loadRecords)
  const { strokes, score, resultsReady } = status
  const bestThrows = Math.min(previous?.strokes ?? strokes, strokes)
  const bestScore = Math.max(previous?.score ?? score, score)
  const primary = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem(recordKey, JSON.stringify({ strokes: bestThrows, score: bestScore }))
    } catch { /* The current result is still available without storage. */ }
  }, [bestThrows, bestScore])

  useEffect(() => {
    primary.current?.focus({ preventScroll: true })
  }, [resultsReady])

  if (!resultsReady) return (
    <div className="finish-intro">
      <h2>{t('victory')}</h2>
      <button className="reset" ref={primary} onClick={onSkip}>{t('skip')} ▸</button>
    </div>
  )

  return (
    <div className="victory">
      <section className="scorecard" aria-labelledby="finish-title">
        <header>{t('stage')} · {COURSE.hole - COURSE.start} m</header>
        <h2 id="finish-title"><Trophy />{t('victory')}</h2>
        <div className="finish-stats">
          {[[t('throws'), strokes, bestThrows, previous && strokes < previous.strokes],
            [t('score'), score, bestScore, previous && score > previous.score]].map(([label, value, best, improved]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small className={improved ? 'record' : ''}>{improved ? t('newRecord') : t('best', { value: best })}</small>
            </div>
          ))}
        </div>
        <footer>
          <button className="reset" onClick={onMenu}>{t('mainMenu')}</button>
          <button className="reset replay" ref={primary} onClick={onRestart}>{t('playAgain')} ▸</button>
        </footer>
      </section>
    </div>
  )
}
