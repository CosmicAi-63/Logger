// Normal and failure sets are both working sets, so they share hints: turning your
// last set into a failure set keeps its numbers. Warm-ups and drops only match their own.
const hintGroup = (set) => {
  const type = set.setType || 'normal';
  return type === 'failure' ? 'normal' : type;
};

const hasNumbers = (set) => Number(set.weight) > 0 || Number(set.reps) > 0;

// Previous numbers for each set: the 2nd drop set gets the last 2nd drop set, and so on.
// history is this exercise's past set lists, newest first. If the newest is missing a set
// (you skipped it that day) or has it as 0 × 0, the hint comes from the last time you did it.
export function matchPreviousSets(sets, history) {
  const seen = {};
  return sets.map(set => {
    const group = hintGroup(set);
    const nth = seen[group] = (seen[group] ?? -1) + 1;
    for (const past of history) {
      const match = past.filter(s => s.completed !== false && hintGroup(s) === group)[nth];
      if (match && hasNumbers(match)) return match;
    }
    return null;
  });
}

// "Complete All": check every open set, using its hint where nothing was typed. Open sets
// with no numbers at all are left out rather than recorded as 0 × 0.
export function completeAllSets(sets, prevSets) {
  return sets
    .map((s, i) => s.completed ? s : {
      ...s,
      weight: s.weight !== '' ? s.weight : (prevSets[i]?.weight ?? ''),
      reps: s.reps !== '' ? s.reps : (prevSets[i]?.reps ?? ''),
    })
    .filter(s => s.completed || hasNumbers(s))
    .map(s => ({ ...s, completed: true }));
}

// Whether two versions of a workout have the same exercises and set types, in order.
export function sameSetLayout(a, b) {
  const key = w => JSON.stringify(w.exercises.map(ex => [ex.exerciseId, ex.sets.map(s => s.setType || 'normal')]));
  return key(a) === key(b);
}

// The template fields that make the next workout open exactly like this one.
// Pass the workout before unchecked sets are dropped, so skipped sets stay in the template.
export function templateLayoutFromWorkout(workout, template, defaultWeightUnit) {
  const ids = workout.exercises.map(ex => ex.exerciseId);
  return {
    exercises: workout.exercises.map(ex => {
      const existing = template.exercises.find(te => te.exerciseId === ex.exerciseId);
      // null means "follow the default unit"; keep it unless the unit was really changed.
      const followsDefault = !existing?.weightUnit && ex.weightUnit === defaultWeightUnit;
      return {
        ...existing,
        exerciseId: ex.exerciseId,
        defaultSets: ex.sets.length,
        sets: ex.sets.map(s => ({ setType: s.setType || 'normal' })),
        restTimerSeconds: ex.restTimerSeconds ?? null,
        weightUnit: followsDefault ? null : (ex.weightUnit ?? null),
        barType: ex.barType ?? null,
      };
    }),
    supersets: (workout.supersets || [])
      .map(ss => ({ ...ss, exerciseIds: ss.exerciseIds.filter(id => ids.includes(id)) }))
      .filter(ss => ss.exerciseIds.length > 1),
  };
}

// Set labels as shown during a workout: W / F / D, and drop sets don't use up a number.
export function setLabels(sets) {
  const letters = { 'warm-up': 'W', failure: 'F', drop: 'D' };
  let num = 0;
  return sets.map(s => {
    if (s.setType !== 'drop') num++;
    return letters[s.setType] || String(num);
  });
}
