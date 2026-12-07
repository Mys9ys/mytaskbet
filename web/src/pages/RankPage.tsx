import {useEffect, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import * as Rankings from '../services/rankings';

export function RankPage() {
  const {user} = useAuth();
  const [rows, setRows] = useState<Rankings.LeaderboardEntry[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setRows(await Rankings.leaderboard(30));
        setErr(null);
      } catch {
        setErr('Рейтинг недоступен');
      }
    })();
  }, []);

  return (
    <div className="main-pane">
      {err ? <p className="err">{err}</p> : null}
      <div className="card" style={{padding: 0, overflow: 'hidden'}}>
        {rows.map(r => (
          <div
            key={r.user_id}
            className={`rank-row${r.username === user?.username ? ' me' : ''}`}>
            <div className="place">{r.rank_position}</div>
            <div style={{flex: 1}}>
              <div className="task-title" style={{fontSize: 13}}>
                {r.username}
              </div>
            </div>
            <strong>{r.value}</strong>
          </div>
        ))}
        {!rows.length && !err ? <p className="hint">Пока никого</p> : null}
      </div>
    </div>
  );
}
