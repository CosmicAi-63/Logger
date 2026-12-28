import test from 'node:test';
import assert from 'node:assert/strict';
import { completeAllSets, matchPreviousSets, sameSetLayout, setLabels, templateLayoutFromWorkout } from '../src/utils/sets.js';

const set = (setType, weight, extra = {}) => ({ setType, weight, reps: 10, completed: true, ...extra });
const weights = (sets, history) => matchPreviousSets(sets, history).map(s => s?.weight ?? null);

test('previous numbers follow the set type, not the row', () => {
  const last = [set('warm-up', 45), set('normal', 135), set('drop', 95), set('normal', 140)];
  const now = [set('normal'), set('normal'), set('drop'), set('drop')];
  assert.deepEqual(weights(now, [last]), [135, 140, 95, null]);
});

test('failure and normal sets share previous numbers', () => {
  assert.deepEqual(weights([set('normal'), set('failure')], [[set('normal', 100), set('normal', 110)]]), [100, 110]);
});

test('a set skipped last time uses the last time it was done', () => {
  const history = [[set('normal', 100), set('normal', 999, { completed: false })], [set('normal', 90), set('normal', 95), set('drop', 60)]];
  assert.deepEqual(weights([set('normal'), set('normal'), set('drop')], history), [100, 95, 60]);
});

test('a set recorded as 0 × 0 gives no hint', () => {
  const empty = set('normal', 0, { reps: 0 });
  assert.deepEqual(weights([set('normal'), set('normal')], [[empty, empty], [set('normal', 90)]]), [90, null]);
});

test('complete all fills hints, keeps typed numbers, and leaves out sets with none', () => {
  const open = (weight, reps) => ({ setType: 'normal', weight, reps, completed: false });
  const checkedEmpty = { setType: 'normal', weight: '', reps: '', completed: true };
  const done = completeAllSets(
    [open('', ''), open('50', ''), open('', '12'), open('', ''), checkedEmpty],
    [{ weight: 100, reps: 8 }, { weight: 40, reps: 6 }, null, null, null],
  );
  assert.deepEqual(done.map(s => [s.weight, s.reps, s.completed]), [[100, 8, true], ['50', 6, true], ['', '12', true], ['', '', true]]);
});

test('same layout ignores numbers but not set types or count', () => {
  const w = (...sets) => ({ exercises: [{ exerciseId: 'a', sets }] });
  assert.equal(sameSetLayout(w(set('normal', 1)), w(set('normal', 2))), true);
  assert.equal(sameSetLayout(w(set('normal', 1)), w(set('drop', 1))), false);
  assert.equal(sameSetLayout(w(set('normal', 1)), w(set('normal', 1), set('normal', 1))), false);
});

test('layout keeps sets, types, order and settings, and drops removed exercises', () => {
  const template = {
    exercises: [
      { exerciseId: 'a', defaultSets: 2, restTimerSeconds: null, weightUnit: null, barType: null },
      { exerciseId: 'removed', defaultSets: 3 },
      { exerciseId: 'b', defaultSets: 1, restTimerSeconds: 60, weightUnit: 'kg', barType: null },
    ],
  };
  const workout = {
    supersets: [{ exerciseIds: ['a', 'removed'] }, { exerciseIds: ['b', 'a', 'removed'] }],
    exercises: [
      { exerciseId: 'b', restTimerSeconds: 90, weightUnit: 'lbs', barType: 'ez_curl_33', sets: [set('normal', 50), set('drop', 30, { completed: false })] },
      { exerciseId: 'a', restTimerSeconds: null, weightUnit: 'lbs', barType: null, sets: [set('warm-up', 45)] },
      { exerciseId: 'new', weightUnit: 'kg', sets: [set('failure', 20)] },
    ],
  };
  assert.deepEqual(templateLayoutFromWorkout(workout, template, 'lbs'), {
    exercises: [
      { exerciseId: 'b', defaultSets: 2, sets: [{ setType: 'normal' }, { setType: 'drop' }], restTimerSeconds: 90, weightUnit: 'lbs', barType: 'ez_curl_33' },
      { exerciseId: 'a', defaultSets: 1, sets: [{ setType: 'warm-up' }], restTimerSeconds: null, weightUnit: null, barType: null },
      { exerciseId: 'new', defaultSets: 1, sets: [{ setType: 'failure' }], restTimerSeconds: null, weightUnit: 'kg', barType: null },
    ],
    supersets: [{ exerciseIds: ['b', 'a'] }],
  });
});

test('labels match the active workout: drop sets do not use a number', () => {
  assert.deepEqual(setLabels(['warm-up', 'normal', 'drop', 'normal', 'failure'].map(t => set(t))), ['W', '2', 'D', '3', 'F']);
});
