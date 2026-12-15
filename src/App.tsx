/**
 * @file Root application router and session state controller.
 * Parses hash routes (`#home`, `#search`, `#colleges`, `#services`, etc.),
 * synchronizes Supabase and localStorage auth sessions, and enforces role-based views.
 */
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { CompareFloatingDock, ErrorBoundary, Footer, LoadingState, Navbar, ToastViewport } from './components'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  AboutPage,
  AuthPage,
  ComparePage,
  CompareSearchPage,
  HomePage,
  LiveAuthPage,
  LiveListingPage,
  ListingPage,
  ModulePage,
  ProviderListingForm,
  ProviderProfilePage,
  ProviderWorkspace,
  SafetyPage,
  SavedListingsPage,
  Workspace
} from './pages'

const CollegesNearbyPage = lazy(() => import('./modules/colleges').then(m => ({ default: m.CollegesNearbyPage })))
const EnhancedServicesPage = lazy(() => import('./modules/services-enhanced').then(m => ({ default: m.EnhancedServicesPage })))
const ExpenseEstimatorPage = lazy(() => import('./modules/expense').then(m => ({ default: m.ExpenseEstimatorPage })))
const FlatmateMatchingPage = lazy(() => import('./modules/flatmates').then(m => ({ default: m.FlatmateMatchingPage })))
const FullMapPage = lazy(() => import('./modules/map-full').then(m => ({ default: m.FullMapPage })))
const SettingsPage = lazy(() => import('./modules/settings').then(m => ({ default: m.SettingsPage })))
import { supabase } from './supabase'
import './portal.css'
import './styles.css'
import './freshness.css'
import './map.css'
import './ai-search.css'
import './modules-styles.css'
import './premium.css'

/** Parses `window.location.hash` into section route, item id, and URL query parameters. */
function parseRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '') || 'home'
  const [pathPart, queryPart] = hash.split('?')
  const [section, id] = pathPart.split('/')
  const params = new URLSearchParams(queryPart || '')
  return { section: section || 'home', id: id || '', params, full: hash }
}

export default function App() {
  const [routeInfo, setRouteInfo] = useState(parseRoute)
  const routeFullRef = useRef(routeInfo.full)
  const prevSectionRef = useRef(routeInfo.section)
  const [session, setSession] = useState<boolean>(() => {
    return Boolean(localStorage.getItem('campusnet_session'))
  })
  const [role, setRole] = useState<'student' | 'provider' | 'admin' | null>(() => {
    const saved = localStorage.getItem('campusnet_session')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        return parsed.role || 'student'
      } catch {
        return null
      }
    }
    return null
  })

  useEffect(() => {
    const saveCurrentScroll = () => {
      try {
        const raw = sessionStorage.getItem('campusnet_scroll_memory')
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {}
        map[routeFullRef.current] = window.scrollY
        sessionStorage.setItem('campusnet_scroll_memory', JSON.stringify(map))
      } catch {}
    }

    const handleScroll = () => {
      saveCurrentScroll()
    }

    const update = () => {
      const prevFull = routeFullRef.current
      const prevSection = prevSectionRef.current
      const next = parseRoute()
      if (next.full === prevFull) return
      if (next.section === 'listing' && prevSection !== 'listing' && !prevFull.startsWith('listing')) {
        try {
          sessionStorage.setItem('campusnet_return_route', prevFull)
        } catch {}
      }
      routeFullRef.current = next.full
      setRouteInfo(next)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('hashchange', update)

    const syncLocalSession = () => {
      const saved = localStorage.getItem('campusnet_session')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          setSession(true)
          setRole(parsed.role || 'student')
        } catch {
          setSession(false)
          setRole(null)
        }
      } else {
        setSession(false)
        setRole(null)
      }
    }

    syncLocalSession()
    window.addEventListener('campusnet_auth_change', syncLocalSession)

    const client = supabase
    if (client) {
      const hydrateSupabaseUser = async (supaSession: any) => {
        if (!supaSession?.user) {
          setSession(false)
          setRole(null)
          return
        }
        const meta = supaSession.user.user_metadata || {}
        let profileData: { full_name?: string; role?: string; phone?: string } | null = null
        try {
          const { data: prof } = await client
            .from('profiles')
            .select('full_name, role, phone')
            .eq('id', supaSession.user.id)
            .maybeSingle()
          profileData = prof
        } catch {}

        const resolvedRole = (profileData?.role || meta.role || 'student') as 'student' | 'provider' | 'admin'
        const resolvedUser = {
          id: supaSession.user.id,
          name: profileData?.full_name || meta.full_name || supaSession.user.email?.split('@')[0] || 'User',
          email: supaSession.user.email || '',
          role: resolvedRole,
          college: meta.college || '',
          phone: profileData?.phone || meta.phone || '',
          phoneVerified: Boolean(supaSession.user.phone || meta.phone_verified),
          gender: meta.gender || '',
        }
        localStorage.setItem('campusnet_session', JSON.stringify({ user: resolvedUser, role: resolvedRole }))
        window.dispatchEvent(new Event('campusnet_auth_change'))
        setSession(true)
        setRole(resolvedRole)
      }

      client.auth.getSession().then(({ data }) => {
        if (data.session) {
          void hydrateSupabaseUser(data.session)
        }
      })
      const auth = client.auth.onAuthStateChange((event, next) => {
        if (event === 'SIGNED_OUT') {
          localStorage.removeItem('campusnet_session')
          window.dispatchEvent(new Event('campusnet_auth_change'))
          setSession(false)
          setRole(null)
        } else if (next) {
          void hydrateSupabaseUser(next)
        }
      })
      return () => {
        window.removeEventListener('scroll', handleScroll)
        window.removeEventListener('hashchange', update)
        window.removeEventListener('campusnet_auth_change', syncLocalSession)
        auth.data.subscription.unsubscribe()
      }
    }

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('hashchange', update)
      window.removeEventListener('campusnet_auth_change', syncLocalSession)
    }
  }, [])

  useEffect(() => {
    const wasListing = prevSectionRef.current === 'listing'
    prevSectionRef.current = routeInfo.section

    if (routeInfo.section !== 'listing' && wasListing) {
      let targetY = 0
      try {
        const raw = sessionStorage.getItem('campusnet_scroll_memory')
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {}
        targetY = Number(map[routeInfo.full] || 0)
      } catch {}

      if (targetY > 0) {
        const restore = () => window.scrollTo({ top: targetY, left: 0, behavior: 'instant' })
        requestAnimationFrame(() => {
          restore()
          window.setTimeout(restore, 80)
        })
        return
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [routeInfo.section, routeInfo.id, routeInfo.full])

  const go = (page: string) => {
    const cleanTarget = page.replace(/^#\/?/, '') || 'home'
    try {
      const raw = sessionStorage.getItem('campusnet_scroll_memory')
      const map = raw ? (JSON.parse(raw) as Record<string, number>) : {}
      map[routeInfo.full] = window.scrollY
      sessionStorage.setItem('campusnet_scroll_memory', JSON.stringify(map))
      if (cleanTarget.startsWith('listing/') && routeInfo.section !== 'listing' && !routeInfo.full.startsWith('listing')) {
        sessionStorage.setItem('campusnet_return_route', routeInfo.full)
      }
    } catch {}
    window.location.hash = cleanTarget
  }

  const { section, id, params } = routeInfo

  let page: React.ReactNode
  const protectedRoute = [
    'student-dashboard', 'provider-dashboard', 'admin-dashboard', 'saved-listings',
    'my-enquiries', 'my-reviews', 'profile-settings', 'my-listings', 'add-listing',
    'edit-listing', 'listing-enquiries', 'provider-profile-settings', 'pending-listings',
    'approved-listings', 'report-management', 'user-management', 'verification-management', 'analytics',
    'settings'
  ].includes(section)

  const requiredRole = ['student-dashboard', 'saved-listings', 'my-enquiries', 'my-reviews', 'profile-settings'].includes(section)
    ? 'student'
    : ['provider-dashboard', 'my-listings', 'add-listing', 'edit-listing', 'listing-enquiries', 'provider-profile-settings'].includes(section)
    ? 'provider'
    : ['admin-dashboard', 'pending-listings', 'approved-listings', 'report-management', 'user-management', 'verification-management', 'analytics'].includes(section)
    ? 'admin'
    : null

  if (protectedRoute && !session) {
    page = <AuthPage go={go} />
  } else if (protectedRoute && supabase && role && requiredRole && role !== requiredRole) {
    page = <Workspace role={role} go={go} />
  } else if (section === 'search') {
    page = (
      <CompareSearchPage
        go={go}
        initialQuery={params.get('q') || ''}
        initialCategory={params.get('category') || ''}
      />
    )
  } else if (section === 'compare') {
    page = <ComparePage go={go} />
  } else if (section === 'listing') {
    page = supabase ? <LiveListingPage id={id ?? ''} go={go} /> : <ListingPage id={id ?? ''} go={go} />
  } else if (section === 'flatmates') {
    page = <FlatmateMatchingPage />
  } else if (section === 'services') {
    page = <EnhancedServicesPage initialCategory={params.get('category') || ''} />
  } else if (section === 'expense-estimator' || section === 'expenses') {
    page = <ExpenseEstimatorPage />
  } else if (section === 'map') {
    page = <FullMapPage go={go} />
  } else if (section === 'colleges') {
    page = <CollegesNearbyPage go={go} />
  } else if (section === 'add-listing' && (!supabase || (session && role === 'provider'))) {
    page = <ProviderListingForm go={go} />
  } else if (section === 'provider') {
    page = <ProviderProfilePage go={go} />
  } else if (section === 'student-dashboard') {
    page = <Workspace role="student" go={go} />
  } else if (section === 'provider-dashboard') {
    page = <ProviderWorkspace go={go} />
  } else if (section === 'admin-dashboard') {
    page = <Workspace role="admin" go={go} />
  } else if (section === 'login') {
    page = <AuthPage go={go} />
  } else if (section === 'register') {
    page = <AuthPage register go={go} />
  } else if (section === 'about') {
    page = <AboutPage />
  } else if (section === 'safety') {
    page = <SafetyPage />
  } else if (section === 'saved-listings' && (!supabase || (session && role === 'student'))) {
    page = <SavedListingsPage go={go} />
  } else if (['settings', 'profile-settings', 'provider-profile-settings'].includes(section)) {
    page = <SettingsPage role={role ?? 'student'} go={go} />
  } else if (['my-enquiries', 'my-reviews'].includes(section)) {
    page = <ModulePage title={section.split('-').join(' ')} eyebrow="STUDENT AREA" role="student" go={go} />
  } else if (['my-listings', 'add-listing', 'edit-listing', 'listing-enquiries'].includes(section)) {
    page = <ModulePage title={section.split('-').join(' ')} eyebrow="PROVIDER AREA" role="provider" go={go} />
  } else if (['pending-listings', 'approved-listings', 'report-management', 'user-management', 'verification-management', 'analytics'].includes(section)) {
    page = <ModulePage title={section.split('-').join(' ')} eyebrow="ADMINISTRATION" role="admin" go={go} />
  } else {
    page = <HomePage go={go} />
  }

  return (
    <TooltipProvider delayDuration={250}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Navbar onNavigate={go} active={section} signedIn={session} role={role} onLogout={() => { void supabase?.auth.signOut(); localStorage.removeItem('campusnet_session'); window.dispatchEvent(new Event('campusnet_auth_change')); setSession(false); setRole(null); go('home') }} />
      <main id="main-content" tabIndex={-1}>
        <ErrorBoundary resetKey={`${section}:${id ?? ''}`}>
          <Suspense fallback={<LoadingState />}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      <CompareFloatingDock go={go} />
      <ToastViewport />
      <Footer onNavigate={go} />
    </TooltipProvider>
  )
}
// @daily-sync
