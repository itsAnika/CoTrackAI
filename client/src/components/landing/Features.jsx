import { getArt } from '../../assets/illustrations'
import { usePreferences } from '../../context/PreferencesContext'
import { Container, Icon, InlineSvg, SectionHead } from '../ui'

// Visual config per card; text comes from translations (same order).
const usps = [
  { bg: 'bg-lav-50', art: 'usp-forecast' },
  { bg: 'bg-sky-50', art: 'usp-anomaly' },
  { bg: 'bg-sage-50', art: 'usp-whatif' },
  { id: 'local', bg: 'bg-cream', art: 'usp-local' },
]

const features = [
  {
    bg: 'bg-sage-50',
    icon: (
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
      </>
    ),
  },
  {
    bg: 'bg-sky-50',
    icon: (
      <>
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <path d="M14 3v6h6M8 13h8M8 17h5" />
      </>
    ),
  },
  {
    bg: 'bg-cream',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
  },
  {
    bg: 'bg-lav-50',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    bg: 'bg-sage-50',
    icon: (
      <>
        <path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM20 19v2H6" />
        <path d="M9 7h7M9 11h5" />
      </>
    ),
  },
  {
    bg: 'bg-sky-50',
    icon: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" />,
  },
]

export default function Features() {
  const { t, theme } = usePreferences()
  const f = t.features

  return (
    <section id="features" className="pb-[88px]">
      <Container>
        <SectionHead eyebrow={f.eyebrow} title={f.title} lead={f.lead} />

        <div className="grid gap-5 md:grid-cols-2">
          {usps.map((usp, i) => (
            <div
              key={usp.art}
              id={usp.id}
              className={`grid min-h-[230px] grid-cols-1 items-center gap-5 overflow-hidden rounded-3xl p-8 sm:grid-cols-[1fr_150px] ${usp.bg}`}
            >
              <div>
                <span className="text-[12px] font-bold tracking-[0.06em] text-forest-deep uppercase bn:tracking-normal">
                  {f.usps[i].tag}
                </span>
                <h3 className="my-[10px] font-display text-[22px] leading-[1.2] font-bold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
                  {f.usps[i].title}
                </h3>
                <p className="m-0 text-ink-2">{f.usps[i].text}</p>
              </div>
              <InlineSvg svg={getArt(usp.art, theme)} />
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {features.map((feat, i) => (
            <div key={i} className="flex gap-4 rounded-[20px] bg-surface p-6 shadow-card">
              <span className={`grid h-11 flex-[0_0_44px] place-items-center rounded-[14px] text-forest-deep ${feat.bg}`}>
                <Icon>{feat.icon}</Icon>
              </span>
              <div>
                <h3 className="m-0 mb-1 font-display text-[16px] leading-[1.2] font-bold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
                  {f.items[i].title}
                </h3>
                <p className="m-0 text-[14px] text-muted">{f.items[i].text}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
