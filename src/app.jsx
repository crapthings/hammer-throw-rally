import { ThrowGuide } from './throw-guide.jsx'
import { Finish } from './finish.jsx'
import { TitleMenu } from './title-menu.jsx'
import { MAX_CHARGE } from './charge.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import './i18n.js'
import { mountGame } from './game.js'
import { COURSE } from './course.js'
import { createScene } from './scene.js'
import { createGameAudio } from './game-audio.js'
import { useSettings } from './settings-store.js'
import './index.css'

const bgmUrl = import.meta.glob('./assets/spring-sports-bgm.mp3', {
  eager: true, query: '?url', import: 'default',
})['./assets/spring-sports-bgm.mp3']

const courseDistance = COURSE.hole - COURSE.start
// Pixi loses the WebGL context on destroy. Fast Refresh must replace the
// canvas and the game state together before initializing another renderer.
const hot = import.meta.hot
const generation = hot ? (hot.data.generation = (hot.data.generation ?? 0) + 1) : 0

export default function App() {
  return <GameSession key={generation} />
}

function GameSession() {
  const { t } = useTranslation()
  const bgm = useRef(null)
  const gameAudio = useRef(null)
  const canvas = useRef(null)
  const game = useRef(null)
  const scene = useRef(null)
  const pauseDialog = useRef(null)
  const [paused, setPaused] = useState(false)
  const [screen, setScreen] = useState('loading')
  const [debugOpen, setDebugOpen] = useState(false)
  const [flightDebug, setFlightDebug] = useState('normal')
  const volume = useSettings((state) => state.volume)
  const [status, setStatus] = useState({ phase: 'ready', score: 0, height: 0, shotDistance: 0, power: 0, angle: 38, strokes: 0, position: COURSE.start, distance: courseDistance })

  useEffect(() => {
    let active = true
    const blockContextMenu = (event) => event.preventDefault()
    function toggleDebug(event) {
      if (!game.current || game.current.finished || pauseDialog.current?.open) return
      if (event.key.toLowerCase() !== 'u' || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target?.isContentEditable) return
      if (event.target?.matches?.('input, textarea')) return
      setDebugOpen((open) => !open)
    }
    window.addEventListener('keydown', toggleDebug)
    window.addEventListener('contextmenu', blockContextMenu)
    const sound = typeof AudioContext === 'function' ? createGameAudio() : null
    gameAudio.current = sound
    const audioReady = sound?.ready.catch((error) => console.warn(error))
    createScene(canvas.current, (speed) => gameAudio.current?.playBodyImpact(speed)).then(async (renderer) => {
      if (!active) {
        renderer.destroy()
        return
      }
      scene.current = renderer
      await audioReady
      if (active) setScreen('menu')
    }).catch((reason) => {
      console.error(reason)
      if (active) setScreen('error')
    })
    return () => {
      active = false
      window.removeEventListener('contextmenu', blockContextMenu)
      window.removeEventListener('keydown', toggleDebug)
      game.current?.destroy()
      scene.current?.destroy()
      sound?.close()
    }
  }, [])

  useLayoutEffect(() => {
    if (screen === 'menu') return scene.current.animateMenu()
  }, [screen])

  function start() {
    gameAudio.current?.setVolume(volume.master * volume.effects / 10000)
    gameAudio.current?.resume().catch(() => {})
    if (bgm.current) {
      bgm.current.volume = volume.master * volume.music / 10000
      bgm.current.play().catch(() => {})
    }
    game.current = mountGame(canvas.current, setStatus, (frame) => {
      gameAudio.current?.updateSpin(frame.phase === 'charging', frame.spinRate)
      gameAudio.current?.updateFootsteps(frame.phase === 'running', frame.runTime)
      frame.sounds.forEach((sound) => gameAudio.current?.playEventSound(sound))
      const tetherTaut = scene.current.draw(frame)
      gameAudio.current?.updateCarriedScream(frame.phase === 'flying' && frame.dragged, frame.launchTime, scene.current.isPlayerAirborne())
      return tetherTaut
    }, () => gameAudio.current?.playCoin(), () => gameAudio.current?.playThrow(), (speed) => gameAudio.current?.playBirdImpact(speed))
    game.current.setFlightDebug(flightDebug)
    setScreen('playing')
  }

  function pause() {
    game.current?.setPaused(true)
    gameAudio.current?.suspend().catch(() => {})
    bgm.current?.pause()
    setPaused(true)
    pauseDialog.current.showModal()
  }

  function resume(restart = false) {
    pauseDialog.current.close()
    canvas.current.focus({ preventScroll: true })
    if (restart) {
      setDebugOpen(false)
      game.current?.reset()
    }
    game.current?.setPaused(false)
    gameAudio.current?.resume().catch(() => {})
    bgm.current?.play().catch(() => {})
    setPaused(false)
  }

  useEffect(() => {
    if (screen !== 'playing' || paused || status.phase === 'holed') return
    function escape(event) {
      if (event.key !== 'Escape' || event.repeat) return
      event.preventDefault()
      if (debugOpen) setDebugOpen(false)
      else pause()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [screen, paused, debugOpen, status.phase])

  function menu() {
    pauseDialog.current.close()
    setPaused(false)
    setDebugOpen(false)
    game.current?.destroy()
    game.current = null
    gameAudio.current?.stopSpin()
    gameAudio.current?.stopScream()
    bgm.current?.pause()
    setScreen('menu')
  }

  const rawPercent = status.power * 100
  const percent = Math.floor(rawPercent + 1e-9)
  const playing = screen === 'playing'
  const charging = status.phase === 'charging'
  const notice = (status.notice && t(status.notice)) || (status.phase === 'running' ? t('running') : status.phase === 'recovering' ? t('recovering') : '')
  return (
    <main className="game-page">
      {bgmUrl && <audio ref={bgm} src={bgmUrl} loop preload="none" />}
      <section className="cabinet" aria-label={t('hole')} inert={!playing}>
        <div className="field">
          <canvas ref={canvas} tabIndex={-1} width="960" height="456" aria-label={t('field')} />
          {playing && !paused && !debugOpen && status.tip === 'guideAim' &&
            <ThrowGuide status={status} onSkip={() => game.current.skipGuide()} />}
          {playing && !paused && !debugOpen && status.notice === 'guideReplay' && (
            <aside className="guide-replay">
              <b aria-hidden="true">✓</b>
              <div>
                <strong>{t(status.strokes ? 'guideDone' : 'guideSkipped')}</strong>
                <p>{t('guideReplay')}</p>
              </div>
            </aside>
          )}
          {playing && status.phase === 'holed' && (
            <Finish status={status} onSkip={() => game.current.skipFinish()}
              onRestart={() => resume(true)} onMenu={menu} />
          )}
        </div>
        {playing && <>
          {status.phase !== 'holed' && <button className="pause-button" type="button" onClick={pause} aria-label={t('pause')} title={t('pause') + ' (Esc)'}>
            <span /><span />
          </button>}
          <dialog className="pause-menu" ref={pauseDialog} aria-labelledby="pause-title"
            onCancel={event => { event.preventDefault(); resume() }}>
            <h2 id="pause-title">{t('paused')}</h2>
            <button className="reset start-button" type="button" onClick={() => resume()}>{t('resume')}</button>
            <button className="reset" type="button" onClick={() => resume(true)}>{t('restart')}</button>
            <button className="reset" type="button" onClick={menu}>{t('mainMenu')}</button>
          </dialog>
          <div className="sr-only">
            <span>{t('remaining')} {status.distance} m · {t('throws')} {status.strokes} · {t('score')} {status.score}</span>
            {status.phase === 'flying' && <span>{t('shot')} {status.shotDistance.toFixed(1)} m · {t('height')} {status.height.toFixed(1)} m</span>}
            {charging && <div role="meter" aria-label={t('throwPower')} aria-valuemin={0} aria-valuemax={MAX_CHARGE} aria-valuenow={percent}>
              {status.angle}° · {t('landing', { distance: Math.abs(status.landing - status.position).toFixed(1) })}
            </div>}
            <div role="status">{notice} {status.slowMotion ? t('slowMotion') + ' ' + t('space') + ' ' + t('skip')
              : status.kickAvailable ? t(status.tetherTaut ? 'kickNow' : 'kickWait') : charging && status.sweet ? t('releaseNow') : ''}</div>
          </div>
          {debugOpen && status.phase !== 'holed' && (
            <aside className="debug-panel" aria-label={t('debug')}>
              <header><strong>{t('debug')}</strong><button type="button" onClick={() => setDebugOpen(false)} aria-label={t('closeDebug')}>×</button></header>
              <label htmlFor="flight-debug">{t('flight')}</label>
              <select id="flight-debug" value={flightDebug} onChange={(event) => {
                setFlightDebug(event.target.value)
                game.current?.setFlightDebug(event.target.value)
              }}>
                <option value="normal">{t('normal')}</option>
                <option value="ragdoll">{t('ragdoll')}</option>
                <option value="barrel">{t('barrel')}</option>
                <option value="horizontal">{t('horizontal')}</option>
              </select>
              <p>{flightDebug === 'normal' ? t('hideDebug') : t('forceDebug')}</p>
            </aside>
          )}
        </>}
      </section>
      {screen === 'menu' && <TitleMenu onStart={start} />}
      {(screen === 'loading' || screen === 'error') && (
        <div className="boot-screen">
          {screen === 'loading' && <div className="boot-card" role="status"><p>{t('loading')}</p><progress aria-label={t('loadingLabel')} /></div>}
          {screen === 'error' && <div className="boot-card" role="alert"><p>{t('loadError')}</p><button className="reset" onClick={() => location.reload()}>{t('retry')}</button></div>}
        </div>
      )}
    </main>
  )
}
