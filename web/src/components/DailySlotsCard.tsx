import {useEffect, useState} from 'react';
import * as Auth from '../services/auth';
import {useAuth} from '../context/AuthContext';
import {SoftConfirm} from './SoftConfirm';

export function DailySlotsCard() {
  const {user, refreshUser} = useAuth();
  const [offer, setOffer] = useState<Awaited<
    ReturnType<typeof Auth.getDailySlotOffer>
  > | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    try {
      setOffer(await Auth.getDailySlotOffer());
      setErr(null);
    } catch (e: unknown) {
      setErr('Не удалось загрузить слоты');
    }
  };

  useEffect(() => {
    void load();
  }, [user?.task_slots, user?.achievement_points]);

  const slots = user?.task_slots ?? offer?.current_slots ?? 3;
  const full = slots >= 10;

  const buy = async () => {
    setBusy(true);
    setConfirm(false);
    try {
      await Auth.buyDailySlot();
      await refreshUser();
      await load();
      setNotice('Слот куплен');
    } catch (e: unknown) {
      const msg =
        (e as {response?: {data?: {detail?: string}}})?.response?.data?.detail ??
        'Покупка не удалась';
      setNotice(String(msg));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={`slots-card${full ? ' full' : ''}`}>
        <div className="slots-head">
          <span>Слоты дня: {slots}/10</span>
          <span>Очки: {user?.achievement_points ?? 0}</span>
        </div>
        <div className="slots-cells">
          {Array.from({length: 10}).map((_, i) => (
            <span key={i} className={i < slots ? 'on' : ''} />
          ))}
        </div>
        {err ? <p className="err">{err}</p> : null}
        {!full && offer ? (
          <button
            type="button"
            className="btn btn-primary"
            style={{marginTop: 10}}
            disabled={busy || !offer.can_afford}
            onClick={() => setConfirm(true)}>
            +1 слот за {offer.cost_achievement_points} очков
          </button>
        ) : null}
        {full ? (
          <p className="hint" style={{margin: '10px 0 0'}}>
            Максимум слотов. Дальше — через VK-рекламу (скоро).
          </p>
        ) : null}
      </div>
      <SoftConfirm
        open={confirm}
        title="Купить слот?"
        message={
          offer
            ? `Списать ${offer.cost_achievement_points} очков достижений за слот ${offer.next_slots}?`
            : ''
        }
        confirmLabel="Купить"
        onCancel={() => setConfirm(false)}
        onConfirm={() => void buy()}
      />
      <SoftConfirm
        open={Boolean(notice)}
        title="Готово"
        message={notice ?? ''}
        singleAction
        confirmLabel="Ок"
        onCancel={() => setNotice(null)}
        onConfirm={() => setNotice(null)}
      />
    </>
  );
}
