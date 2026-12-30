import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings } from './settings-store.js'
import './title-menu.css'

// Nine-unit capitals with stepped corners and open counters.
const letters = {
  H: [7, 'M0 0h2v3h3V0h2v9H5V5H2v4H0Z'],
  A: [7, 'M0 9V2h1V1h1V0h3v1h1v1h1v7H5V6H2v3ZM2 4h3V2H2Z'],
  M: [9, 'M0 9V0h2v1h1v1h1v1h1V2h1V1h1V0h2v9H7V4H6v1H5v1H4V5H3V4H2v5Z'],
  E: [6, 'M0 0h6v2H2v1.5h3v2H2V7h4v2H0Z'],
  R: [7, 'M0 0h6v1h1v4H6v1H5v1h1v1h1v1H4V8H3V6H2v3H0ZM2 2v2h3V2Z'],
  T: [7, 'M0 0h7v2H4.6v7H2.4V2H0Z'],
  O: [7, 'M1 0h5v1h1v7H6v1H1V8H0V1h1ZM2 2v5h3V2Z'],
  W: [9, 'M0 0h2v6h1V4h1V3h1v1h1v2h1V0h2v8H8v1H6V8H5V7H4v1H3v1H1V8H0Z'],
  L: [6, 'M0 0h2.3v7H6v2H0Z'],
  Y: [7, 'M0 0h2v3h1v1h1V3h1V0h2v4H6v1H5v1H4.6v3H2.4V6H2V5H1V4H0Z'],
  '!': [3, 'M0 0h3v4H2.5v2h-2V4H0ZM0 7h2.6v2H0Z'],
  ' ': [2, ''],
}

function Word({ text, color, transform }) {
  let offset = 0
  const paths = [...text].map(char => {
    const [width, d] = letters[char]
    const x = offset
    offset += width + 1
    return { char, d, x }
  })
  return (
    <g transform={transform} fillRule="evenodd">
      {[1.12, 0, -0.35].map(y => (
        <g key={y} transform={`translate(0 ${y})`} stroke={y > 0 ? '#1f354b' : y === 0 ? '#233b50' : 'none'} strokeWidth="1.65">
          {paths.map(({ char, d, x }) => (
            <path key={x} d={d} transform={`translate(${x} 0)`}
              fill={y > 0 ? '#1f354b' : char === '!' ? '#fa7354' : color} />
          ))}
        </g>
      ))}
    </g>
  )
}

function Logo({ chinese }) {
  const { t } = useTranslation()
  return (
    <h1 className="rally-logo" aria-label={t('title') + t('bang')}>
      {chinese ? (
        <span className="chinese-logo" aria-hidden="true">撇铅球<b>大会</b><em>!</em></span>
      ) : (
        <svg viewBox="0 0 108 34" aria-hidden="true">
          <g transform="translate(7 3) skewX(-9)">
            <Word text="HAMMER THROW" color="#fff5d9" />
            {[-1, 1].map(side => (
              <g key={side} transform={`translate(${side < 0 ? 15 : 81} 14) scale(${side} 1)`}>
                <path d="M0 0h14v3H0ZM0 5h11v3H0ZM0 10h7v2H0Z" fill="#ee7453" stroke="#233b50" strokeWidth="1.4" />
                <path d="M0 0h14v1H0ZM0 5h11v1H0ZM0 10h7v1H0Z" fill="#ffdb70" />
              </g>
            ))}
            <Word text="RALLY!" color="#ffce54" transform="translate(17 11.7) scale(1.53 1.68)" />
          </g>
        </svg>
      )}
    </h1>
  )
}

function HowToPlay() {
  const { t } = useTranslation()
  return (
    <div className="play-help">
      <p className="play-goal"><span aria-hidden="true">⚑</span>{t('courseHelp')}</p>
      <dl>
        {['Aim', 'Charge', 'Throw', 'Kick', 'Pause'].map(action => (
          <div key={action}>
            <dt>{t('input' + action)}</dt>
            <dd>{t('help' + action)}</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>{t('moreTips')}</summary>
        <ul>{['timingHelp', 'overloadHelp', 'carryHelp', 'routeHelp', 'trampolineHelp', 'finishHelp'].map(key =>
          <li key={key}>{t(key)}</li>)}</ul>
      </details>
      <p className="play-replay">{t('guideReplay')}</p>
    </div>
  )
}


function Settings() {
  const { t } = useTranslation()
  const { language, setLanguage, volume, setVolume, seenTips, resetTips } = useSettings()
  return (
    <div className="settings-panel">
      <button type="button" className="reset" disabled={!Object.keys(seenTips).length} onClick={resetTips}>
        {t(Object.keys(seenTips).length ? 'guideReset' : 'guideEnabled')}
      </button>
      <div className="language-row">
        <span id="language-label">{t('language')}</span>
        <div className="language-toggle" role="group" aria-labelledby="language-label">
          {['en', 'zh-CN'].map(lang => (
            <button key={lang} type="button" lang={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
              {lang === 'en' ? 'English' : '简体中文'}
            </button>
          ))}
        </div>
      </div>
      {['master', 'effects', 'music'].map(key => (
        <label className="volume-row" key={key}>
          <span>{t(key)}</span>
          <input type="range" min="0" max="100" value={volume[key]} style={{ '--level': volume[key] + '%' }}
            onChange={event => setVolume(key, Number(event.target.value))} />
          <output>{volume[key]}%</output>
        </label>
      ))}
    </div>
  )
}

function Icon({ name }) {
  const path = {
    start: 'M3 1h2v2h3v2h3v2h2v2h-2v2H8v2H5v2H3Z',
    settings: 'M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2ZM6 5v1H5v4h1v1h4v-1h1V6h-1V5Z',
    help: 'M4 1h8v1h2v6h-2v1h-2v2H7V8h2V7h2V4H5v2H2V2h2ZM7 13h3v3H7Z',
  }[name]
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path fillRule="evenodd" d={path} fill="currentColor" /></svg>
}

export function TitleMenu({ onStart }) {
  const { t, i18n } = useTranslation()
  const [panel, setPanel] = useState(null)
  const dialog = useRef(null)
  const nav = useRef(null)
  useEffect(() => {
    function navigate(event) {
      if (dialog.current.open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      const items = [...nav.current.querySelectorAll('button')]
      const focused = items.indexOf(document.activeElement)
      if (focused === -1 && document.activeElement !== document.body) return
      if (focused === -1 && event.key === 'Enter') {
        event.preventDefault()
        items[0].click()
        return
      }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key]
      if (!step) return
      event.preventDefault()
      const order = event.key === 'ArrowLeft' || event.key === 'ArrowRight' ? [1, 0, 2] : [0, 1, 2]
      const next = (order.indexOf(Math.max(0, focused)) + step + order.length) % order.length
      items[order[next]].focus()
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [])
  function open(name) {
    setPanel(name)
    dialog.current.scrollTop = 0
    dialog.current.showModal()
  }
  return (
    <div className="title-screen">
      <Logo chinese={i18n.language === 'zh-CN'} />
      <nav ref={nav} aria-label={t('mainMenu')}>
        {['start', 'settings', 'help'].map(name => (
          <button type="button" key={name} className={`menu-choice ${name}-button`}
            aria-haspopup={name === 'start' ? undefined : 'dialog'} onClick={name === 'start' ? onStart : () => open(name)}>
            <Icon name={name} />{t(name)}
          </button>
        ))}
      </nav>
      <p className="engine-credit" lang="en">Powered by <a href="https://github.com/pixijs/3d" target="_blank" rel="noopener noreferrer">Pixi3D.js</a></p>
      <dialog className="menu-window" ref={dialog} aria-labelledby="panel-name" onClose={() => setPanel(null)}>
        <header>
          <h2 id="panel-name">{panel && t(panel)}</h2>
          <button type="button" aria-label={t('close')} onClick={() => dialog.current.close()}>×</button>
        </header>
        {panel === 'settings' && <Settings />}
        {panel === 'help' && <HowToPlay />}
      </dialog>
    </div>
  )
}
