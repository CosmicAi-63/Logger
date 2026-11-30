import { useState, useMemo, useCallback } from 'react';
import { getExercises, saveCustomExercise, deleteCustomExercise } from '../data/db.js';
import { MUSCLE_GROUPS, muscleGroupsOf } from '../data/exercises.js';
import { generateId } from '../utils/helpers.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ExerciseHistory from '../components/ExerciseHistory.jsx';
import Sheet from '../components/Sheet.jsx';
import MuscleGroupChips from '../components/MuscleGroupChips.jsx';

export default function ExercisesScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [historyExercise, setHistoryExercise] = useState(null);
  const [newName, setNewName] = useState('');
  const [newGroups, setNewGroups] = useState(['Chest']);
  const [refresh, setRefresh] = useState(0);

  const exercises = useMemo(() => getExercises(), [refresh]);

  const filtered = useMemo(() => {
    return exercises.filter(ex => {
      if (filter && !muscleGroupsOf(ex).includes(filter)) return false;
      if (search && !ex.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [exercises, search, filter]);

  // An exercise with several groups is listed under each of them.
  const grouped = useMemo(() => {
    const groups = {};
    for (const ex of filtered) {
      for (const g of muscleGroupsOf(ex)) {
        if (filter && g !== filter) continue;
        if (!groups[g]) groups[g] = [];
        groups[g].push(ex);
      }
    }
    return groups;
  }, [filtered, filter]);

  const handleSave = useCallback(() => {
    if (!newName.trim()) return;
    const groups = { muscleGroup: newGroups[0], muscleGroups: newGroups };
    if (editingExercise) {
      saveCustomExercise({ ...editingExercise, name: newName.trim(), ...groups });
    } else {
      saveCustomExercise({
        id: generateId(),
        name: newName.trim(),
        ...groups,
        isBuiltIn: false,
      });
    }
    setNewName('');
    setNewGroups(['Chest']);
    setShowCreate(false);
    setEditingExercise(null);
    setRefresh(n => n + 1);
  }, [newName, newGroups, editingExercise]);

  const handleDelete = useCallback(() => {
    if (deleteTarget) {
      deleteCustomExercise(deleteTarget.id);
      setDeleteTarget(null);
      setRefresh(n => n + 1);
    }
  }, [deleteTarget]);

  return (
    <div className="screen">
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
      }}>
        <h1 style={{
          fontSize: 40,
          fontWeight: 800,
          letterSpacing: '-0.03em',
          textTransform: 'uppercase',
        }}>
          Exercises
        </h1>
        <button
          onClick={() => { setShowCreate(true); setEditingExercise(null); setNewName(''); setNewGroups(['Chest']); }}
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

      <input
        className="input-field"
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Search exercises..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
        style={{ marginBottom: 12 }}
      />

      <div style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        paddingBottom: 16,
        WebkitOverflowScrolling: 'touch',
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
      }}>
        <button
          onClick={() => setFilter(null)}
          style={{
            flexShrink: 0,
            padding: '6px 14px',
            fontSize: 12,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            background: !filter ? 'var(--accent)' : 'transparent',
            color: !filter ? 'var(--accent-text)' : 'var(--text-muted)',
            border: `1px solid ${!filter ? 'var(--accent)' : 'var(--border)'}`,
          }}
        >
          All
        </button>
        {MUSCLE_GROUPS.map(mg => (
          <button
            key={mg}
            onClick={() => setFilter(mg === filter ? null : mg)}
            style={{
              flexShrink: 0,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              background: filter === mg ? 'var(--accent)' : 'transparent',
              color: filter === mg ? 'var(--accent-text)' : 'var(--text-muted)',
              border: `1px solid ${filter === mg ? 'var(--accent)' : 'var(--border)'}`,
            }}
          >
            {mg}
          </button>
        ))}
      </div>

      <div style={{ borderTop: '1px solid var(--border)' }}>
        {Object.entries(grouped).map(([group, exs]) => (
          <div key={group}>
            <div className="label" style={{
              padding: '14px 0 8px',
            }}>
              {group} ({exs.length})
            </div>
            {exs.map(ex => (
              <div key={ex.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 0',
                borderBottom: '1px solid var(--border)',
              }}>
                <div
                  onClick={() => setHistoryExercise(ex)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flex: 1,
                    cursor: 'pointer',
                    minHeight: 44,
                  }}
                >
                  <span style={{ fontSize: 15 }}>{ex.name}</span>
                </div>
                {!ex.isBuiltIn && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => {
                        setEditingExercise(ex);
                        setNewName(ex.name);
                        setNewGroups(muscleGroupsOf(ex));
                        setShowCreate(true);
                      }}
                      style={{
                        color: 'var(--text-muted)',
                        fontSize: 12,
                        padding: '4px 8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        fontWeight: 600,
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(ex)}
                      style={{
                        color: 'var(--red)',
                        fontSize: 12,
                        padding: '4px 8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        fontWeight: 600,
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {showCreate && (
        <Sheet onClose={() => setShowCreate(false)}>{close => (<>
            <h3 style={{
              fontSize: 16,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 16,
            }}>
              {editingExercise ? 'Edit Exercise' : 'New Exercise'}
            </h3>
            <input
              className="input-field"
              type="text"
              placeholder="Exercise name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              autoFocus
              style={{ marginBottom: 16 }}
            />
            <div className="label" style={{ marginBottom: 8 }}>Muscle Groups · pick any</div>
            <div style={{ marginBottom: 24 }}>
              <MuscleGroupChips value={newGroups} onChange={setNewGroups} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className="btn"
                onClick={close}
                style={{ flex: 1, background: 'transparent', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave}>
                {editingExercise ? 'Save' : 'Create'}
              </button>
            </div>
        </>)}</Sheet>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Exercise"
          message={`Delete "${deleteTarget.name}"? This cannot be undone.`}
          confirmText="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {historyExercise && (
        <ExerciseHistory
          exercise={historyExercise}
          onClose={() => setHistoryExercise(null)}
        />
      )}
    </div>
  );
}
