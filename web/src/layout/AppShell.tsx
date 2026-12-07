import {NavLink, Outlet, useLocation} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import {SoftHeader} from '../components/SoftHeader';

const TABS = [
  {to: '/', label: 'Сегодня', icon: '/icons/icon-nav-home.jpg', end: true},
  {to: '/create', label: 'Создать', icon: '/icons/icon-act-plus.jpg'},
  {to: '/history', label: 'История', icon: '/icons/icon-nav-history.jpg'},
  {to: '/rank', label: 'Рейтинг', icon: '/icons/icon-nav-rank.jpg'},
  {to: '/profile', label: 'Профиль', icon: '/icons/icon-nav-profile.jpg'},
] as const;

const TITLES: Record<string, string> = {
  '/': 'Сегодня',
  '/create': 'Новая задача',
  '/history': 'История',
  '/rank': 'Рейтинг',
  '/profile': 'Профиль',
};

export function AppShell() {
  const {user} = useAuth();
  const {pathname} = useLocation();
  const title =
    TITLES[pathname] ??
    (pathname.startsWith('/edit') ? 'Правка' : 'myTaskBet');

  return (
    <div className="app-shell">
      <div className="phone">
        <SoftHeader title={title} points={user?.points} />
        <div className="phone-body">
          <Outlet />
        </div>
        <nav className="tabs">
          {TABS.map(t => (
            <NavLink
              key={t.to}
              to={t.to}
              end={'end' in t ? t.end : false}
              className={({isActive}) => `tab${isActive ? ' active' : ''}`}>
              <img src={t.icon} alt="" />
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
