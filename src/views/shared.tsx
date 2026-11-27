import type { ReactNode } from 'react';
import { Info } from '../components/Icons';

export function SectionHead({
  title,
  hint,
  right,
  icon,
}: {
  title: string;
  hint?: string;
  right?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {icon && <span style={{ color: 'var(--accent)', display: 'flex' }}>{icon}</span>}
      {hint && <span className="hint">{hint}</span>}
      {right && <span className="right">{right}</span>}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="error-note" role="status">
      <Info size={18} />
      <span>
        {message}. Audius discovery nodes rotate — try again in a moment, or pick a different genre.
      </span>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
