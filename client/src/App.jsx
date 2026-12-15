import { lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import ScrollToTop from './components/ScrollToTop'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './pages/Home'

// every other page is downloaded the first time it is opened
const Places = lazy(() => import('./pages/Places'))
const PlaceDetails = lazy(() => import('./pages/PlaceDetails'))
const About = lazy(() => import('./pages/About'))
const MapExplore = lazy(() => import('./pages/MapExplore'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Trips = lazy(() => import('./pages/Trips'))
const TripDetails = lazy(() => import('./pages/TripDetails'))
const Profile = lazy(() => import('./pages/Profile'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const ManagePlaces = lazy(() => import('./pages/admin/ManagePlaces'))
const ManageUsers = lazy(() => import('./pages/admin/ManageUsers'))
const NotFound = lazy(() => import('./pages/NotFound'))

const loading = (
  <main className="cd-page" style={{ minHeight: '70vh' }}>
    <p className="state" role="status">Loading…</p>
  </main>
)

export default function App() {
  const { pathname } = useLocation()

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={loading}>
          <Routes>
            {/* Guest, user, admin */}
            <Route path="/" element={<Home />} />
            <Route path="/places" element={<Places />} />
            <Route path="/places/:id" element={<PlaceDetails />} />
            <Route path="/about" element={<About />} />
            <Route path="/map" element={<MapExplore />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Logged-in users */}
            <Route element={<ProtectedRoute />}>
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/trips" element={<Trips />} />
              <Route path="/trips/:id" element={<TripDetails />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Admin only */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/places" element={<ManagePlaces />} />
              <Route path="/admin/users" element={<ManageUsers />} />
            </Route>

            {/* anything else */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <Footer />
    </>
  )
}
