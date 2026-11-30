import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

const ROW_H = 56;
const EDGE = 64;
const MAX_SPEED = 12;
const CLOSE_MS = 260;
const SETTLE_MS = 260; // matches --reorder-drop

// Compact, name-only list for reordering exercises. Always opens at the top of the screen.
// `initial` = { index } when opened by holding an exercise name: that row is marked so you
// can see which one you held. `initial` = null when opened from the menu.
export default function MoveExercisesOverlay({ names: liveNames, originRects, initial, onDrop, onClose, getCardTops }) {
  // Frozen at open: rows keep their labels while they animate after the drop commits.
  const [names] = useState(liveNames);
  const [drag, setDrag] = useState(null);
  const [slot, setSlot] = useState(null);
  const [picked, setPicked] = useState(initial ? initial.index : null);
  const [closing, setClosing] = useState(false);
  const overlayRef = useRef(null);
  const listRef = useRef(null);
  const rowsRef = useRef(null);
  const rowEls = useRef([]);
  const dragRef = useRef(drag);
  const slotRef = useRef(slot);
  const scrollFrame = useRef(null);

  useEffect(() => { dragRef.current = drag; slotRef.current = slot; });

  const slotFor = useCallback((y, grab) => {
    const top = rowsRef.current.getBoundingClientRect().top;
    const raw = Math.round((y - grab - top) / ROW_H);
    return Math.max(0, Math.min(names.length - 1, raw));
  }, [names.length]);

  // The list starts at the top; if the held row is below the fold, scroll it into view.
  // Then fly every row up from its card's position on the workout screen (collapse motion).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (initial) {
      const rowBottom = (initial.index + 1) * ROW_H;
      if (rowBottom > list.clientHeight) list.scrollTop = rowBottom - list.clientHeight / 2;
    }
    // FLIP: start each row at its card's position, force a reflow, then let it
    // transition to its place in the list. No rAF, so it can't stall in a hidden tab.
    const els = rowEls.current;
    const targets = els.map(el => el?.style.transform ?? '');
    els.forEach((el, i) => {
      if (!el) return;
      const from = originRects[i]?.top;
      const delta = from == null ? 40 : from - el.getBoundingClientRect().top;
      el.style.transition = 'none';
      el.style.transform = `${targets[i]} translateY(${delta}px)`;
      el.style.opacity = '0';
    });
    void rowsRef.current.offsetHeight;
    els.forEach((el, i) => {
      if (!el) return;
      el.style.transition = '';
      el.style.transform = targets[i];
      el.style.opacity = '';
    });
    return () => {
      els.forEach((el, i) => {
        if (!el) return;
        el.style.transition = 'none';
        el.style.transform = targets[i];
        el.style.opacity = '';
        void el.offsetHeight;
        el.style.transition = '';
      });
    };
    // Runs once on open; the props describe the moment the overlay opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Expand motion: once the workout behind has re-rendered in the new order,
  // slide each row to its card's position while the list fades out.
  const close = useCallback((moved) => {
    setClosing(true);
    // Wait for the workout behind to re-render in its new order.
    setTimeout(() => {
      const tops = getCardTops(moved ? moved.to : null);
      const rowsTop = rowsRef.current?.getBoundingClientRect().top ?? 0;
      rowEls.current.forEach((el, i) => {
        if (!el) return;
        let p = i;
        if (moved) {
          if (i === moved.from) p = moved.to;
          else if (moved.from < moved.to && i > moved.from && i <= moved.to) p = i - 1;
          else if (moved.from > moved.to && i >= moved.to && i < moved.from) p = i + 1;
        }
        if (tops[p] == null) return;
        el.style.transform = `translateY(${tops[p] - rowsTop}px)`;
        el.style.opacity = '0';
      });
    }, 0);
    setTimeout(onClose, CLOSE_MS);
  }, [onClose, getCardTops]);

  const drop = useCallback(() => {
    const d = dragRef.current;
    if (!d || d.dropped) return;
    const to = slotRef.current ?? d.from;
    // Land the lifted row in its slot (untilt, unscale), then commit the order.
    const rest = rowsRef.current.getBoundingClientRect().top + to * ROW_H;
    dragRef.current = { ...d, dropped: true, rest };
    setDrag(dragRef.current);
    const moved = to !== d.from ? { from: d.from, to } : null;
    setTimeout(() => {
      if (moved) onDrop(moved.from, moved.to);
      close(moved);
    }, SETTLE_MS);
  }, [onDrop, close]);

  // While a row is lifted: follow the pointer, auto-scroll near the edges.
  const dragging = drag !== null && !drag.dropped;
  useEffect(() => {
    if (!dragging) return;
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      setDrag({ ...d, y: e.clientY });
      setSlot(slotFor(e.clientY, d.grab));
    };
    const tick = () => {
      const d = dragRef.current;
      const list = listRef.current;
      if (d && list) {
        const r = list.getBoundingClientRect();
        let speed = 0;
        if (d.y < r.top + EDGE) speed = -MAX_SPEED * (1 - Math.max(0, d.y - r.top) / EDGE);
        else if (d.y > r.bottom - EDGE) speed = MAX_SPEED * (1 - Math.max(0, r.bottom - d.y) / EDGE);
        if (speed) {
          list.scrollTop += speed;
          setSlot(slotFor(d.y, d.grab));
        }
      }
      scrollFrame.current = requestAnimationFrame(tick);
    };
    scrollFrame.current = requestAnimationFrame(tick);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => {
      cancelAnimationFrame(scrollFrame.current);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', drop);
    };
  }, [dragging, drop, slotFor]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  // iOS: stop Safari from treating a drag here as a page scroll, which cancels the
  // pointer and ends the drag. Needs a non-passive listener, so not a React prop.
  useEffect(() => {
    const el = overlayRef.current;
    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  const pickUp = (i, e) => {
    if (drag || closing) return;
    e.preventDefault();
    const rowTop = rowEls.current[i].getBoundingClientRect().top;
    setDrag({ from: i, y: e.clientY, grab: e.clientY - rowTop });
    setSlot(i);
    setPicked(null);
    if (navigator.vibrate) navigator.vibrate(15);
  };

  // Row positions: the others shift exactly one slot to open a gap at the drop
  // slot; the (hidden) lifted row's own place is that slot.
  const positionOf = (i) => {
    if (!drag) return i;
    if (i === drag.from) return slot;
    const k = i < drag.from ? i : i - 1;
    return k < slot ? k : k + 1;
  };

  return createPortal(
    <div ref={overlayRef} className={`move-overlay${closing ? ' closing' : ''}`}>
      <div className="safe-area-top move-header">
        <span className="label" style={{ margin: 0 }}>Drag to reorder</span>
        <button onClick={() => close(null)} className="move-cancel">Cancel</button>
      </div>
      <div ref={listRef} className="move-list">
        <div ref={rowsRef} style={{ position: 'relative', height: names.length * ROW_H }}>
          {names.map((name, i) => (
            <div
              key={i}
              ref={el => { rowEls.current[i] = el; }}
              className={`move-row${picked === i ? ' is-picked' : ''}`}
              onPointerDown={(e) => pickUp(i, e)}
              style={{
                transform: `translateY(${positionOf(i) * ROW_H}px)`,
                visibility: drag?.from === i && !closing ? 'hidden' : undefined,
              }}
            >
              <span className="move-name">{name}</span>
              <span className="move-handle">☰</span>
            </div>
          ))}
        </div>
        <div style={{ height: 'calc(var(--safe-bottom) + 24px)' }} />
      </div>
      {drag && !closing && (
        <div
          className={`move-row move-lifted${drag.dropped ? ' is-settling' : ''}`}
          style={{ transform: `translateY(${drag.dropped ? drag.rest : drag.y - drag.grab}px)` }}
        >
          <div className="move-lifted-inner">
            <span className="move-name">{names[drag.from]}</span>
            <span className="move-handle">☰</span>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
