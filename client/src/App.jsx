import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AppLayout from './components/app/AppLayout'
import OnboardingBanner, { SETUP_START } from './components/app/OnboardingBanner'
import { APP_ROUTES } from './components/app/appRoutes'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import alfiRoutes from './pageRoutes/alfi'
import anikaRoutes from './pageRoutes/anika'
import asmaRoutes from './pageRoutes/asma'
import rajaniRoutes from './pageRoutes/rajani'
import { ROUTES } from './routes'

/*
 * Page owners (docs/00_TEAM_PLAYBOOK.md §12). Each person adds their signed-in pages to
 * THEIR OWN file in src/pageRoutes/, never here, so two pull requests never edit the same lines.
 *   Anika:  pageRoutes/anika.jsx   (Landing, Sign-in and Create account are below)
 *   Alfi:   pageRoutes/alfi.jsx
 *   Rajani: pageRoutes/rajani.jsx
 *   Asma:   pageRoutes/asma.jsx
 * Sidebar links to pages that aren't added yet fall back to the Dashboard.
 */
const APP_PAGES = [...anikaRoutes, ...alfiRoutes, ...rajaniRoutes, ...asmaRoutes]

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

/* Login / Register: already signed in → the Dashboard, or the first-time setup right after Create account. */
function GuestOnly() {
  const { status, isNewAccount } = useAuth()
  if (status === 'loading') return null
  if (status !== 'authenticated') return <Outlet />
  return <Navigate to={isNewAccount ? SETUP_START : APP_ROUTES.dashboard} replace />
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
                {/* The first-time setup banner shows above Profile and Goal only when ?setup=1 is in the address. */}
                {APP_PAGES.map((page) => (
                  <Route key={page.path} path={page.path} element={<><OnboardingBanner />{page.element}</>} />
                ))}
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
