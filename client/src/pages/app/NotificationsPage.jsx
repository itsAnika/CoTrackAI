/*
 * Notifications page (Asma, Task 05).
 * Reads GET /api/notifications. The server builds the list on the fly (no extra collection) from:
 *   - spikes in the latest week (type "anomaly"),
 *   - the monthly goal at 80% or more, or exceeded (type "goal"),
 *   - the #1 recommendation (type "tip").
 * "Read" is remembered in this browser only (localStorage), per account, by each notification's stable id.
 */
import { useState } from 'react'
import { localToday } from '../../api/client'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { usePreview } from '../../components/app/preview'
import { btn } from '../../components/app/styles'
import {
  BtnLink, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiEnd, LiSub, LiTitle, List, Notice, PageHead,
} from '../../components/app/ui'
import { dayLong } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { errorText, useApi } from '../../lib/useApi'

/* What each notification type looks like and where "Open" goes. */
const KIND = {
  anomaly: { tone: 'coral', icon: 'alert', to: APP_ROUTES.anomalies },
  goal: { tone: 'creamSoft', icon: 'target', to: APP_ROUTES.goal },
  tip: { tone: 'transport', icon: 'list', to: APP_ROUTES.recommendations },
}

// One list per account, so two people using the same browser don't share "read" alerts.
const readKey = (userId) => `cotrack.notifications.read.${userId || 'guest'}`
const loadRead = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || []
  } catch {
    return []
  }
}

export default function NotificationsPage() {
  const { app, pv, lang, L } = usePreview()
  const n = pv.notifications
  const { data, error } = useApi('/notifications', { query: { today: localToday() } })
  const { user } = useAuth()
  const READ_KEY = readKey(user?.id)
  const [read, setRead] = useState(() => loadRead(READ_KEY))

  const items = (data?.notifications ?? []).filter((it) => KIND[it.type]) // ignore types this page doesn't know
  const unread = items.filter((it) => !read.includes(it.id)).length

  function markAllRead() {
    const ids = [...new Set([...read, ...items.map((it) => it.id)])]
    setRead(ids)
    localStorage.setItem(READ_KEY, JSON.stringify(ids))
  }

  // Titles in the current language. The explanation sentence ("text") comes from the server in English.
  const titleOf = (it) => {
    if (it.type === 'anomaly') return n.spikeTitle(app.categories[it.category] ?? it.category)
    if (it.type === 'goal') return it.level === 'exceeded' ? n.goalExceeded : n.goal80
    return it.title
  }

  return (
    <AppPage art="app-anomalies" artTitle={n.artTitle} artText={n.artText}>
      <PageHead
        title={n.title}
        lead={n.lead}
        action={
          <button type="button" className={btn('ghost')} disabled={unread === 0} onClick={markAllRead}>
            {n.markAll}
          </button>
        }
      />
      <Card>
        <CardHead>
          <CardTitle>{n.title}</CardTitle>
          {unread > 0 && <Chip tone="coral">{L(unread)} {n.unread}</Chip>}
        </CardHead>

        {/* Error state */}
        {error && <Notice kind="error">{errorText(error, app)}</Notice>}

        {/* Loading state */}
        {!data && !error && <CardSub>{app.common.loading}</CardSub>}

        {/* Empty state */}
        {data && items.length === 0 && (
          <Li>
            <IconTile tone="forest" icon="bell" />
            <div>
              <LiTitle>{n.caughtUp}</LiTitle>
              <LiSub>{n.caughtUpText}</LiSub>
            </div>
          </Li>
        )}

        {items.length > 0 && (
          <List>
            {items.map((it) => {
              const k = KIND[it.type]
              const isUnread = !read.includes(it.id)
              return (
                <Li key={it.id} surface={!isUnread}>
                  <IconTile tone={k.tone} icon={k.icon} />
                  <div className="min-w-0 flex-1">
                    <LiTitle>
                      {isUnread && <span className="mr-2 inline-block size-2 rounded-full bg-danger align-middle" aria-hidden="true" />}
                      {titleOf(it)}
                      {/* Unread is also said in words, not only by colour (issue #52) */}
                      {isUnread && <span className="ml-2 align-middle"><Chip tone="coral">{n.new}</Chip></span>}
                    </LiTitle>
                    <LiSub>{it.text}</LiSub>
                    <CardSub>{dayLong(it.date, lang)}</CardSub>
                  </div>
                  <LiEnd>
                    <BtnLink to={k.to} variant="ghostSurface" size="sm">{n.open}</BtnLink>
                  </LiEnd>
                </Li>
              )
            })}
          </List>
        )}
      </Card>
    </AppPage>
  )
}
