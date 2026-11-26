import styles from './common.module.css';

// Original mark: an open book with a connection node above it (learning + connection).
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Smart School Connect logo">
      <defs>
        <linearGradient id="sscg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F46E5" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#sscg)" />
      <path d="M14 20c6-3 12-3 18 1v25c-6-4-12-4-18-1z" fill="#fff" />
      <path d="M50 20c-6-3-12-3-18 1v25c6-4 12-4 18-1z" fill="#fff" opacity=".82" />
      <circle cx="32" cy="14" r="4" fill="#2DD4BF" />
      <path d="M32 18v6" stroke="#2DD4BF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ tagline = false, size = 36 }: { tagline?: boolean; size?: number }) {
  return (
    <span className={styles.logoWrap}>
      <LogoMark size={size} />
      <span className={styles.logoText}>
        Smart School Connect
        {tagline && <small>Connecting Every Classroom. Empowering Every Future.</small>}
      </span>
    </span>
  );
}
