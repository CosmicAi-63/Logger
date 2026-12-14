import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const CLOSE_MS = 150; // matches --dropdown-close-dur in index.css
const GAP = 8;        // space between trigger and menu
const EDGE = 8;       // minimum space from the screen edge

// The one side menu for the app. Always anchored to its trigger: it lives in
// page coordinates, so it scrolls with the trigger instead of floating.
//
// Placement rules:
//  - Horizontal: opens on `side` ('left' or 'right') of the trigger. If that
//    side lacks room, it flips to the other side; if neither fits, it is
//    clamped inside the screen.
//  - Vertical: top edge aligned with the trigger's top. If it would run past
//    the bottom of the screen, its bottom aligns with the trigger's bottom
//    (it opens upward) instead.
//  - It grows from the corner nearest the trigger.
//
// `children` receives `close(fn?)`: plays the close animation, then calls fn.
export default function AnchoredMenu({ anchor, side = 'left', onClose, children }) {
  const [phase, setPhase] = useState('pre'); // pre → open → closing
  const [after, setAfter] = useState(null);

  const close = (fn) => {
    setAfter(() => fn || null);
    setPhase('closing');
  };

  const place = useCallback((menu) => {
    if (!menu) return;
    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const leftFits = r.left - GAP - w >= EDGE;
    const rightFits = r.right + GAP + w <= vw - EDGE;
    let opensLeft = side === 'left' ? (leftFits || !rightFits) : (!rightFits && leftFits);
    let x = opensLeft ? r.left - GAP - w : r.right + GAP;
    x = Math.max(EDGE, Math.min(x, vw - w - EDGE));

    const opensUp = r.top + h > vh - EDGE && r.bottom - h >= EDGE;
    const y = opensUp ? r.bottom - h : r.top;

    menu.style.left = `${x + window.scrollX}px`;
    menu.style.top = `${y + window.scrollY}px`;
    menu.style.transformOrigin = `${opensUp ? 'bottom' : 'top'} ${opensLeft ? 'right' : 'left'}`;
  }, [anchor, side]);

  useEffect(() => {
    if (phase === 'pre') {
      const id = requestAnimationFrame(() => setPhase('open'));
      return () => cancelAnimationFrame(id);
    }
    if (phase === 'closing') {
      const t = setTimeout(() => { onClose(); after?.(); }, CLOSE_MS);
      return () => clearTimeout(t);
    }
    const dismiss = () => setPhase('closing');
    window.addEventListener('resize', dismiss);
    return () => window.removeEventListener('resize', dismiss);
  }, [phase, onClose, after]);

  return createPortal(
    <>
      <div className="anchored-menu-backdrop" onClick={() => close()} />
      <div
        ref={place}
        role="menu"
        className={`anchored-menu${phase === 'open' ? ' is-open' : ''}${phase === 'closing' ? ' is-closing' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        {children(close)}
      </div>
    </>,
    document.body
  );
}
