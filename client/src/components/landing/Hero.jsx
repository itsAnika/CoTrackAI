import { getArt } from '../../assets/illustrations'
import { usePreferences } from '../../context/PreferencesContext'
import { ROUTES } from '../../routes'
import { USE_MOCK } from '../../api/client'
import { Button, Container, Eyebrow, Icon, InlineSvg } from '../ui'

function FloatCard({ className, iconClass, icon, label, value }) {
  return (
    <div
      className={`absolute hidden animate-bob items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-[13px] shadow-lift sm:flex ${className}`}
    >
      <span className={`grid size-9 place-items-center rounded-[10px] ${iconClass}`}>
        <Icon>{icon}</Icon>
      </span>
      <span>
        <span className="text-muted">{label}</span>
        <strong className="block font-display text-[15px]">{value}</strong>
      </span>
    </div>
  )
}

export default function Hero() {
  const { t, theme } = usePreferences()
  const h = t.hero

  return (
    <section className="relative overflow-hidden pt-14 pb-10">
      <Container className="grid items-center gap-12 md:grid-cols-[1.02fr_1fr]">
        <div className="*:animate-fade-up">
          <Eyebrow>{h.eyebrow}</Eyebrow>
          <h1 className="mt-5 mb-[18px] font-display text-[length:clamp(34px,4.6vw,58px)] leading-[1.2] font-extrabold tracking-[-0.03em] text-ink bn:text-[length:clamp(30px,4vw,48px)] bn:leading-[1.35]">
            {h.titleA} <em className="text-forest not-italic">{h.titleB}</em>
          </h1>
          <p className="m-0 max-w-[540px] text-[18px] text-ink-2">{h.lead}</p>

          <div className="mt-[30px] flex flex-wrap gap-3">
            <Button href={ROUTES.register} size="lg">
              {h.getStarted}
              <Icon size={18}>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </Icon>
            </Button>
            {/* Sample data: open the demo. Real server: the demo needs an account, so offer Sign in. */}
            <Button href={USE_MOCK ? ROUTES.dashboard : ROUTES.login} variant="soft" size="lg">
              {USE_MOCK ? h.demo : t.header.signIn}
            </Button>
          </div>

          <div className="mt-9 flex flex-wrap gap-7">
            {h.stats.map((s) => (
              <div key={s.value} className="flex flex-col">
                <strong className="font-display text-[22px] text-ink">{s.value}</strong>
                <span className="text-[13px] text-muted">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <InlineSvg
            svg={getArt('hero', theme)}
            className="relative aspect-[1/0.92] overflow-hidden rounded-[32px] bg-sky-50 shadow-lift"
          />
          <FloatCard
            className="top-[46px] -left-[22px]"
            iconClass="bg-lav-50 text-lav-500"
            label={h.forecastLabel}
            value={h.forecastValue}
            icon={
              <>
                <path d="M3 17l6-6 4 4 8-8" />
                <path d="M15 7h6v6" />
              </>
            }
          />
          <FloatCard
            className="-right-4 bottom-16 [animation-delay:-3s]"
            iconClass="bg-sage-50 text-forest"
            label={h.actionLabel}
            value={h.actionValue}
            icon={
              <>
                <path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-9 17z" />
                <path d="M4 21c4-6 8-9 12-11" />
              </>
            }
          />
        </div>
      </Container>
    </section>
  )
}
