import { useTranslation } from 'react-i18next'
import './throw-guide.css'

export function ThrowGuide({ status, onSkip }) {
  const { t } = useTranslation()
  const step = status.phase === 'charging' ? 3 : status.aimConfirmed ? 2 : 1
  const ready = step === 3 && status.sweet
  const instruction = step === 1 ? 'guideAim' : step === 2 ? 'guideHold'
    : ready ? 'releaseNow' : 'guideKeep'
  const hint = step === 1 ? t('guideContinue')
    : step === 2 ? t(status.notice === 'guideRetry' ? 'guideRetry' : 'guideChime')
    : ready ? t('guideRelease') : t('guideWait')
  return (
    <div className="throw-guide" data-step={step} data-ready={ready}>
      {step !== 3 && <button type="button" className="guide-skip" onClick={onSkip}>{t('guideSkip')} ×</button>}
      <div className="guide-card" key={step}>
        <ol aria-label={t('guideTitle')}>
          {[1, 2, 3].map(n => (
            <li key={n} aria-current={n === step ? 'step' : undefined}
              className={n < step ? 'done' : ''}>{n < step ? '✓' : n}</li>
          ))}
        </ol>
        <div className="guide-line">
          <svg viewBox="0 0 28 32" width="28" height="32" aria-hidden="true">
            <path fill="currentColor" d="M6 0h12v3h3v3h3v20h-3v3h-3v3H6v-3H3v-3H0V6h3V3h3z"/>
            <path fill="#fff6dd" d="M3 15h18v10h-3v3H6v-3H3zM14 4h3v3h4v5h-7z"/>
            <path className="guide-key" d="M7 4h3v8H3V7h4z"/>
          </svg>
          <strong role="status">{t(instruction)}</strong>
        </div>
        <div className="guide-detail">
          <b>{step === 3 ? Math.floor(status.power * 100) + '%' : status.angle + '°'}</b>
          <span>{hint}</span>
        </div>
      </div>
    </div>
  )
}
