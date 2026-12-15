/*
 * Anika's pages: the signed-in app screens.
 * (Landing, Sign-in and Create account are public pages, so they stay in App.jsx.)
 * Each person has their own route file so that nobody edits the same lines: no merge conflicts.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import DashboardPage from '../pages/app/DashboardPage'
import InsightsPage from '../pages/app/InsightsPage'

const anikaRoutes = [
  { path: APP_ROUTES.dashboard, element: <DashboardPage /> },
  { path: APP_ROUTES.insights, element: <InsightsPage /> },
]

export default anikaRoutes
