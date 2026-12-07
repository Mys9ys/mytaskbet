import {useEffect, useState, type FormEvent} from 'react';
import {Navigate, useNavigate, useSearchParams} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import api from '../services/api';

type Mode = 'login' | 'register';

export function AuthPage() {
  const {user, loading, login, register} = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(
    params.get('tab') === 'register' ? 'register' : 'login',
  );
  const [loginId, setLoginId] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [vkReady, setVkReady] = useState(false);

  useEffect(() => {
    api
      .get<{providers: string[]}>('/auth/oauth/providers')
      .then(r => setVkReady((r.data.providers ?? []).includes('vk')))
      .catch(() => setVkReady(false));
  }, []);

  if (!loading && user) return <Navigate to="/" replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      if (mode === 'login') {
        await login(loginId.trim(), password);
      } else {
        await register(username.trim(), email.trim(), password);
      }
      nav('/', {replace: true});
    } catch (ex: unknown) {
      const detail = (ex as {response?: {data?: {detail?: string}}})?.response?.data
        ?.detail;
      setErr(
        detail
          ? String(detail)
          : mode === 'login'
            ? 'Не удалось войти'
            : 'Регистрация не удалась',
      );
    } finally {
      setBusy(false);
    }
  };

  const startVk = () => {
    if (!vkReady) {
      setErr(
        'VK ещё не подключён: нужны VK_CLIENT_ID / VK_CLIENT_SECRET в backend/.env (см. docs/VK-OAUTH.md).',
      );
      return;
    }
    // Relative /api — Vite proxy locally, same host on Beget
    window.location.href = '/api/auth/oauth/vk/start?client=web';
  };

  return (
    <div className="app-shell">
      <div className="phone">
        <div className="auth-page auth-welcome">
          <div className="auth-brand">
            <img src="/icon-256.png" alt="myTaskBet" className="auth-logo" />
            <h1>myTaskBet</h1>
            <p className="auth-tagline">Задачи со ставкой. День за днём.</p>
          </div>

          <div className="seg auth-seg">
            <button
              type="button"
              className={mode === 'login' ? 'on' : ''}
              onClick={() => {
                setMode('login');
                setErr(null);
              }}>
              Войти
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'on' : ''}
              onClick={() => {
                setMode('register');
                setErr(null);
              }}>
              Регистрация
            </button>
          </div>

          <form onSubmit={e => void onSubmit(e)}>
            {mode === 'login' ? (
              <input
                className="field"
                placeholder="Логин или email"
                autoComplete="username"
                value={loginId}
                onChange={e => setLoginId(e.target.value)}
                required
              />
            ) : (
              <>
                <input
                  className="field"
                  placeholder="Имя пользователя"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                />
                <input
                  className="field"
                  type="email"
                  placeholder="Email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </>
            )}
            <input
              className="field"
              type="password"
              placeholder="Пароль"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 6 : undefined}
            />
            {err ? <p className="err">{err}</p> : null}
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? '…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
            </button>
          </form>

          <div className="auth-or">
            <span>или</span>
          </div>

          <button
            type="button"
            className={`btn btn-vk${vkReady ? '' : ' muted'}`}
            disabled={busy}
            onClick={startVk}>
            Войти через ВКонтакте
          </button>
          {!vkReady ? (
            <p className="hint auth-vk-hint">Кнопка готова — ключи VK добавим в .env</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
