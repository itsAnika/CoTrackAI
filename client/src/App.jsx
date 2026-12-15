import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AppLayout from './components/app/AppLayout'
import { APP_ROUTES } from './components/app/appRoutes'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import DashboardPage from './pages/app/DashboardPage'
import InsightsPage from './pages/app/InsightsPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { ROUTES } from './routes'
import FactorsPage from './pages/app/FactorsPage'
import ProfilePage from './pages/app/ProfilePage'

/*
 * Page owners (docs/00_TEAM_PLAYBOOK.md §12):
 *   Anika:  Landing, Sign-in + Create account, Dashboard, AI Insights   ← added
 *   Alfi:   Transport, Electricity, Food, Activity History              ← add your routes inside <AppLayout>
 *   Rajani: Forecast, Anomalies, Recommendations, What-If Simulator     ← add your routes inside <AppLayout>
 *   Asma:   Profile, Monthly Goal, Emission Factors, Notifications, Monthly Report
 * Sidebar links to pages that aren't added yet fall back to the Dashboard.
 */

/* Start each new page at the top (in-page #anchors are left to the browser). */
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

/* Signed-in only: otherwise go to Login. */
function RequireAuth() {
  const { status } = useAuth()
  if (status === 'loading') return null
  return status === 'authenticated' ? <Outlet /> : <Navigate to={ROUTES.login} replace />
}

/* Login / Register: already signed in → straight to the Dashboard. */
function GuestOnly() {
  const { status } = useAuth()
  if (status === 'loading') return null
  return status === 'authenticated' ? <Navigate to={APP_ROUTES.dashboard} replace /> : <Outlet />
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path={ROUTES.home} element={<LandingPage />} />
            <Route element={<GuestOnly />}>
              <Route path={ROUTES.login} element={<LoginPage />} />
              <Route path={ROUTES.register} element={<RegisterPage />} />
            </Route>
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route path={APP_ROUTES.dashboard} element={<DashboardPage />} />
                <Route path={APP_ROUTES.insights} element={<InsightsPage />} />
                                <Route path={APP_ROUTES.profile} element={<ProfilePage />} />
                <Route path={APP_ROUTES.factors} element={<FactorsPage />} />
                {/* Teammates: add your page routes here. */}
              </Route>
              {/* Pages not built yet → Dashboard (logged-out users are sent to Login first). */}
              <Route path="*" element={<Navigate to={APP_ROUTES.dashboard} replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  )
}
