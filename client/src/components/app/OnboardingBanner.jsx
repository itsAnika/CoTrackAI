import { useLocation, useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../context/PreferencesContext'
import { APP_ROUTES } from './appRoutes'
import { BtnLink, Card, CardSub, CardTitle, Chip } from './ui'

/*
 * First-time setup: Create account → Profile → Monthly goal → Dashboard.
 *
 * Right after Create account, AuthPage sends the new user to /profile?setup=1.
 * While "?setup=1" is in the address, this banner sits above the Profile and Goal pages
 * and shows the next step. Normal sign-ins never add "?setup=1", so they never see it.
 * The Profile and Goal pages themselves (Asma's) are not changed.
 */
export const SETUP_START = `${APP_ROUTES.profile}?setup=1`

const STEPS = {
  [APP_ROUTES.profile]: { n: 1, title: 'profileTitle', text: 'profileText', next: `${APP_ROUTES.goal}?setup=1`, nextLabel: 'toGoal' },
  [APP_ROUTES.goal]: { n: 2, title: 'goalTitle', text: 'goalText', next: APP_ROUTES.dashboard, nextLabel: 'toDashboard', back: SETUP_START },
}

export default function OnboardingBanner() {
  const { t } = usePreferences()
  const o = t.onboarding
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const step = STEPS[pathname]

  // Only during first-time setup, and only on the Profile and Goal pages.
  if (params.get('setup') !== '1' || !step) return null

  return (
    <div className="px-4 pt-5 md:px-8 md:pt-7">
      <Card tone="sky" className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-[1_1_320px]">
          <Chip tone="lav">{o.label} · {o.step(step.n, 2)}</Chip>
          <CardTitle className="mt-2">{o[step.title]}</CardTitle>
          <CardSub>{o[step.text]}</CardSub>
        </div>
        <div className="flex flex-wrap gap-2">
          {step.back && (
            <BtnLink to={step.back} variant="soft" size="sm">
              {o.back}
            </BtnLink>
          )}
          {step.n === 1 && (
            <BtnLink to={APP_ROUTES.dashboard} variant="soft" size="sm">
              {o.skip}
            </BtnLink>
          )}
          <BtnLink to={step.next} size="sm">
            {o[step.nextLabel]}
          </BtnLink>
        </div>
      </Card>
    </div>
  )
}
