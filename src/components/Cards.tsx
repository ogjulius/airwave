import type { ReactNode } from 'react';
import { Play } from './Icons';

interface CardProps {
  title: string;
  subtitle?: string;
  image: string | null;
  round?: boolean;
  onOpen: () => void;
  onPlay?: () => void;
}

export function Card({ title, subtitle, image, round, onOpen, onPlay }: CardProps) {
  return (
    <li>
      <div
        className="card"
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        }}
      >
        <div className={`card-art${round ? ' round' : ''}`}>
          {image ? <img src={image} alt="" loading="lazy" decoding="async" /> : null}
          {onPlay && (
            <button
              type="button"
              className="card-play"
              aria-label={`Play ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                onPlay();
              }}
            >
              <Play size={15} />
            </button>
          )}
        </div>
        <div className="card-title">{title}</div>
        {subtitle && <div className="card-sub">{subtitle}</div>}
      </div>
    </li>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <ul className="grid">{children}</ul>;
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="grid" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} style={{ padding: 10 }}>
          <div className="skeleton" style={{ aspectRatio: 1, marginBottom: 11 }} />
          <div className="skeleton" style={{ height: 13, width: '75%', marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 11, width: '45%' }} />
        </li>
      ))}
    </ul>
  );
}
