type Props = {
  open: boolean;
  title: string;
  message: string;
  cancelLabel?: string;
  confirmLabel?: string;
  singleAction?: boolean;
  tone?: 'ok' | 'danger' | 'neutral';
  onCancel: () => void;
  onConfirm: () => void;
};

export function SoftConfirm({
  open,
  title,
  message,
  cancelLabel = 'Отмена',
  confirmLabel = 'Да',
  singleAction = false,
  tone = 'ok',
  onCancel,
  onConfirm,
}: Props) {
  if (!open) return null;
  const bg = tone === 'danger' ? '#dc2626' : tone === 'ok' ? '#0ea5e9' : '#334155';
  return (
    <div className="modal-backdrop" onClick={singleAction ? onConfirm : onCancel}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          {!singleAction ? (
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              {cancelLabel}
            </button>
          ) : null}
          <button
            type="button"
            className="btn"
            style={{background: bg, color: '#fff'}}
            onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
