import { MUSCLE_GROUPS } from '../data/exercises.js';

// Multi-select muscle groups for a custom exercise. At least one stays selected;
// the order picked is kept (the first is the exercise's primary group).
export default function MuscleGroupChips({ value, onChange }) {
  const toggle = (mg) => {
    if (value.includes(mg)) {
      if (value.length > 1) onChange(value.filter(g => g !== mg));
    } else {
      onChange([...value, mg]);
    }
  };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {MUSCLE_GROUPS.map(mg => {
        const on = value.includes(mg);
        return (
          <button
            key={mg}
            onClick={() => toggle(mg)}
            aria-pressed={on}
            style={{
              padding: '8px 14px',
              minHeight: 36,
              fontSize: 12,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              background: on ? 'var(--accent)' : 'transparent',
              color: on ? 'var(--accent-text)' : 'var(--text-muted)',
              border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
              transition: 'background-color 0.15s, color 0.15s, border-color 0.15s',
            }}
          >
            {mg}
          </button>
        );
      })}
    </div>
  );
}
