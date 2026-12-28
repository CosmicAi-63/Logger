# Wireframes & App Flow

Reference for all screen layouts and navigation paths.
Each wireframe maps to a source file with `@` markers for quick lookup.

---

## App Flow

```
┌─────────────────────────────────────────────────────┐
│                    APP LAUNCH                        │
│                       │                              │
│              ┌────────┴────────┐                     │
│              │  Active workout  │                    │
│              │  in localStorage?│                    │
│              └───┬─────────┬───┘                     │
│                 YES        NO                        │
│                  │          │                         │
│         @ActiveWorkout   @HomeScreen                 │
│                  │          │                         │
│                  │    ┌─────┴──────────┐              │
│                  │    │  Bottom Nav    │              │
│                  │    │  ┌──┬──┬──┐   │              │
│                  │    │  │H │Ex│Se│   │              │
│                  │    │  └──┴──┴──┘   │              │
│                  │    └───┬──┬──┬─────┘              │
│                  │        │  │  │                     │
│                  │  @HomeScreen │ @SettingsScreen     │
│                  │        │  @ExercisesScreen         │
│                  │        │                           │
│                  │   Tap template card                │
│                  │        │                           │
│                  ├────────┘                           │
│                  │                                    │
│          @ActiveWorkout                              │
│                  │                                    │
│          ┌──────┴──────┐                             │
│       Finish        Cancel                           │
│          │             │                              │
│   ┌──────┴──────┐  @HomeScreen                       │
│   │ Incomplete   │                                   │
│   │ sets exist?  │                                   │
│   └──┬───────┬──┘                                    │
│     NO      YES                                      │
│      │       │                                        │
│      │  @IncompleteWorkoutDialog                     │
│      │    ┌──────┴──────────────┐                    │
│      │  Complete   Skip     Go Back                  │
│      │  All &     Incomplete    │                    │
│      │  Finish       │      @ActiveWorkout           │
│      │    │          │                                │
│      │    │ (fill    │ (drop                          │
│      │    │  prev)   │  unchecked)                    │
│      ├────┴──────────┘                                │
│      │                                                │
│  @WorkoutSummary                                     │
│          │                                            │
│       Done                                           │
│          │                                            │
│     @HomeScreen                                      │
│     (history updated)                                │
└─────────────────────────────────────────────────────┘
```

---

## Screen Wireframes

### @HomeScreen — `src/screens/HomeScreen.jsx`

```
┌─────────────────────────────────┐
│ BACK UP YOUR DATA   SIGN IN   × │  ← one-line @SignInBanner (signed out only)
│                                 │
│  Logger                         │  ← serif-italic coral title
│  3 SESSIONS LOGGED              │  ← small label, hidden at 0
│                                 │
│  TEMPLATES              ⋮  [+]  │  ← ⋮ → sheet: Share All Templates
│  ┌─────────────┐ ┌────────────┐ │     + → side menu (see below)
│  │ PULL A    ⋮ │ │ LEGS     ⋮ │ │  ← tap card → "Start?" preview → @ActiveWorkout
│  │ NEVER       │ │ 6 DAYS AGO │ │     ⋮ → Edit Template / Share / Delete
│  │ 3 EXERCISES │ │ 2 EXERCISES│ │  ← sorted oldest-completed first
│  └─────────────┘ └────────────┘ │
│                                 │
│  HISTORY                      ▴ │  ← open by default, tap to collapse
│  Push A                       ⋮ │  ← tap row → @WorkoutDetail
│  Thu, Nov 26 · 3 exercises      │
│  ─────────────────────────────  │
│  Legs                         ⋮ │
│  Mon, Nov 23 · 2 exercises      │
│                                 │
│ PULL A                   RESUME │  ← minimized workout bar (when one is active)
│ IN PROGRESS                     │
│  ┌──────┬──────────┬────────┐   │
│  │ Home │ Exercises│Settings│   │  ← @BottomNav
│  └──────┴──────────┴────────┘   │
└─────────────────────────────────┘
```

**Empty state:** When no templates exist, show centered icon + "Create your first template".

**Sign-in banner:** Slim one-line bar. Dismissing it with × hides it for good (`wl_signInBannerDismissed` in localStorage); sign-in stays available in Settings.

**+ menu:** Tapping + opens a small context-style menu (`AnchoredMenu`) to the LEFT of the button, top-aligned with it:

```
        ┌────────────────────┐ ┌───┐
        │ +  NEW TEMPLATE    │ │ + │
        │ ⚡ QUICK WORKOUT    │ └───┘
        └────────────────────┘
```

Compact: 40px rows, 12px uppercase bold labels, zero radius, 1px border, coral icons. Rows darken while pressed (canonical pressed state). It grows from its top-right corner (scale 0.97 → 1, fade, 250ms) and shrinks/fades out (to 0.99, 150ms); ease `cubic-bezier(0.22, 1, 0.36, 1)`. It stays anchored to the + while the page scrolls. Tapping outside or resizing closes it.

**Side-menu rule (all screens):** every side/context menu is an `AnchoredMenu` anchored to its trigger. It opens on its preferred side, flips sides if there's no room, and opens upward if it would run off the bottom. Used by: Home + (left), set-type popover in @ActiveWorkout and @TemplateEditor (right).

**Tabs:** Switching tabs always opens the new tab scrolled to the top. Minimizing a workout opens the tabs at the top; Resume returns to the workout's previous scroll position.

---

### @TemplateEditor — `src/screens/TemplateEditor.jsx`

```
┌─────────────────────────────────┐
│  ←    [Template Name]     Save  │  ← sticky header: back arrow,
│  ───────────────────────────────│     centered name input, purple
│                                 │     Save button
│  ┌─────────────────────────┐    │
│  │ Flat Barbell Bench Press  ⋮ │  ← card, purple name, ⋮ menu
│  │                              │
│  │  SET                         │  ← column header, centered
│  │  [1]  Normal                 │  ← tappable set#, type label
│  │  [2]  Normal                 │     swipe-left to delete set
│  │  [3]  Normal                 │     (min 1 set enforced)
│  │       + Add Set              │
│  └─────────────────────────┘    │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Incline Dumbbell Press    ⋮ │
│  │                              │
│  │  SET                         │
│  │  [1]  Normal                 │
│  │  [2]  Normal                 │
│  │  [3]  Normal                 │
│  │       + Add Set              │
│  └─────────────────────────┘    │
│                                 │
│  [      + Add Exercise      ]   │  ← opens @ExercisePicker
│                                 │
│  [      Delete Template     ]   │  ← red, only on existing
└─────────────────────────────────┘
```

**Set type popover:** Tap the set number to open a popover anchored
to it (scrolls with the page) with Normal (white), Warm-up (yellow),
Failure (red), Drop Set (green). Same popover UI as @ActiveWorkout.

**⋮ exercise menu:** Centered modal (same as @ExerciseMenu) with Move Up, Move Down,
Replace Exercise, Remove Exercise (red). Move options are
conditional on position in the list.

**Swipe-to-delete:** Set rows support swipe-left gesture to reveal
red delete action. Minimum 1 set per exercise is enforced. Each touch
locks to one direction after ~10px: a mostly-vertical move is a scroll
and never reveals delete, even if the finger drifts sideways.

**Flow:** On new template (+), the @ExercisePicker auto-opens after
300ms. Back arrow (not "Cancel" text).

---

### @ActiveWorkout — `src/screens/ActiveWorkout.jsx`

```
┌─────────────────────────────────┐
│  Push Day              [Finish] │  ← sticky header, no timer
│  ───────────────────────────────│
│                                 │
│  ┌─────────────────────────┐    │
│  │ Flat Barbell Bench Press  ⋮ │  ← exercise name (purple), menu
│  │                              │
│  │  SET  PREV   LBS   REPS     │  ← column headers, centered
│  │   1    —    [   ] [   ]     │  ← no checkbox (no data yet)
│  │   2    —    [   ] [   ]     │
│  │   3    —    [   ] [   ]     │
│  │         + Add Set            │
│  └─────────────────────────┘    │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Incline Dumbbell Press   ⋮ │
│  │                              │
│  │  SET  PREV   LBS   REPS     │
│  │   1    —    [135] [ 10] [✓] │  ← checkbox appears WITH data
│  │   2    —    [   ] [   ]     │
│  │   3    —    [   ] [   ]     │
│  │         + Add Set            │
│  └─────────────────────────┘    │
│                                 │
│      [+ Add Exercise]           │
│                                 │
│      [Cancel Workout]           │  ← red border
└─────────────────────────────────┘
```

**Previous numbers:** PREV and the faded weight/reps come from the last time you did that exercise in any workout, matched by set type (2nd drop set → last 2nd drop set). Normal and failure sets share numbers. A set you skipped last time uses the last time you did it.

**Center alignment:** Every column (set number, previous, inputs, checkbox) is center-aligned. Inputs have centered placeholder dashes `—`.

**Checkbox rule:** Only renders when `weight !== ''` OR `reps !== ''` OR `set.completed`. Otherwise the space is blank.

**Tap vs hold on an exercise name:** A quick tap opens @ExerciseHistory. Holding for 0.25s opens @MoveExercisesOverlay at the top of the screen with that exercise marked in coral; lift your finger, then drag any row. On touch screens the hold uses touch events (iOS Safari can cancel pointer events mid-hold). Text selection and the iOS long-press callout are disabled so they cannot intercept the gesture.

**Rest timers:** No timer row is shown under a set until it is checked; the @RestTimer then appears under that set. The rest length is set from the exercise menu (Rest Timer).

The sticky active-workout header always reserves the device's top safe area, so its title and actions never overlap the iPhone status indicators.

---

### @MoveExercisesOverlay — `src/components/MoveExercisesOverlay.jsx`

```
┌─────────────────────────────────┐
│  DRAG TO REORDER         CANCEL │
│  ─────────────────────────────  │  ← list always starts at the top
│  BARBELL BENT-OVER ROW        ☰ │
│  ─────────────────────────────  │
│ ▌DUMBBELL ROW                 ☰ │  ← the exercise you held: coral edge +
│  ─────────────────────────────  │     tint, coral handle
│  CABLE LAT PULLDOWN           ☰ │
│  ─────────────────────────────  │
└─────────────────────────────────┘

While dragging:
│ ╱DUMBBELL ROW                 ☰╱│  ← lifted row: surface card with shadow,
│                                 │     scale 1.02, tilted 0.6°; empty gap
│                                 │     is where it will land
```

- **Open:** hold an exercise name (that row is marked) or ⋮ → Move Exercise (nothing marked). Either way, press any row to pick it up. If the held exercise is below the fold, the list scrolls it into view.
- **iOS:** a non-passive `touchmove` listener on the overlay stops Safari turning the drag into a scroll, which would cancel it.
- **Motion** (based on transitions.dev "To-do reorder"): rows fly up from their card positions into the compact list. The held row tracks the finger 1:1, lifted with a slight scale and tilt. Rows it passes shift exactly one slot (220ms). Auto-scroll near the top/bottom edge. Respects `prefers-reduced-motion`.
- **Drop:** on release the row lands in its slot, untilting and settling to full size (260ms). Then the order commits and the list fades back into the workout. The moved card scrolls into view with a brief coral tint. Running rest timers follow their exercise and keep counting.
- **Cancel** (or Escape) closes without moving anything.

---

### Set Type Popover (within @ActiveWorkout)

```
Tap set number "1" →

     ┌──────────────┐
  1  │ Normal       │  ← white text, bold
     │ Warm-up      │  ← yellow text, bold
     │ Failure      │  ← red text, bold
     │ Drop Set     │  ← green text, bold
     └──────────────┘

Popover is portaled to <body> and absolutely
positioned in page coordinates, to the right of the
tapped set number, so it stays anchored to that
number while the page scrolls (flips above it when
there's no room below). Surface background, drop
shadow. Tap outside dismisses.
```

When a type is selected, the set number changes:
- Normal → shows digit (1, 2, 3)
- Warm-up → "W" (yellow)
- Failure → "F" (red)
- Drop Set → "D" (green)

---

### Set Completion + Rest Timer (within @ActiveWorkout)

```
After checking set ✓:

│  SET  PREV   LBS   REPS       │
│   1   —    [135] [ 10]  [✓]  │  ← green bg tint on row
│                                │
│         ┌──────────┐           │
│         │  ╭────╮  │           │  ← circular progress ring
│         │  │1:59│  │           │     purple ring, countdown
│         │  ╰────╯  │           │
│         │  [Skip]  │           │  ← skip/dismiss button
│         └──────────┘           │
│                                │
│   2   —    [   ] [   ]        │
```

Timer auto-starts on normal/warmup/failure check.
Does NOT start on drop sets, on a set followed by a drop set, or mid-superset. No timer row is shown between a set and its drop sets.

---

### @ExerciseMenu — `src/components/ExerciseMenu.jsx`

```
┌─────────────────────────────────┐
│  DUMBBELL ROW                 × │  ← centered modal over a blurred backdrop;
│                                 │     fades in (opacity + 0.985→1 scale, 220ms),
│                                 │     fades out (150ms). No group headers.
│  ↕  MOVE EXERCISE               │  ← opens @MoveExercisesOverlay
│  ↻  REPLACE EXERCISE            │
│  ↔  CREATE SUPERSET             │
│                                 │
│  ✎  ADD NOTE                    │  ← note sheet has a "show on every
│  ⏱  REST TIMER · 2:00           │     future workout" (sticky) toggle
│  ⚖  WEIGHT & BAR · LBS          │  ← one sheet: unit + bar type
│                                 │
│  ✕  REMOVE EXERCISE      (red)  │  ← destructive action last
└─────────────────────────────────┘
```

---

### @ExercisePicker — `src/components/ExercisePicker.jsx`

```
        (safe area top + 24px)
 ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ← centered card, 2px coral top line,
 ┃ ADD EXERCISES               × ┃     blurred backdrop (.eh-overlay/.eh-card)
 ┃ ┌───────────────────────────┐ ┃
 ┃ │ 🔍 Search                 │ ┃
 ┃ └───────────────────────────┘ ┃
 ┃ [ALL] [CHEST] [BACK] [SHLD…]  ┃  ← horizontal scroll chips, active = coral
 ┃───────────────────────────────┃
 ┃ + CREATE CUSTOM EXERCISE      ┃
 ┃ CHEST                         ┃  ← sticky group header
 ┃ Flat Barbell Bench Press  [1] ┃  ← selected: coral square, pick order
 ┃ Flat Dumbbell Bench Press [ ] ┃
 ┃ Incline Barbell Bench…    [2] ┃
 ┃ ...                           ┃  ← list scrolls inside the card
 ┃───────────────────────────────┃
 ┃ [     ADD 2 EXERCISES       ] ┃  ← slides up once ≥1 is selected
 ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
        (safe area bottom + 24px)
```

**Adding (workout and template, `multiple`):** tap a row to select it, tap again to deselect. The coral square shows the order they'll be added. Nothing is added until **Add N exercises**; × or a backdrop tap closes without adding. **Single choice** (Replace, past-workout editor): the first tap picks and closes, no checkboxes; the title reads "Select Exercise". Muscle group chips filter the list. Search is case-insensitive substring match.

**Safe area:** the card is inset by `--safe-top` / `--safe-bottom` (see index.css), so it never sits under the notch, Dynamic Island or home bar. All popups and sheets use the same tokens.

**+ Create Custom Exercise** expands an inline form: name, then **Muscle Groups · pick any** (multi-select chips via `MuscleGroupChips.jsx`; at least one stays on; the first picked is the primary). An exercise with several groups is listed under each of them, and a group filter matches any of them.

---

### @WorkoutSummary — `src/screens/WorkoutSummary.jsx`

```
┌─────────────────────────────────┐
│              💪                  │
│     Push Day Complete!          │
│     Tue, Jun 16, 2026           │
│                                 │
│  ┌────────┬────────┬────────┐   │
│  │  3m    │   3    │   9    │   │
│  │Duration│Exercises│ Sets  │   │
│  └────────┴────────┴────────┘   │
│                                 │
│ ▌TEMPLATE                       │  ← after every template workout. Nothing is
│ ▌Save this workout's  [SAVE     │     saved to the template without this tap
│ ▌exercises, sets and   TEMPLATE]│     → "✓ Legs template saved".
│ ▌set types to Legs?             │     The template then matches the workout:
│                                 │     exercises (added / removed / replaced),
│                                 │     order, set count and types, rest timer,
│                                 │     unit, bar and supersets. Sets dropped by
│                                 │     "Skip Incomplete" stay in the template.
│  PERSONAL RECORDS 🏆            │
│  ┌─────────────────────────┐    │
│  │ Bench Press    135 lbs  │    │
│  └─────────────────────────┘    │
│                                 │
│  EXERCISES                      │
│  ┌─────────────────────────┐    │
│  │ Flat Barbell Bench Press│    │
│  │ 1  135 lbs × 10        │    │  ← W / F / D in their set-type color;
│  │ D  95 lbs × 8          │    │     drop sets don't use up a number
│  └─────────────────────────┘    │
│                                 │
│  [          Done          ]     │  ← purple CTA
└─────────────────────────────────┘
```

---

### @WorkoutDetail — `src/screens/WorkoutDetail.jsx`

```
┌─────────────────────────────────┐
│  ← Back                        │
│                                 │
│  Push Day                       │
│  Mon, Jun 14, 2026              │
│  Duration: 52m                  │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Flat Barbell Bench Press│    │  ← purple name
│  │ SET  WEIGHT  REPS  RPE │    │
│  │  1   135 lbs  10    —  │    │
│  │  2   135 lbs   8    7  │    │
│  │  3   140 lbs   6    8  │    │
│  └─────────────────────────┘    │
│  ┌─────────────────────────┐    │
│  │ Incline Dumbbell Press  │    │
│  │ ...                     │    │
│  └─────────────────────────┘    │
└─────────────────────────────────┘
```

Read-only. Notes (regular + sticky) shown in yellow boxes if present.

---

### @ExercisesScreen — `src/screens/ExercisesScreen.jsx`

```
┌─────────────────────────────────┐
│  Exercises                  [+] │  ← + creates custom exercise
│                                 │
│  ┌─────────────────────────┐    │
│  │ Search exercises...     │    │
│  └─────────────────────────┘    │
│                                 │
│  [All] [Chest] [Back] [Shld...] │  ← filter chips
│                                 │
│  CHEST (15)                     │  ← group header; rows are name only
│  Flat Barbell Bench Press       │
│  ────────────────────────────   │
│  Flat Dumbbell Bench Press      │
│  ────────────────────────────   │
│  ...                            │
│                                 │
│  BACK (13)                      │
│  Barbell Bent-Over Row          │
│  ────────────────────────────   │
│  Custom exercises show          │
│  Edit / Delete buttons          │
└─────────────────────────────────┘
```

**New / Edit Exercise sheet:** name field, **Muscle Groups · pick any** (multi-select), Cancel / Create. Custom exercises store `muscleGroups: [...]`, and `muscleGroup` keeps the first one for older data. An exercise appears under every group it targets.

---

### @SettingsScreen — `src/screens/SettingsScreen.jsx`

```
┌─────────────────────────────────┐
│  Settings                       │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Default Rest Timer      │    │
│  │ Min [2] : Sec [0]      │    │
│  └─────────────────────────┘    │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Default Weight Unit     │    │
│  │ [  LBS  ] [  KG  ]     │    │  ← toggle, selected = purple
│  └─────────────────────────┘    │
│                                 │
│  ┌─────────────────────────┐    │
│  │ Data                    │    │
│  │ [Export Backup]         │    │
│  │ [Import Backup]         │    │
│  └─────────────────────────┘    │
│                                 │
│  MORE                         ▾ │  ← collapsed by default; opens:
│    [Recover Lost Workouts]      │
│    FEEDBACK                     │
│    ┌─────────────────────────┐  │
│    │ Report a bug or         │  │  ← textarea, max 1000 chars
│    │ request a feature…      │  │
│    └─────────────────────────┘  │
│    [   SEND FEEDBACK   ]        │  ← inserts into Supabase
│                                 │
│  By using this app you agree    │
│  to these Terms of Service      │  ← underlined links open
│  and this Privacy Policy.       │     @LegalModal
│     Workout Logger v1.0         │
└─────────────────────────────────┘
```
Feedback submissions write to the `feedback` table (insert-only RLS); read them in the Supabase dashboard.

#### @LegalModal — `src/components/LegalModal.jsx`
Slide-up modal (same shell as @ConfirmDialog) rendering Terms of Service or Privacy Policy from `src/data/legal.js` (`doc` prop: 'terms' | 'privacy'). Scrollable body, "Last updated" date under title. Opened from the Settings footer links and from the sign-in modal, where a required "I agree to the Terms of Service and Privacy Policy" checkbox gates the Google sign-in button (AuthModal).

---

### Shared Components

#### @BottomNav — `src/components/BottomNav.jsx`
```
┌──────────┬──────────┬──────────┐
│  🏠 Home │ 🏋 Exer. │ ⚙ Sett. │  ← 56px + safe area
└──────────┴──────────┴──────────┘
Active tab = coral. Hidden during @ActiveWorkout.
When a workout is minimized, a labelled bar sits above the tabs:
"PULL A / IN PROGRESS ……… RESUME". Tap it or swipe it up to resume.
```

#### @RestTimer — `src/components/RestTimer.jsx`
Shown only while a rest is running: small progress ring with countdown, "Rest", and Skip. Counts down to a fixed end time, so it stays accurate in the background and when the exercise is moved.

#### @UndoToast — `src/components/UndoToast.jsx`
```
┌────────────────────────────────┐
│ Set deleted              Undo  │
│ ████████████░░░░░░░░░░░░░░░░░ │  ← 5s linear depletion
└────────────────────────────────┘
Fixed bottom, above nav. Auto-dismisses after 5s.
```

#### @ConfirmDialog — `src/components/ConfirmDialog.jsx`
```
┌─────────────────────────────────┐
│  Title                          │
│  Message text here              │
│                                 │
│  [  Cancel  ] [  Confirm  ]     │
└─────────────────────────────────┘
Centered modal with dark overlay.
```

**Modal motion (all centered popups):** @ConfirmDialog, @IncompleteWorkoutDialog, @ExerciseHistory, What's New, Update Available and Update Template all open by scaling 0.96→1 with a fade (250ms). They close by dipping back to 0.96 and fading (150ms), both on `cubic-bezier(0.22, 1, 0.36, 1)` (transitions.dev "Modal open/close"). The close animation is handled by `useModalClose.js`. @ExercisePicker uses the centered-card motion. The exercise ⋮ menus (@ExerciseMenu and the template editor menu) are centered modals with a softer fade (opacity + 0.985 scale, 220ms in, 150ms out). Bottom sheets (Home menus, create exercise, sign-in, legal) use the same motion, scaling from their bottom edge. Inline sheets use `Sheet.jsx`. Backdrop taps and ×/Cancel/Done animate the close; a menu action that navigates or opens something else closes immediately.

**No text selection in popups:** text in any popup can't be selected or long-pressed. Only text fields (search, exercise name, notes) stay selectable.

#### @ExerciseHistory — `src/components/ExerciseHistory.jsx`
```
┌─────────────────────────────────┐  ← 2px coral top edge, centered,
│  BACK                        ×  │     blurred dark backdrop
│  BARBELL BENT-OVER ROW          │
├──────────┬──────────┬───────────┤
│  155 lbs │   10     │    4      │  ← serif italic; best weight coral
│  BEST WT │ BEST REPS│ SESSIONS  │
├──────────┴──────────┴───────────┤
│  NOV 23          Pull A · 6d ago│  ← body scrolls; sessions stagger in
│  W   95 lbs  ×  10              │
│  2  155 lbs  ×  8            ✦  │  ← ✦ on sets at the best weight
│  D  135 lbs  ×  10              │
│  ─────────────────────────────  │
│  NOV 16          Pull A · 13d.. │
└─────────────────────────────────┘
Opened by a quick tap on an exercise name (@ActiveWorkout, @ExercisesScreen).
Closes via ×, backdrop tap or Escape.
```

**Typed set numbers (@ActiveWorkout):** as you type on the numpad, only the newly entered digit fades in and rises 4px (200ms). Replacing a value animates the whole new value, and deleting doesn't animate (`RiseNumber.jsx`).

#### @IncompleteWorkoutDialog — `src/components/IncompleteWorkoutDialog.jsx`
```
┌─────────────────────────────────┐
│  UNFINISHED SETS                │
│  You have N incomplete sets.    │
│  What would you like to do?     │
│                                 │
│  [ Complete All & Finish ]      │  ← primary (accent), fills
│                                 │     remaining with prev data; sets with
│                                 │     nothing to fill are left out
│  [    Skip Incomplete    ]      │  ← secondary (bordered), saves
│                                 │     only completed sets
│        Go Back                  │  ← text-only, returns to workout
└─────────────────────────────────┘
Shown when tapping Finish with unchecked sets.
Dark overlay, same centered style and motion as ConfirmDialog.
```
