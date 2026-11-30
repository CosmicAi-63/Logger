import { useState, useRef, useCallback } from 'react';

// Plays the modal close animation (.is-closing) before running the handler
// that unmounts it. Timing matches --modal-close-dur in index.css.
export const MODAL_CLOSE_MS = 150;

export default function useModalClose() {
  const [closing, setClosing] = useState(false);
  const done = useRef(false);
  const closeWith = useCallback((fn) => (...args) => {
    if (done.current) return;
    done.current = true;
    setClosing(true);
    setTimeout(() => fn?.(...args), MODAL_CLOSE_MS);
  }, []);
  return [closing, closeWith];
}
