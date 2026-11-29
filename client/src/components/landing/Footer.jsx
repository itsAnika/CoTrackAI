import { Link } from 'react-router-dom'
import { usePreferences } from '../../context/PreferencesContext'
import { ROUTES } from '../../routes'
import { BrandMark, BrandName, Container } from '../ui'

export default function Footer() {
  const { t } = usePreferences()
  const p = t.pages
  const columns = [
    {
      title: t.footer.product,
      links: [
        { label: p.dashboard, href: ROUTES.dashboard },
        { label: p.forecast, href: ROUTES.forecast },
        { label: p.whatif, href: ROUTES.whatIf },
        { label: p.report, href: ROUTES.report },
      ],
    },
    {
      title: t.footer.tracking,
      links: [
        { label: p.transport, href: ROUTES.transport },
        { label: p.electricity, href: ROUTES.electricity },
        { label: p.food, href: ROUTES.food },
        { label: p.factors, href: ROUTES.factors },
      ],
    },
    {
      title: t.footer.account,
      links: [
        { label: t.footer.signIn, href: ROUTES.login },
        { label: t.footer.getStarted, href: ROUTES.register },
        { label: p.profile, href: ROUTES.profile },
        { label: p.goal, href: ROUTES.goal },
      ],
    },
  ]

  return (
    <footer className="mt-[88px] border-t border-line pt-12 pb-10">
      <Container>
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link
              to={ROUTES.home}
              translate="no"
              aria-label="coTrack AI"
              className="block py-[3px] font-brand text-[14px] font-extrabold tracking-[-0.02em] text-muted no-underline"
            >
              <BrandMark />
              <BrandName />
            </Link>
            <p className="m-0 mt-3 max-w-[300px] text-[14px] text-muted">{t.footer.about}</p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="m-0 mb-3 font-display text-[14px] leading-[1.2] font-bold tracking-[-0.01em] text-ink bn:leading-[1.35] bn:tracking-normal">
                {col.title}
              </h4>
              {col.links.map((link) => (
                <Link key={link.label} to={link.href} className="block py-[3px] text-[14px] text-muted no-underline">
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-9 flex flex-wrap justify-between gap-3 text-[13px] text-muted">
          <span>
            © 2026 <span translate="no">coTrack AI</span>
            {t.footer.rights}
          </span>
          <span>{t.footer.prototype}</span>
        </div>
      </Container>
    </footer>
  )
}
