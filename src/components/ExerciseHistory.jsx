import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import useModalClose from './useModalClose.js';
import { muscleGroupsOf } from '../data/exercises.js';
import { getHistoryForExercise, getRecordsForExercise } from '../data/historyDb.js';
import { formatRelativeTime } from '../utils/helpers.js';

const TYPE = {
  'warm-up': { label: 'W', color: 'var(--yellow)' },
  failure: { label: 'F', color: 'var(--red)' },
  drop: { label: 'D', color: 'var(--green)' },
};

function shortDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ExerciseHistory({ exercise, onClose }) {
  const [history, setHistory] = useState(null);
  const [prs, setPrs] = useState(null);
  const [closing, closeWith] = useModalClose();

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getHistoryForExercise(exercise.id),
      getRecordsForExercise(exercise.id),
    ]).then(([h, r]) => {
      if (!cancelled) { setHistory(h); setPrs(r); }
    });
    return () => { cancelled = true; };
  }, [exercise.id]);

  const close = useMemo(() => closeWith(onClose), [closeWith, onClose]);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const unit = history?.find(e => e.sets.length)?.sets[0]?.weightUnit || 'lbs';
  const hasStats = prs && (prs.maxWeight > 0 || prs.maxReps > 0);

  return createPortal(
    <div className={`eh-overlay${closing ? ' is-closing' : ''}`} onClick={close}>
      <div
        className="eh-card"
        role="dialog"
        aria-modal="true"
        aria-label={`${exercise.name} history`}
        onClick={e => e.stopPropagation()}
      >
        <header className="eh-head">
          <div style={{ minWidth: 0 }}>
            <div className="eh-kicker">{muscleGroupsOf(exercise).join(' · ')}</div>
            <h3 className="eh-title">{exercise.name}</h3>
          </div>
          <button className="eh-close" onClick={close} aria-label="Close">&times;</button>
        </header>

        {hasStats && (
          <div className="eh-stats">
            <div className="eh-stat">
              <div className="eh-stat-value accent">
                {prs.maxWeight}<span className="eh-stat-unit">{unit}</span>
              </div>
              <div className="eh-stat-label">Best weight</div>
            </div>
            <div className="eh-stat">
              <div className="eh-stat-value">{prs.maxReps}</div>
              <div className="eh-stat-label">Best reps</div>
            </div>
            <div className="eh-stat">
              <div className="eh-stat-value">{prs.sessions}</div>
              <div className="eh-stat-label">Sessions</div>
            </div>
          </div>
        )}

        <div className="eh-body">
          {history === null ? (
            <div className="eh-empty">Loading…</div>
          ) : history.length === 0 ? (
            <div className="eh-empty">
              <div className="eh-empty-title">No history yet</div>
              <div>Finish a workout with this exercise and it shows up here.</div>
            </div>
          ) : (
            history.map((entry, i) => (
              <section
                key={i}
                className="eh-session"
                style={{ animationDelay: `${Math.min(i, 8) * 30 + 80}ms` }}
              >
                <div className="eh-session-head">
                  <span className="eh-date">{shortDate(entry.date)}</span>
                  <span className="eh-meta">
                    {[entry.templateName, formatRelativeTime(entry.date)].filter(Boolean).join(' · ')}
                  </span>
                </div>
                {entry.sets.map((s, j) => {
                  const t = TYPE[s.setType];
                  const isPr = prs && s.weight > 0 && s.weight === prs.maxWeight;
                  return (
                    <div key={j} className="eh-set">
                      <span className="eh-set-num" style={t && { color: t.color }}>
                        {t ? t.label : (s.setNumber || j + 1)}
                      </span>
                      <span className="eh-set-weight">
                        {s.weight || 0}<span className="eh-set-unit">{s.weightUnit || unit}</span>
                      </span>
                      <span className="eh-set-x">×</span>
                      <span className="eh-set-reps">{s.reps || 0}</span>
                      <span className="eh-set-pr">{isPr ? '✦' : ''}</span>
                    </div>
                  );
                })}
              </section>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
