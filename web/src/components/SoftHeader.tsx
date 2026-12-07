type Props = {
  title: string;
  points?: number;
};

export function SoftHeader({title, points}: Props) {
  return (
    <header className="soft-header">
      <h1>{title}</h1>
      {typeof points === 'number' ? (
        <div className="balance-pill">{points} ◎</div>
      ) : null}
    </header>
  );
}
