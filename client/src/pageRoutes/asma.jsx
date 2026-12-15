/*
 * Asma's pages: Profile, Emission factors, Monthly goal, Notifications, Monthly report.
 * Add one { path, element } line per page. Only Asma edits this file.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import FactorsPage from '../pages/app/FactorsPage'
import GoalPage from '../pages/app/GoalPage'
import NotificationsPage from '../pages/app/NotificationsPage'
import ProfilePage from '../pages/app/ProfilePage'
import ReportPage from '../pages/app/ReportPage'

const asmaRoutes = [
  { path: APP_ROUTES.profile, element: <ProfilePage /> },
  { path: APP_ROUTES.factors, element: <FactorsPage /> },
  { path: APP_ROUTES.goal, element: <GoalPage /> },
  { path: APP_ROUTES.notifications, element: <NotificationsPage /> },
  { path: APP_ROUTES.report, element: <ReportPage /> },
]

export default asmaRoutes
