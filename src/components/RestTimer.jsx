import { useState, useEffect, useRef } from 'react';
import { formatTimer } from '../utils/helpers.js';

// Shown only while a rest is running; the rest length is set from the exercise menu.
export default function RestTimer({ duration, endAt, onDismiss }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
  const intervalRef = useRef(null);
  const onDismissRef = useRef(onDismiss);
  useEffect(() => { onDismissRef.current = onDismiss; });

  useEffect(() => {
    // Wall-clock based so the countdown stays correct if iOS throttles timers in the background
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(intervalRef.current);
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        onDismissRef.current();
      }
    };
    tick();
    intervalRef.current = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(intervalRef.current);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [endAt]);

  const progress = Math.min(1, remaining / duration);
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: '8px 4px',
      background: 'var(--highlight)',
      borderTop: '1px solid var(--border)',
    }}>
      <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
        <svg width="36" height="36" viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="18" cy="18" r={radius} fill="none" stroke="var(--border)" strokeWidth="2.5" />
          <circle
            cx="18" cy="18" r={radius}
            fill="none"
            stroke="var(--text-secondary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 10,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: 'var(--text)',
        }}>
          {formatTimer(remaining)}
        </div>
      </div>

      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>
        Rest
      </div>

      <button
        onClick={() => { clearInterval(intervalRef.current); onDismiss(); }}
        style={{
          padding: '6px 14px',
          fontSize: 12,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'var(--text-muted)',
          background: 'transparent',
          border: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        Skip
      </button>
    </div>
  );
}
