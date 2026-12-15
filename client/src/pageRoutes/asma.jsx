/*
 * Asma's pages: Profile, Emission factors, Monthly goal, Notifications, Monthly report.
 * Add one { path, element } line per page. Only Asma edits this file.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import FactorsPage from '../pages/app/FactorsPage'
import ProfilePage from '../pages/app/ProfilePage'

const asmaRoutes = [
  { path: APP_ROUTES.profile, element: <ProfilePage /> },
  { path: APP_ROUTES.factors, element: <FactorsPage /> },
  // more pages added in Asma's task: docs/tasks/ASMA_TASK_01.md
]

export default asmaRoutes
