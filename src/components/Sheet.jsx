import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import useModalClose from './useModalClose.js';

// Bottom sheet shell with the shared modal open/close motion.
// `children` is a function that receives `close` (animated dismiss).
export default function Sheet({ onClose, children }) {
  const [closing, closeWith] = useModalClose();
  const close = useMemo(() => closeWith(onClose), [closeWith, onClose]);
  return createPortal(
    <div className={`modal-overlay${closing ? ' is-closing' : ''}`} onClick={close}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {children(close)}
      </div>
    </div>,
    document.body
  );
}
