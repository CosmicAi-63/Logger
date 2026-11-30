import { useState } from 'react';

// Shows a set's weight/reps. When a digit is typed onto the end, only that new
// digit fades in and rises a few px; a replaced value rises as a whole.
// Deleting digits doesn't animate.
export default function RiseNumber({ value, placeholder }) {
  const text = String(value);
  const [prev, setPrev] = useState(text);
  const [anim, setAnim] = useState(null); // { text, from } — chars from `from` on animate

  if (text !== prev) {
    setPrev(text);
    const deleted = text.length < prev.length && prev.startsWith(text);
    setAnim(deleted ? null : { text, from: text.startsWith(prev) ? prev.length : 0 });
  }

  if (text === '') return placeholder;
  if (!anim || anim.text !== text) return text;
  return (
    <>
      {text.slice(0, anim.from)}
      <span key={text} className="num-rise">{text.slice(anim.from)}</span>
    </>
  );
}
