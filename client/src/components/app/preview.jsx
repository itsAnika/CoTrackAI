/*
 * Shared helpers for "preview" pages: screens whose feature is scheduled for a later phase.
 * They show the design's sample figures and say clearly that the feature is not active yet.
 * Used by: Insights, Forecast, Anomalies, Recommendations, What-If, Goal, Report, Notifications.
 */
import { useState } from 'react'
import { usePreferences } from '../../context/PreferencesContext'
import { previewTranslations } from '../../i18n/preview'
import { localize } from '../../lib/format'
import { Alert, AlertText, Notice } from './ui'

/* Text + helpers every preview page needs. L(n) = number in the current language's digits. */
// eslint-disable-next-line react-refresh/only-export-components
export function usePreview() {
  const { t, lang, theme } = usePreferences()
  return { app: t.app, pv: previewTranslations[lang], lang, theme, L: (s) => localize(s, lang) }
}

/* "Preview with sample data" banner shown at the top of each preview page. */
export function PreviewNotice() {
  const { app } = usePreview()
  return (
    <Alert tone="cream" icon="book" title={app.common.previewTitle}>
      <AlertText>{app.common.previewText}</AlertText>
    </Alert>
  )
}

/* Inactive action: shows a short note instead of doing anything. */
// eslint-disable-next-line react-refresh/only-export-components
export function useInactive() {
  const { pv } = usePreview()
  const [shown, setShown] = useState(false)
  return { onClick: () => setShown(true), note: shown ? <Notice kind="ok">{pv.inactive}</Notice> : null }
}

/* Numbered badge used in ranked lists (1, 2, 3 …). */
export function Rank({ n }) {
  return <span className="grid h-[34px] flex-[0_0_34px] place-items-center rounded-[11px] bg-cream font-display font-extrabold text-cream-700">{n}</span>
}

export const rangeCls = 'h-8 w-full accent-forest'

// eslint-disable-next-line react-refresh/only-export-components
export const CAT_LEGEND = (app) => [
  { label: app.categories.transport, color: 'bg-cat-transport' },
  { label: app.categories.electricity, color: 'bg-cat-electricity pat-stripes' },
  { label: app.categories.food, color: 'bg-cat-food pat-dots' },
]
