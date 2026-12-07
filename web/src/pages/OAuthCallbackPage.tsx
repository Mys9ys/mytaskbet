import {useEffect, useState} from 'react';
import {Navigate, useNavigate, useSearchParams} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';

export function OAuthCallbackPage() {
  const {user, loading, acceptToken} = useAuth();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const error = params.get('error');
    const token = params.get('token');
    if (error) {
      setErr(error);
      return;
    }
    if (!token) {
      setErr('Нет токена от OAuth');
      return;
    }
    (async () => {
      try {
        await acceptToken(token);
        nav('/', {replace: true});
      } catch {
        setErr('Не удалось сохранить сессию');
      }
    })();
  }, [params, acceptToken, nav]);

  if (!loading && user) return <Navigate to="/" replace />;

  return (
    <div className="app-shell">
      <div className="phone">
        <div className="auth-page">
          <h1>myTaskBet</h1>
          {err ? (
            <>
              <p className="err">{err}</p>
              <button type="button" className="btn btn-primary" onClick={() => nav('/login')}>
                На старт
              </button>
            </>
          ) : (
            <p className="hint">Вход через ВК…</p>
          )}
        </div>
      </div>
    </div>
  );
}
