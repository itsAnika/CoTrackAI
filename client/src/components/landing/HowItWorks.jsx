import { usePreferences } from '../../context/PreferencesContext'
import { Container, SectionHead } from '../ui'

export default function HowItWorks() {
  const { t } = usePreferences()
  const how = t.how

  return (
    <section id="how" className="py-[88px]">
      <Container>
        <SectionHead eyebrow={how.eyebrow} title={how.title} lead={how.lead} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {how.steps.map((step, i) => (
            <div key={i} className="relative rounded-[20px] bg-surface px-5 py-6 shadow-card">
              <div className="mb-[14px] grid size-9 place-items-center rounded-xl bg-sage-50 font-display font-extrabold text-forest-deep">
                {how.numbers[i]}
              </div>
              <h3 className="m-0 mb-[6px] font-display text-[16px] leading-[1.2] font-bold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
                {step.title}
              </h3>
              <p className="m-0 text-[14px] text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
