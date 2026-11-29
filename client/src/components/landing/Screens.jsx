import { getArt } from '../../assets/illustrations'
import { usePreferences } from '../../context/PreferencesContext'
import { ROUTES } from '../../routes'
import { Container, InlineSvg, SectionHead, SmartLink } from '../ui'

// `name` keys both the thumbnail illustration (screen-<name>.svg) and the translated title.
const screens = [
  { name: 'auth', href: ROUTES.login },
  { name: 'profile', href: ROUTES.profile },
  { name: 'goal', href: ROUTES.goal },
  { name: 'dashboard', href: ROUTES.dashboard },
  { name: 'transport', href: ROUTES.transport },
  { name: 'electricity', href: ROUTES.electricity },
  { name: 'food', href: ROUTES.food },
  { name: 'history', href: ROUTES.history },
  { name: 'factors', href: ROUTES.factors },
  { name: 'forecast', href: ROUTES.forecast },
  { name: 'anomalies', href: ROUTES.anomalies },
  { name: 'insights', href: ROUTES.insights },
  { name: 'recommendations', href: ROUTES.recommendations },
  { name: 'whatif', href: ROUTES.whatIf },
  { name: 'report', href: ROUTES.report },
]

export default function Screens() {
  const { t, theme } = usePreferences()

  return (
    <section id="screens" className="pb-[88px]">
      <Container>
        <SectionHead eyebrow={t.screens.eyebrow} title={t.screens.title} lead={t.screens.lead} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {screens.map((s) => (
            <SmartLink
              key={s.name}
              href={s.href}
              className="flex flex-col gap-[10px] rounded-2xl bg-surface p-[14px] text-ink no-underline shadow-card transition-[transform,translate,box-shadow] duration-200 hover:-translate-y-[3px]"
            >
              <InlineSvg
                svg={getArt(`screen-${s.name}`, theme)}
                className="aspect-square overflow-hidden rounded-[10px] bg-sky-50"
              />
              <span className="font-display text-[13.5px] font-semibold">{t.pages[s.name]}</span>
            </SmartLink>
          ))}
        </div>
      </Container>
    </section>
  )
}
