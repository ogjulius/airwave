import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = ({ size = 16, ...rest }: P) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...rest,
});

export const Logo = ({ size = 22, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <rect x="1.5" y="9.5" width="2.6" height="5" rx="1.3" />
    <rect x="6.3" y="5" width="2.6" height="14" rx="1.3" />
    <rect x="11.1" y="7.6" width="2.6" height="8.8" rx="1.3" />
    <rect x="15.9" y="3.2" width="2.6" height="17.6" rx="1.3" />
    <rect x="20.7" y="10.4" width="2.6" height="3.2" rx="1.3" />
  </svg>
);

export const Play = ({ size = 16, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.14-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
  </svg>
);

export const Pause = ({ size = 16, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <rect x="6" y="4.5" width="4" height="15" rx="1.3" />
    <rect x="14" y="4.5" width="4" height="15" rx="1.3" />
  </svg>
);

export const SkipBack = ({ size = 18, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <path d="M18.5 5.9v12.2a1 1 0 0 1-1.54.84l-8.2-5.3v4.06a.9.9 0 0 1-1.8 0V6.3a.9.9 0 0 1 1.8 0v4.06l8.2-5.3a1 1 0 0 1 1.54.84Z" />
  </svg>
);

export const SkipFwd = ({ size = 18, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <path d="M5.5 5.9v12.2a1 1 0 0 0 1.54.84l8.2-5.3v4.06a.9.9 0 0 0 1.8 0V6.3a.9.9 0 0 0-1.8 0v4.06l-8.2-5.3a1 1 0 0 0-1.54.84Z" />
  </svg>
);

export const Shuffle = (p: P) => (
  <svg {...base(p)}>
    <path d="M16 3h5v5" />
    <path d="M4 20 21 3" />
    <path d="M21 16v5h-5" />
    <path d="M15 15l6 6" />
    <path d="M4 4l5 5" />
  </svg>
);

export const Repeat = (p: P) => (
  <svg {...base(p)}>
    <path d="M17 2l4 4-4 4" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <path d="M7 22l-4-4 4-4" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

export const RepeatOne = (p: P) => (
  <svg {...base(p)}>
    <path d="M17 2l4 4-4 4" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <path d="M7 22l-4-4 4-4" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    <path d="M11.4 10.4 13 9.6v4.8" strokeWidth="2.1" />
  </svg>
);

export const Search = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.6-3.6" />
  </svg>
);

export const Home = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 10.2 12 3l9 7.2" />
    <path d="M5 9.6V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.6" />
    <path d="M9.5 21v-6h5v6" />
  </svg>
);

export const Compass = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.2 8.8-2 5.2-5.2 2 2-5.2 5.2-2Z" />
  </svg>
);

export const Heart = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20.3 4.6 13a4.8 4.8 0 0 1 0-6.8 4.8 4.8 0 0 1 6.8 0l.6.6.6-.6a4.8 4.8 0 0 1 6.8 0 4.8 4.8 0 0 1 0 6.8Z" />
  </svg>
);

export const Plus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const Queue = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h11M4 12h11M4 17h7" />
    <path d="M19 10.5v8.2" />
    <circle cx="17.2" cy="18.8" r="1.8" />
  </svg>
);

export const Trash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16" />
    <path d="M9 7V4.8A.8.8 0 0 1 9.8 4h4.4a.8.8 0 0 1 .8.8V7" />
    <path d="M6 7l1 12.2a1 1 0 0 0 1 .8h8a1 1 0 0 0 1-.8L18 7" />
  </svg>
);

export const X = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const ChevLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const ChevRight = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);

export const Volume = ({ level = 2, ...p }: P & { level?: 0 | 1 | 2 }) => (
  <svg {...base(p)}>
    <path d="M11 5.5 6.5 9H3.8a.8.8 0 0 0-.8.8v4.4a.8.8 0 0 0 .8.8h2.7L11 18.5Z" />
    {level === 0 ? (
      <path d="m15.5 9.5 5 5m0-5-5 5" />
    ) : (
      <>
        <path d="M15.4 9.6a3.4 3.4 0 0 1 0 4.8" />
        {level === 2 && <path d="M18 7a7 7 0 0 1 0 10" />}
      </>
    )}
  </svg>
);

export const Verified = ({ size = 13, ...r }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...r}>
    <path d="M12 1.8l2.3 1.9 3-.3 1.1 2.8 2.6 1.5-.7 2.9.7 2.9-2.6 1.5-1.1 2.8-3-.3L12 21.4l-2.3-1.9-3 .3-1.1-2.8L3 15.5l.7-2.9L3 9.7l2.6-1.5 1.1-2.8 3 .3Z" />
    <path d="m8.4 12.1 2.4 2.4 4.8-4.8" stroke="var(--bg)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Menu = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const Note = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 18.5V6.3l10-2v12" />
    <circle cx="6.2" cy="18.5" r="2.8" />
    <circle cx="16.2" cy="16.3" r="2.8" />
  </svg>
);

export const Radio = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="2.4" />
    <path d="M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 15.9a5.5 5.5 0 0 0 0-7.8" />
    <path d="M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 18.7a9.5 9.5 0 0 0 0-13.4" />
  </svg>
);

export const Info = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.8h.01" />
  </svg>
);

export const Sun = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
  </svg>
);

export const Moon = (p: P) => (
  <svg {...base(p)}>
    <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" />
  </svg>
);

export const Grip = (p: P) => (
  <svg {...base(p)} strokeWidth="2">
    <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
  </svg>
);

export const Download = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5v11" />
    <path d="m7.6 10.4 4.4 4.4 4.4-4.4" />
    <path d="M4 18.5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1" />
  </svg>
);

export const Upload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 14.5v-11" />
    <path d="m7.6 7.6 4.4-4.4 4.4 4.4" />
    <path d="M4 18.5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1" />
  </svg>
);

export const Spark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.2l1.9 5.2 5.2 1.9-5.2 1.9L12 17.4l-1.9-5.2L4.9 10.3l5.2-1.9Z" />
    <path d="M18.8 16.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7Z" />
  </svg>
);
