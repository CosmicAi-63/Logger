import { useContext, useState, useRef } from 'react';
import { AppContext } from '../App.jsx';

const tabs = [
  {
    id: 'home',
    label: 'Home',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'exercises',
    label: 'Exercises',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 6.5h11M6.5 17.5h11"/>
        <path d="M4 10v4M8 8v8M16 8v8M20 10v4"/>
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
      </svg>
    ),
  },
];

export default function BottomNav() {
  const { screen, setScreen, activeWorkout, workoutMinimized, setWorkoutMinimized } = useContext(AppContext);
  const [dragY, setDragY] = useState(0);
  const startY = useRef(0);
  const dragging = useRef(false);

  if (activeWorkout && !workoutMinimized) return null;

  const handleTouchStart = (e) => {
    startY.current = e.touches[0].clientY;
    dragging.current = true;
    setDragY(0);
  };

  const handleTouchMove = (e) => {
    if (!dragging.current) return;
    const diff = startY.current - e.touches[0].clientY;
    setDragY(Math.max(0, diff));
  };

  const handleTouchEnd = () => {
    if (dragY > 60) {
      setWorkoutMinimized(false);
    }
    setDragY(0);
    dragging.current = false;
  };

  return (
    <>
      {activeWorkout && workoutMinimized && (
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={() => setWorkoutMinimized(false)}
          role="button"
          aria-label="Resume workout"
          style={{
            position: 'fixed',
            bottom: `calc(var(--nav-height) + var(--safe-bottom))`,
            left: 0,
            right: 0,
            zIndex: 50,
            background: 'var(--surface)',
            borderTop: '1px solid var(--border)',
            minHeight: 52,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            cursor: 'pointer',
            transform: `translateY(-${dragY}px)`,
            transition: dragY > 0 ? 'none' : 'transform 0.2s',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 13,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {activeWorkout.templateName || 'Workout'}
            </div>
            <div style={{
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--text-muted)',
              marginTop: 2,
            }}>
              In progress
            </div>
          </div>
          <span style={{
            fontSize: 12,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--accent)',
            flexShrink: 0,
          }}>
            Resume
          </span>
        </div>
      )}
      <nav style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: `calc(var(--nav-height) + var(--safe-bottom))`,
        paddingBottom: 'var(--safe-bottom)',
        background: 'var(--bg)',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        zIndex: 50,
      }}>
        {tabs.map(tab => {
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { setScreen(tab.id); window.scrollTo(0, 0); }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '3px',
                padding: '6px 16px',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                background: 'none',
                border: 'none',
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                transition: 'color 0.15s',
                minWidth: '64px',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
