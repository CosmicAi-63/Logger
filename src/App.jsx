import { useState, useCallback, createContext, useEffect, useLayoutEffect, useRef } from 'react';
import { generateId } from './utils/helpers.js';
import { sameSetLayout, templateLayoutFromWorkout } from './utils/sets.js';
import { decodeShareUrl, decodeTemplateUrl, decodeAllTemplatesUrl } from './utils/share.js';
import {
  getSettings,
  getTemplates,
  saveTemplate,
  deleteTemplate,
  saveWorkout,
  getWorkouts,
  getActiveWorkout,
  saveActiveWorkout,
  clearActiveWorkout,
  getPreviousNotesForExercise,
} from './data/db.js';
import { supabase } from './data/supabase.js';
import { setSyncUser, uploadToCloud, downloadFromCloud } from './data/sync.js';
import { addWorkoutToHistory, backfillIfNeeded, setHistoryUser } from './data/historyDb.js';
import BottomNav from './components/BottomNav.jsx';
import PullToRefresh from './components/PullToRefresh.jsx';
import SignInBanner from './components/SignInBanner.jsx';
import UpdatePrompt from './components/UpdatePrompt.jsx';
import WhatsNew from './components/WhatsNew.jsx';
import HomeScreen from './screens/HomeScreen.jsx';
import ExercisesScreen from './screens/ExercisesScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import ActiveWorkout from './screens/ActiveWorkout.jsx';
import WorkoutSummary from './screens/WorkoutSummary.jsx';
import TemplateEditor from './screens/TemplateEditor.jsx';
import WorkoutDetail from './screens/WorkoutDetail.jsx';
import WorkoutEditor from './screens/WorkoutEditor.jsx';

export const AppContext = createContext(null);

export default function App() {
  const [screen, setScreen] = useState('home');
  const [activeWorkout, setActiveWorkout] = useState(() => getActiveWorkout());
  const [completedWorkout, setCompletedWorkout] = useState(null);
  const [completedLayout, setCompletedLayout] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [viewingWorkout, setViewingWorkout] = useState(null);
  const [editingWorkout, setEditingWorkout] = useState(null);
  const [, forceUpdate] = useState(0);
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try { return localStorage.getItem('wl_signInBannerDismissed') === '1'; } catch { return false; }
  });
  const [workoutMinimized, setWorkoutMinimizedState] = useState(false);
  const workoutScrollY = useRef(0);

  // Minimizing shows the tabs from the top; resuming returns to where you were in the workout.
  const setWorkoutMinimized = useCallback((minimized) => {
    if (minimized) workoutScrollY.current = window.scrollY;
    setWorkoutMinimizedState(minimized);
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, workoutMinimized ? 0 : workoutScrollY.current);
  }, [workoutMinimized]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      setSyncUser(u?.id ?? null);
      setHistoryUser(u?.id ?? null);
      backfillIfNeeded(getWorkouts);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setSyncUser(u?.id ?? null);
      setHistoryUser(u?.id ?? null);
      backfillIfNeeded(getWorkouts);

      if (u && event === 'SIGNED_IN') {
        setSyncing(true);
        const hadCloudData = await downloadFromCloud();
        if (!hadCloudData) await uploadToCloud(u.id);
        setSyncing(false);
        forceUpdate(n => n + 1);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const sharedWorkout = decodeShareUrl(hash);
    if (sharedWorkout) {
      window.history.replaceState(null, '', window.location.pathname);
      const existing = getWorkouts();
      const alreadyImported = existing.some(
        w => w.templateName === sharedWorkout.templateName
          && w.completedAt === sharedWorkout.completedAt
          && w.shared
      );
      if (!alreadyImported) {
        saveWorkout(sharedWorkout);
      }
      setViewingWorkout(sharedWorkout);
      return;
    }

    const sharedTemplate = decodeTemplateUrl(hash);
    if (sharedTemplate) {
      window.history.replaceState(null, '', window.location.pathname);
      const existing = getTemplates();
      const alreadyImported = existing.some(
        t => t.name === sharedTemplate.name && t.shared
      );
      if (!alreadyImported) {
        saveTemplate(sharedTemplate);
      }
      setEditingTemplate(alreadyImported
        ? existing.find(t => t.name === sharedTemplate.name && t.shared)
        : sharedTemplate
      );
      forceUpdate(n => n + 1);
      return;
    }

    const sharedTemplates = decodeAllTemplatesUrl(hash);
    if (sharedTemplates && sharedTemplates.length > 0) {
      window.history.replaceState(null, '', window.location.pathname);
      const existing = getTemplates();
      for (const tmpl of sharedTemplates) {
        const alreadyExists = existing.some(
          t => t.name === tmpl.name && t.shared
        );
        if (!alreadyExists) {
          saveTemplate(tmpl);
        }
      }
      setScreen('home');
      forceUpdate(n => n + 1);
    }
  }, []);

  const startQuickWorkout = useCallback(() => {
    const workout = {
      id: generateId(),
      templateId: null,
      templateName: 'Quick Workout',
      startedAt: new Date().toISOString(),
      supersets: [],
      exercises: [],
      originalOrder: [],
    };
    setActiveWorkout(workout);
    saveActiveWorkout(workout);
    workoutScrollY.current = 0;
    setWorkoutMinimizedState(false);
  }, []);

  const startWorkout = useCallback((template) => {
    const settings = getSettings();
    const workout = {
      id: generateId(),
      templateId: template.id,
      templateName: template.name,
      startedAt: new Date().toISOString(),
      supersets: template.supersets || [],
      exercises: template.exercises.map(te => {
        const prevNotes = getPreviousNotesForExercise(te.exerciseId);
        return {
          exerciseId: te.exerciseId,
          exerciseName: '',
          weightUnit: te.weightUnit || settings.defaultWeightUnit,
          restTimerSeconds: te.restTimerSeconds,
          barType: te.barType,
          notes: prevNotes
            .filter(n => n.type === 'sticky' || n.showOnNextWorkout)
            .map(n => n.type === 'regular'
              ? { ...n, showOnNextWorkout: false, delivered: true }
              : { ...n, delivered: true }
            ),
          sets: (te.sets || Array.from({ length: te.defaultSets || 3 }, () => ({ setType: 'normal' }))).map((s, i) => ({
            setNumber: i + 1,
            setType: s.setType || 'normal',
            weight: '',
            reps: '',
            rpe: null,
            completed: false,
            weightUnit: te.weightUnit || settings.defaultWeightUnit,
          })),
        };
      }),
      originalOrder: template.exercises.map(e => e.exerciseId),
    };
    setActiveWorkout(workout);
    saveActiveWorkout(workout);
    workoutScrollY.current = 0;
    setWorkoutMinimizedState(false);
  }, []);

  const finishWorkout = useCallback((workoutOverride) => {
    const w = workoutOverride || activeWorkout;
    if (!w) return;
    const now = new Date().toISOString();
    const currentOrder = w.exercises.map(e => e.exerciseId);
    const orderChanged = JSON.stringify(currentOrder) !== JSON.stringify(w.originalOrder);

    const completed = {
      ...w,
      completedAt: now,
      orderChanged,
      exercises: w.exercises.map(ex => ({
        ...ex,
        sets: ex.sets.map(s => ({
          ...s,
          weightUnit: ex.weightUnit || s.weightUnit,
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
        })),
      })),
    };

    delete completed.originalOrder;
    saveWorkout(completed);
    addWorkoutToHistory(completed);

    const templates = getTemplates();
    const template = templates.find(t => t.id === w.templateId);
    if (template) {
      template.lastCompletedAt = now;
      saveTemplate(template);
    }
    // From activeWorkout, not w: "Skip Incomplete" has already dropped unchecked sets from w.
    setCompletedLayout(template
      ? templateLayoutFromWorkout(activeWorkout, template, getSettings().defaultWeightUnit)
      : null);

    clearActiveWorkout();
    setCompletedWorkout(completed);
    setActiveWorkout(null);
    workoutScrollY.current = 0;
    setWorkoutMinimizedState(false);
  }, [activeWorkout]);

  const cancelWorkout = useCallback(() => {
    clearActiveWorkout();
    setActiveWorkout(null);
    workoutScrollY.current = 0;
    setWorkoutMinimizedState(false);
  }, []);

  const ctx = {
    screen,
    setScreen,
    activeWorkout,
    setActiveWorkout,
    startWorkout,
    startQuickWorkout,
    finishWorkout,
    cancelWorkout,
    workoutMinimized,
    setWorkoutMinimized,
    editingTemplate,
    setEditingTemplate,
    viewingWorkout,
    setViewingWorkout,
    editingWorkout,
    setEditingWorkout,
    forceUpdate: () => forceUpdate(n => n + 1),
    user,
    syncing,
  };

  // 1. Completed workout summary (no nav) — Edit Workout opens the editor (4) over it
  if (completedWorkout && !editingWorkout) {
    return (
      <AppContext.Provider value={ctx}>
        <PullToRefresh>
          <WorkoutSummary
            workout={completedWorkout}
            templateLayout={completedLayout}
            onDone={() => { setCompletedWorkout(null); setCompletedLayout(null); setScreen('home'); }}
          />
        </PullToRefresh>
      </AppContext.Provider>
    );
  }

  // 2. Active workout (no nav) — unless minimized
  if (activeWorkout && !workoutMinimized) {
    return (
      <AppContext.Provider value={ctx}>
          <ActiveWorkout />
      </AppContext.Provider>
    );
  }

  // 3. Template editor (no nav)
  if (editingTemplate) {
    return (
      <AppContext.Provider value={ctx}>
          <TemplateEditor
            template={editingTemplate}
            onSave={(t) => {
              saveTemplate(t);
              setEditingTemplate(null);
              forceUpdate(n => n + 1);
            }}
            onDelete={(id) => {
              deleteTemplate(id);
              setEditingTemplate(null);
              forceUpdate(n => n + 1);
            }}
            onCancel={() => setEditingTemplate(null)}
          />
      </AppContext.Provider>
    );
  }

  // 4. Workout editor (no nav)
  if (editingWorkout) {
    return (
      <AppContext.Provider value={ctx}>
        <PullToRefresh>
          <WorkoutEditor
            workout={editingWorkout}
            onSave={(updated) => {
              if (viewingWorkout?.id === updated.id) setViewingWorkout(updated);
              if (completedWorkout?.id === updated.id) {
                // The editor asked about the template itself; don't offer to save the old sets.
                if (!sameSetLayout(completedWorkout, updated)) setCompletedLayout(null);
                setCompletedWorkout(updated);
              }
              setEditingWorkout(null);
              forceUpdate(n => n + 1);
            }}
            onCancel={() => setEditingWorkout(null)}
          />
        </PullToRefresh>
      </AppContext.Provider>
    );
  }

  // 5. Workout detail (no nav)
  if (viewingWorkout) {
    return (
      <AppContext.Provider value={ctx}>
        <PullToRefresh>
          <WorkoutDetail
            workout={viewingWorkout}
            onBack={() => setViewingWorkout(null)}
          />
        </PullToRefresh>
      </AppContext.Provider>
    );
  }

  // 6. Normal screens + BottomNav
  return (
    <AppContext.Provider value={ctx}>
      <PullToRefresh>
        {!user && !bannerDismissed && (
          <SignInBanner onDismiss={() => {
            setBannerDismissed(true);
            try { localStorage.setItem('wl_signInBannerDismissed', '1'); } catch { /* private mode */ }
          }} />
        )}
        {screen === 'home' && <HomeScreen />}
        {screen === 'exercises' && <ExercisesScreen />}
        {screen === 'settings' && <SettingsScreen />}
        <BottomNav />
        <UpdatePrompt />
        <WhatsNew />
      </PullToRefresh>
    </AppContext.Provider>
  );
}
