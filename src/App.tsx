import { lazy, Suspense } from 'react';
import type { ComponentType } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider } from './AuthContext';
import { Radio } from 'lucide-react';

const Home = lazy(() => import('./pages/Home'));
const Jobs = lazy(() => import('./pages/Jobs'));
const Crew = lazy(() => import('./pages/Crew'));
const Regulations = lazy(() => import('./pages/Regulations'));
const Locker = lazy(() => import('./pages/Locker'));
const Settlement = lazy(() => import('./pages/Settlement'));
const RegisterCaptain = lazy(() => import('./pages/RegisterCaptain'));
const PostJob = lazy(() => import('./pages/PostJob'));
const PostCrew = lazy(() => import('./pages/PostCrew'));
const TheLoop = lazy(() => import('./pages/TheLoop'));
const MapPage = lazy(() => import('./pages/Map'));
const EditCaptainProfile = lazy(() => import('./pages/EditCaptainProfile'));
const Hub = lazy(() => import('./pages/Hub'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Login = lazy(() => import('./pages/Login'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Contact = lazy(() => import('./pages/Contact'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ConfirmEmailChange = lazy(() => import('./pages/ConfirmEmailChange'));

function RouteLoadingFallback() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] p-8">
      <div className="brutal-border bg-surface p-6 flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-maritime animate-pulse">
        <Radio className="h-4 w-4 animate-spin text-maritime" />
        <span>SYNCING WHEELHOUSE TELEMETRY...</span>
      </div>
    </div>
  );
}

const page = (Page: ComponentType) => (
  <Suspense fallback={<RouteLoadingFallback />}>
    <Page />
  </Suspense>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={page(Home)} />
            <Route path="login" element={page(Login)} />
            <Route path="signup" element={<Navigate to="/login?mode=signup" replace />} />
            <Route path="map" element={page(MapPage)} />
            <Route path="jobs" element={page(Jobs)} />
            <Route path="post-job" element={page(PostJob)} />
            <Route path="crew" element={page(Crew)} />
            <Route path="post-crew" element={page(PostCrew)} />
            <Route path="regulations" element={page(Regulations)} />
            <Route path="locker" element={page(Locker)} />
            <Route path="settlement" element={page(Settlement)} />
            <Route path="register-captain" element={page(RegisterCaptain)} />
            <Route path="edit-profile" element={page(EditCaptainProfile)} />
            <Route path="the-loop" element={page(TheLoop)} />
            <Route path="loop" element={page(TheLoop)} />
            <Route path="hub" element={page(Hub)} />
            <Route path="messages" element={page(Hub)} />
            <Route path="verify-email" element={page(VerifyEmail)} />
            <Route path="confirm-email-change" element={page(ConfirmEmailChange)} />
            <Route path="forgot-password" element={page(ForgotPassword)} />
            <Route path="reset-password" element={page(ResetPassword)} />
            <Route path="terms" element={page(Terms)} />
            <Route path="privacy" element={page(Privacy)} />
            <Route path="contact" element={page(Contact)} />
            <Route path="*" element={page(NotFound)} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
