import { useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getExercises, saveCustomExercise } from '../data/db.js';
import { MUSCLE_GROUPS, muscleGroupsOf } from '../data/exercises.js';
import { generateId } from '../utils/helpers.js';
import useModalClose from './useModalClose.js';
import MuscleGroupChips from './MuscleGroupChips.jsx';

// `multiple`: rows toggle on and off, and the picks are handed to onSelect
// (in the order tapped) only when "Add" is pressed. Without it, the first tap
// selects and the caller closes the picker.
export default function ExercisePicker({ onSelect, onClose: closeNow, excludeIds = [], multiple = false }) {
  const [closing, closeWith] = useModalClose();
  const onClose = useMemo(() => closeWith(closeNow), [closeWith, closeNow]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(null);
  const [selected, setSelected] = useState([]);
  const [exercises, setExercises] = useState(() => getExercises());
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscleGroups, setNewMuscleGroups] = useState([MUSCLE_GROUPS[0]]);

  const toggle = useCallback((ex) => {
    if (!multiple) { onSelect(ex); return; }
    setSelected(prev => prev.some(s => s.id === ex.id)
      ? prev.filter(s => s.id !== ex.id)
      : [...prev, ex]);
  }, [multiple, onSelect]);

  const commit = () => {
    selected.forEach(ex => onSelect(ex));
    onClose();
  };

  const handleCreateExercise = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const exercise = {
      id: `custom-${generateId()}`,
      name: trimmed,
      muscleGroup: newMuscleGroups[0],
      muscleGroups: newMuscleGroups,
      isBuiltIn: false,
    };
    saveCustomExercise(exercise);
    setExercises(getExercises());
    setShowCreate(false);
    setNewName('');
    setNewMuscleGroups([MUSCLE_GROUPS[0]]);
    toggle(exercise);
  };

  // An exercise with several groups is listed under each of them.
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = {};
    for (const ex of exercises) {
      if (excludeIds.includes(ex.id)) continue;
      if (q && !ex.name.toLowerCase().includes(q)) continue;
      for (const g of muscleGroupsOf(ex)) {
        if (filter && g !== filter) continue;
        (groups[g] ||= []).push(ex);
      }
    }
    return groups;
  }, [exercises, search, filter, excludeIds]);

  const order = (id) => selected.findIndex(s => s.id === id) + 1;

  return createPortal(
    <div className={`eh-overlay${closing ? ' is-closing' : ''}`} onClick={onClose}>
      <div className="eh-card picker-card" onClick={e => e.stopPropagation()}>
        <div className="picker-head">
          <h2 className="picker-title">{multiple ? 'Add Exercises' : 'Select Exercise'}</h2>
          <button className="eh-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="picker-search">
          <svg className="picker-search-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.75" />
            <path d="M13 13l4.25 4.25" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
          </svg>
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
          />
        </div>

        <div className="picker-chips">
          {[null, ...MUSCLE_GROUPS].map(mg => (
            <button
              key={mg ?? 'all'}
              className={`picker-chip${filter === mg ? ' on' : ''}`}
              onClick={() => setFilter(mg === filter ? null : mg)}
            >
              {mg ?? 'All'}
            </button>
          ))}
        </div>

        <div className="picker-list">
          {showCreate ? (
            <div className="picker-create-form">
              <input
                className="input-field"
                type="text"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                placeholder="Exercise name"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && newName.trim()) handleCreateExercise(); }}
                autoFocus
                style={{ marginBottom: 12 }}
              />
              <div className="label" style={{ marginBottom: 8 }}>Muscle Groups · pick any</div>
              <div style={{ marginBottom: 16 }}>
                <MuscleGroupChips value={newMuscleGroups} onChange={setNewMuscleGroups} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="picker-btn" onClick={() => { setShowCreate(false); setNewName(''); }}>
                  Cancel
                </button>
                <button
                  className="picker-btn primary"
                  onClick={handleCreateExercise}
                  disabled={!newName.trim()}
                >
                  Create
                </button>
              </div>
            </div>
          ) : (
            <button className="picker-create" onClick={() => setShowCreate(true)}>
              <span className="picker-create-plus">+</span>
              Create custom exercise
            </button>
          )}

          {Object.keys(grouped).length === 0 && (
            <div className="eh-empty">
              <div className="eh-empty-title">Nothing found</div>
              Try another name, or create it above.
            </div>
          )}
          {Object.entries(grouped).map(([group, exs]) => (
            <div key={group}>
              <div className="picker-group">{group}</div>
              {exs.map(ex => {
                const n = order(ex.id);
                return (
                  <button
                    key={ex.id}
                    className={`picker-row${n ? ' is-on' : ''}`}
                    onClick={() => toggle(ex)}
                    aria-pressed={multiple ? n > 0 : undefined}
                  >
                    <span className="picker-row-name">{ex.name}</span>
                    {multiple && <span className="picker-check" key={n ? 'on' : 'off'}>{n || ''}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {multiple && selected.length > 0 && (
          <div className="picker-foot">
            <button className="picker-add" onClick={commit}>
              Add {selected.length} {selected.length === 1 ? 'exercise' : 'exercises'}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
