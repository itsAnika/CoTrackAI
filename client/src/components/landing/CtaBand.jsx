import { usePreferences } from '../../context/PreferencesContext'
import { ROUTES } from '../../routes'
import { Button, Container } from '../ui'

export default function CtaBand() {
  const { t } = usePreferences()

  return (
    <Container as="section">
      <div className="relative grid items-center gap-8 overflow-hidden rounded-[32px] bg-band p-8 text-white md:grid-cols-[1.3fr_1fr] md:p-14">
        <div>
          <h2 className="m-0 font-display text-[length:clamp(26px,3vw,38px)] leading-[1.2] font-extrabold tracking-[-0.01em] text-white bn:leading-[1.35] bn:tracking-normal">
            {t.cta.title}
          </h2>
          <p className="m-0 mt-3 text-[17px] text-mint-text">{t.cta.lead}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Button href={ROUTES.register} variant="light" size="lg">
            {t.cta.getStarted}
          </Button>
          <Button href={ROUTES.dashboard} variant="outlineLight" size="lg">
            {t.cta.demo}
          </Button>
        </div>
      </div>
    </Container>
  )
}
