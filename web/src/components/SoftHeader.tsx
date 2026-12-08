import {useMemo, useState} from 'react';

type Props = {
  title: string;
  points?: number;
};

function shareUrl(): string {
  if (typeof window === 'undefined') return 'https://mytaskbet.ru';
  return window.location.origin || 'https://mytaskbet.ru';
}

function qrImg(data: string, size: number): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=1&data=${encodeURIComponent(data)}`;
}

export function SoftHeader({title, points}: Props) {
  const url = useMemo(() => shareUrl(), []);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const onShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'myTaskBet',
          text: 'Задачи со ставкой — открой в браузере',
          url,
        });
        return;
      }
    } catch {
      /* user cancelled share */
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setOpen(true);
    }
  };

  return (
    <>
      <header className="soft-header">
        <h1>{title}</h1>
        {typeof points === 'number' ? (
          <div className="header-right">
            <div className="balance-pill">{points} ◎</div>
            <button
              type="button"
              className="share-qr-btn"
              title="Поделиться ссылкой на приложение"
              aria-label="QR и ссылка на myTaskBet"
              onClick={() => setOpen(true)}>
              <img src={qrImg(url, 64)} alt="" width={28} height={28} />
            </button>
          </div>
        ) : null}
      </header>

      {open ? (
        <div className="share-qr-backdrop" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="share-qr-sheet" onClick={e => e.stopPropagation()}>
            <p className="share-qr-title">Открой с телефона</p>
            <p className="share-qr-hint">Наведи камеру на QR — откроется myTaskBet</p>
            <img className="share-qr-big" src={qrImg(url, 220)} alt={`QR ${url}`} width={220} height={220} />
            <p className="share-qr-url">{url}</p>
            <div className="share-qr-actions">
              <button type="button" className="btn btn-primary" onClick={onShare}>
                {copied ? 'Ссылка скопирована' : 'Поделиться ссылкой'}
              </button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                Закрыть
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
