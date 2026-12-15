/*
 * Notifications page (Asma). UI-only preview with sample items, in the same style as the other
 * preview pages. Later it will read GET /api/notifications (built on the fly from new anomalies,
 * goal progress and the top recommendation; see docs/00_TEAM_PLAYBOOK.md §5).
 */
import { useState } from 'react'
import { AppPage } from '../../components/app/AppLayout'
import { APP_ROUTES } from '../../components/app/appRoutes'
import { PreviewNotice, usePreview } from '../../components/app/preview'
import { btn } from '../../components/app/styles'
import { BtnLink, Card, CardHead, CardSub, CardTitle, Chip, IconTile, Li, LiEnd, LiSub, LiTitle, List, PageHead } from '../../components/app/ui'

/* What each notification type looks like and where "Open" goes. */
const KIND = {
  anomaly: { tone: 'coral', icon: 'alert', to: APP_ROUTES.anomalies },
  goal: { tone: 'creamSoft', icon: 'target', to: APP_ROUTES.goal },
  tip: { tone: 'transport', icon: 'list', to: APP_ROUTES.recommendations },
  report: { tone: 'lav', icon: 'file', to: APP_ROUTES.report },
}

export default function NotificationsPage() {
  const { pv, L } = usePreview()
  const n = pv.notifications
  // Sample state: the first two items start unread.
  const [read, setRead] = useState([2, 3])
  const unread = n.items.length - read.length

  return (
    <AppPage art="app-anomalies" artTitle={n.artTitle} artText={n.artText}>
      <PageHead
        title={n.title}
        lead={n.lead}
        action={
          <button type="button" className={btn('ghost')} disabled={unread === 0} onClick={() => setRead(n.items.map((_, i) => i))}>
            {n.markAll}
          </button>
        }
      />
      <PreviewNotice />
      <Card>
        <CardHead>
          <CardTitle>{n.title}</CardTitle>
          {unread > 0 && <Chip tone="coral">{L(unread)} {n.unread}</Chip>}
        </CardHead>
        <List>
          {n.items.map(([kind, title, text, when], i) => {
            const k = KIND[kind]
            const isUnread = !read.includes(i)
            return (
              <Li key={title} surface={!isUnread}>
                <IconTile tone={k.tone} icon={k.icon} />
                <div className="min-w-0 flex-1">
                  <LiTitle>
                    {isUnread && <span className="mr-2 inline-block size-2 rounded-full bg-danger align-middle" aria-hidden="true" />}
                    {title}
                  </LiTitle>
                  <LiSub>{text}</LiSub>
                  <CardSub>{when}</CardSub>
                </div>
                <LiEnd>
                  <BtnLink to={k.to} variant="ghostSurface" size="sm">{n.open}</BtnLink>
                </LiEnd>
              </Li>
            )
          })}
        </List>
      </Card>
    </AppPage>
  )
}
