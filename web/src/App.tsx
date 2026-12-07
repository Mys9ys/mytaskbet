import {Navigate, Route, Routes} from 'react-router-dom';
import {AuthProvider, useAuth} from './context/AuthContext';
import {AppShell} from './layout/AppShell';
import {AuthPage} from './pages/AuthPage';
import {CreatePage} from './pages/CreatePage';
import {EditPage} from './pages/EditPage';
import {HistoryPage} from './pages/HistoryPage';
import {OAuthCallbackPage} from './pages/OAuthCallbackPage';
import {ProfilePage} from './pages/ProfilePage';
import {RankPage} from './pages/RankPage';
import {TodayPage} from './pages/TodayPage';

function RequireAuth({children}: {children: React.ReactNode}) {
  const {user, loading} = useAuth();
  if (loading) {
    return (
      <div className="app-shell">
        <div className="phone">
          <p className="hint">Загрузка…</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<Navigate to="/login?tab=register" replace />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }>
          <Route index element={<TodayPage />} />
          <Route path="create" element={<CreatePage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="rank" element={<RankPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="edit/:id" element={<EditPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
