/*
 * Rajani's pages: Forecast, Anomalies, Recommendations, What-If simulator.
 * Add one { path, element } line per page. Only Rajani edits this file.
 */
import { APP_ROUTES } from '../components/app/appRoutes'
import AnomaliesPage from '../pages/app/AnomaliesPage'
import ForecastPage from '../pages/app/ForecastPage'
import RecommendationsPage from '../pages/app/RecommendationsPage'
import WhatIfPage from '../pages/app/WhatIfPage'

const rajaniRoutes = [
  { path: APP_ROUTES.forecast, element: <ForecastPage /> },
  { path: APP_ROUTES.anomalies, element: <AnomaliesPage /> },
  { path: APP_ROUTES.recommendations, element: <RecommendationsPage /> },
  { path: APP_ROUTES.whatif, element: <WhatIfPage /> },
]

export default rajaniRoutes
