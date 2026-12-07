import {DailySlotsCard} from '../components/DailySlotsCard';
import {useAuth} from '../context/AuthContext';

export function ProfilePage() {
  const {user, logout, refreshUser} = useAuth();

  return (
    <div className="main-pane">
      <div className="card">
        <p className="task-title">{user?.username}</p>
        <p className="task-meta">{user?.email}</p>
      </div>
      <div className="kpi-row">
        <div className="kpi">
          <div className="lab">Баланс</div>
          <div className="val">{user?.points ?? 0}</div>
        </div>
        <div className="kpi">
          <div className="lab">Стрик</div>
          <div className="val">{user?.streak_count ?? 0}</div>
        </div>
        <div className="kpi">
          <div className="lab">Макс</div>
          <div className="val">{user?.max_streak ?? 0}</div>
        </div>
      </div>
      <div className="kpi-row">
        <div className="kpi">
          <div className="lab">Заработано</div>
          <div className="val">{user?.total_earned_points ?? 0}</div>
        </div>
        <div className="kpi">
          <div className="lab">Минус</div>
          <div className="val">{user?.negative_points ?? 0}</div>
        </div>
        <div className="kpi">
          <div className="lab">Очки</div>
          <div className="val">{user?.achievement_points ?? 0}</div>
        </div>
      </div>

      <DailySlotsCard />

      <button
        type="button"
        className="btn btn-ghost"
        style={{width: '100%', marginBottom: 8}}
        onClick={() => void refreshUser()}>
        Обновить
      </button>
      <button
        type="button"
        className="btn"
        style={{
          width: '100%',
          background: '#fff',
          border: '1.5px solid #fca5a5',
          color: '#dc2626',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
        onClick={logout}>
        <img
          src="/icons/icon-act-logout.jpg"
          alt=""
          style={{width: 22, height: 22, borderRadius: 6}}
        />
        Выйти
      </button>
    </div>
  );
}
