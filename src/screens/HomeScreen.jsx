import { useState, useContext } from 'react';
import { AppContext } from '../App.jsx';
import { getTemplates, getWorkouts, getExercises, deleteTemplate } from '../data/db.js';
import { generateId, formatRelativeTime, formatDate } from '../utils/helpers.js';
import { shareTemplate, shareAllTemplates } from '../utils/share.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Sheet from '../components/Sheet.jsx';

export default function HomeScreen() {
  const { startWorkout, startQuickWorkout, setEditingTemplate, setViewingWorkout, setEditingWorkout, forceUpdate } = useContext(AppContext);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [confirmStart, setConfirmStart] = useState(null);
  const [menuTemplate, setMenuTemplate] = useState(null);
  const [showTemplatesMenu, setShowTemplatesMenu] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [menuWorkout, setMenuWorkout] = useState(null);

  const allExercises = getExercises();
  const getExName = (id) => allExercises.find(e => e.id === id)?.name || 'Unknown';

  const buildSummary = (template) => {
    if (!template?.exercises?.length) return [];
    return template.exercises.map(ex => {
      const setCount = ex.sets?.length || ex.defaultSets || 3;
      return `${setCount} x ${getExName(ex.exerciseId)}`;
    });
  };

  const allWorkouts = getWorkouts().sort((a, b) =>
    new Date(b.completedAt) - new Date(a.completedAt)
  );

  const getLastCompleted = (templateId) => {
    const w = allWorkouts.find(w => w.templateId === templateId);
    return w?.completedAt || null;
  };

  const templates = getTemplates().sort((a, b) => {
    const aLast = getLastCompleted(a.id);
    const bLast = getLastCompleted(b.id);
    if (!aLast && !bLast) return 0;
    if (!aLast) return -1;
    if (!bLast) return 1;
    return new Date(aLast) - new Date(bLast);
  });

  const workouts = allWorkouts;

  const totalWorkouts = workouts.length;

  const handleDelete = () => {
    if (!deleteConfirm) return;
    deleteTemplate(deleteConfirm.id);
    setDeleteConfirm(null);
    forceUpdate();
  };

  return (
    <div className="screen">
      {/* Hero */}
      <div style={{ marginBottom: 32, paddingTop: 12 }}>
        <h1 style={{
          fontSize: 44,
          fontWeight: 800,
          letterSpacing: '-0.03em',
          lineHeight: 1.05,
          marginBottom: 8,
        }}>
          <span className="serif-italic" style={{ color: 'var(--accent)' }}>
            Logger
          </span>
        </h1>
        {totalWorkouts > 0 && (
          <div className="label" style={{ margin: 0 }}>
            {totalWorkouts} session{totalWorkouts !== 1 ? 's' : ''} logged
          </div>
        )}
      </div>

      {/* Templates */}
      <div style={{ marginBottom: 40 }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}>
          <span className="label">Templates</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {templates.length > 0 && (
              <button
                onClick={() => setShowTemplatesMenu(true)}
                aria-label="Template options"
                style={{
                  width: 44,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  fontSize: 18,
                  lineHeight: 1,
                }}
              >
                &#x22EE;
              </button>
            )}
            <button
              onClick={() => setShowNewMenu(true)}
              style={{
                width: 44,
                height: 44,
                background: 'var(--accent)',
                color: 'var(--accent-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 400,
              }}
            >
              +
            </button>
          </div>
        </div>

        {templates.length === 0 ? (
          <div className="empty-state" style={{
            padding: '32px 24px',
            border: '1px solid var(--border)',
          }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Create your first template
            </span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {templates.map(t => (
              <div
                key={t.id}
                onClick={() => setConfirmStart(t)}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  padding: '16px',
                  position: 'relative',
                  cursor: 'pointer',
                }}
              >
                <div style={{
                  fontSize: 15,
                  fontWeight: 700,
                  marginBottom: 8,
                  paddingRight: 36,
                  textTransform: 'uppercase',
                  letterSpacing: '0.02em',
                  lineHeight: 1.3,
                }}>
                  {t.name || 'Untitled Template'}
                </div>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}>
                  <span>{formatRelativeTime(getLastCompleted(t.id))}</span>
                  {t.exercises.length > 0 && (
                    <span>{t.exercises.length} exercise{t.exercises.length !== 1 ? 's' : ''}</span>
                  )}
                </div>
                {/* Menu button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuTemplate(t);
                  }}
                  aria-label={`${t.name || 'Template'} options`}
                  style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 44,
                    height: 44,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                    fontSize: 16,
                    lineHeight: 1,
                  }}
                >
                  &#x22EE;
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Workout History */}
      <div>
        <button
          onClick={() => setHistoryOpen(prev => !prev)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            padding: '12px 0',
            marginBottom: historyOpen ? 4 : 0,
            background: 'none',
          }}
        >
          <span className="label" style={{ margin: 0 }}>History</span>
          <span style={{
            color: 'var(--text-muted)',
            fontSize: 18,
            lineHeight: 1,
            transition: 'transform 0.2s',
            transform: historyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          }}>
            &#x25BE;
          </span>
        </button>

        {historyOpen && <div style={{ borderTop: '1px solid var(--border)' }}>
          {workouts.length === 0 ? (
            <div style={{
              padding: '24px 0',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 13,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}>
              Complete a workout to see it here
            </div>
          ) : (
            workouts.map(w => (
              <div
                key={w.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <button
                  onClick={() => setViewingWorkout(w)}
                  style={{
                    flex: 1,
                    textAlign: 'left',
                    padding: '14px 0',
                    background: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{
                      fontSize: 15,
                      fontWeight: 600,
                      marginBottom: 2,
                      letterSpacing: '-0.01em',
                    }}>
                      {w.templateName || 'Workout'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatDate(w.completedAt)} · {w.exercises.length} exercise{w.exercises.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setMenuWorkout(w)}
                  aria-label="Workout options"
                  style={{
                    width: 44,
                    height: 44,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                    fontSize: 16,
                    lineHeight: 1,
                    flexShrink: 0,
                  }}
                >
                  &#x22EE;
                </button>
              </div>
            ))
          )}
        </div>}
      </div>

      {confirmStart && (
        <ConfirmDialog
          title={`Start ${confirmStart.name || 'Untitled Template'}?`}
          message="This will begin a new workout session."
          summary={buildSummary(confirmStart)}
          confirmText="Start"
          onConfirm={() => {
            startWorkout(confirmStart);
            setConfirmStart(null);
          }}
          onCancel={() => setConfirmStart(null)}
        />
      )}

      {menuTemplate && (
        <Sheet onClose={() => setMenuTemplate(null)}>{close => (<>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <h3 style={{
                fontSize: 14,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                {menuTemplate.name || 'Untitled Template'}
              </h3>
              <button onClick={close} style={{
                color: 'var(--text-muted)',
                fontSize: 28,
                lineHeight: 1,
                padding: 4,
              }}>
                &times;
              </button>
            </div>

            <button
              onClick={() => {
                const t = menuTemplate;
                setMenuTemplate(null);
                setEditingTemplate(t);
              }}
              style={MENU_ITEM_STYLE}
            >
              <span style={{ fontSize: 16 }}>&#x270E;</span> Edit Template
            </button>
            <button
              onClick={() => {
                const t = menuTemplate;
                setMenuTemplate(null);
                shareTemplate(t);
              }}
              style={MENU_ITEM_STYLE}
            >
              <span style={{ fontSize: 16 }}>&#x2197;</span> Share
            </button>
            <button
              onClick={() => {
                const t = menuTemplate;
                setMenuTemplate(null);
                setDeleteConfirm(t);
              }}
              style={{ ...MENU_ITEM_STYLE, color: 'var(--red)', borderBottom: 'none' }}
            >
              <span style={{ fontSize: 16 }}>&#x2715;</span> Delete
            </button>
        </>)}</Sheet>
      )}

      {showTemplatesMenu && (
        <Sheet onClose={() => setShowTemplatesMenu(false)}>{close => (<>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <h3 style={{
                fontSize: 14,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                Templates
              </h3>
              <button onClick={close} aria-label="Close" style={{
                color: 'var(--text-muted)',
                fontSize: 28,
                lineHeight: 1,
                width: 44,
                height: 44,
              }}>
                &times;
              </button>
            </div>
            <button
              onClick={() => {
                setShowTemplatesMenu(false);
                shareAllTemplates(templates);
              }}
              style={{ ...MENU_ITEM_STYLE, borderBottom: 'none' }}
            >
              <span style={{ fontSize: 16 }}>&#x2197;</span> Share All Templates
            </button>
        </>)}</Sheet>
      )}

      {menuWorkout && (
        <Sheet onClose={() => setMenuWorkout(null)}>{close => (<>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <h3 style={{
                fontSize: 14,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                {menuWorkout.templateName || 'Workout'}
              </h3>
              <button onClick={close} style={{
                color: 'var(--text-muted)',
                fontSize: 28,
                lineHeight: 1,
                padding: 4,
              }}>
                &times;
              </button>
            </div>

            <button
              onClick={() => {
                const w = menuWorkout;
                setMenuWorkout(null);
                setEditingWorkout(w);
              }}
              style={MENU_ITEM_STYLE}
            >
              <span style={{ fontSize: 16 }}>&#x270E;</span> Edit Workout
            </button>
            <button
              onClick={() => {
                const w = menuWorkout;
                setMenuWorkout(null);
                setViewingWorkout(w);
              }}
              style={{ ...MENU_ITEM_STYLE, borderBottom: 'none' }}
            >
              <span style={{ fontSize: 16 }}>&#x2192;</span> View Details
            </button>
        </>)}</Sheet>
      )}

      {deleteConfirm && (
        <ConfirmDialog
          title="Delete Template"
          message={`Delete "${deleteConfirm.name || 'Untitled'}"? This cannot be undone.`}
          confirmText="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {showNewMenu && (
        <Sheet onClose={() => setShowNewMenu(false)}>{close => (<>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <h3 style={{
                fontSize: 14,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                New Workout
              </h3>
              <button onClick={close} style={{
                color: 'var(--text-muted)',
                fontSize: 28,
                lineHeight: 1,
                padding: 4,
              }}>
                &times;
              </button>
            </div>

            <button
              onClick={() => {
                setShowNewMenu(false);
                setEditingTemplate({ id: generateId(), name: '', exercises: [], supersets: [] });
              }}
              style={MENU_ITEM_STYLE}
            >
              <span style={{ fontSize: 16 }}>&#x2B;</span> New Template
            </button>
            <button
              onClick={() => {
                setShowNewMenu(false);
                startQuickWorkout();
              }}
              style={{ ...MENU_ITEM_STYLE, borderBottom: 'none' }}
            >
              <span style={{ fontSize: 16 }}>&#x26A1;</span> Quick Workout
            </button>
        </>)}</Sheet>
      )}
    </div>
  );
}

const MENU_ITEM_STYLE = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  width: '100%',
  textAlign: 'left',
  padding: '14px 4px',
  fontSize: 14,
  color: 'var(--text)',
  borderBottom: '1px solid var(--border)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  fontWeight: 600,
};
