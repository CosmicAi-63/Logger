import { supabase } from '../data/supabase.js';

export default function SignInBanner({ onDismiss }) {
  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname,
      },
    });
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      paddingLeft: 16,
      borderBottom: '1px solid var(--border)',
      minHeight: 44,
    }}>
      <span style={{
        flex: 1,
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        color: 'var(--text-muted)',
      }}>
        Back up your data
      </span>

      <button
        onClick={signInWithGoogle}
        style={{
          flexShrink: 0,
          height: 44,
          padding: '0 8px',
          background: 'transparent',
          color: 'var(--accent)',
          border: 'none',
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        Sign In
      </button>

      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        style={{
          flexShrink: 0,
          width: 44,
          height: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 'none',
          color: 'var(--text-muted)',
          fontSize: 18,
          cursor: 'pointer',
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  );
}
