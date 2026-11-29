import { usePreferences } from '../../context/PreferencesContext'
import { ROUTES } from '../../routes'
import { BrandLink, Button, LanguageSwitch, ThemeToggle } from '../ui'

export default function Header() {
  const { t } = usePreferences()
  const navLinks = [
    { href: '#how', label: t.header.nav.how },
    { href: '#features', label: t.header.nav.features },
    { href: '#screens', label: t.header.nav.screens },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-header">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center gap-6 px-4 sm:px-6">
        <BrandLink />

        <nav aria-label={t.header.mainNav} className="ml-3 hidden gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-[14.5px] font-medium text-ink-2 no-underline"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-[10px]">
          <ThemeToggle />
          <LanguageSwitch />
          <Button href={ROUTES.login} variant="ghost" className="max-md:hidden">
            {t.header.signIn}
          </Button>
          <Button href={ROUTES.register} variant="primary" className="max-md:hidden">
            {t.header.getStarted}
          </Button>
        </div>
      </div>
    </header>
  )
}
