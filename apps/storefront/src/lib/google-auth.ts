import {
  GOOGLE_CLIENT_ID,
  MEDUSA_BACKEND_URL,
  MEDUSA_PUBLISHABLE_KEY,
  medusa,
} from './medusa';

export const AUTH_TOKEN_KEY = 'medusa_auth_token';
export const LAST_SIGN_IN_METHOD_KEY = 'gg_last_sign_in_method';
export const LAST_SIGN_IN_EMAIL_KEY = 'gg_last_sign_in_email';
export const PENDING_SIGN_IN_METHOD_KEY = 'gg_pending_sign_in_method';
export const AUTH_RETURN_TO_KEY = 'gg_auth_return_to';

let gsiLoadPromise: Promise<any> | null = null;

/**
 * Persists a Medusa customer JWT from Google sign-in and notifies global listeners.
 */
export function persistGoogleSignIn(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(PENDING_SIGN_IN_METHOD_KEY, 'google');
  localStorage.setItem(LAST_SIGN_IN_METHOD_KEY, 'google');
  window.dispatchEvent(new CustomEvent('gg-auth-changed'));
}

/**
 * Idempotently loads Google Identity Services and resolves `window.google.accounts.id`.
 */
export function loadGsiScript(): Promise<any> {
  const existing = (window as any).google?.accounts?.id;
  if (existing) return Promise.resolve(existing);
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve((window as any).google?.accounts?.id || null);
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export interface GoogleOneTapOptions {
  autoSelect?: boolean;
  onSuccess?: (token: string) => void | Promise<void>;
  onError?: (err: Error) => void;
}

/**
 * Prompts Google One Tap if `PUBLIC_GOOGLE_CLIENT_ID` is configured and exchanges the ID token for a Medusa JWT.
 */
export async function initGoogleOneTap(options: GoogleOneTapOptions = {}) {
  if (!GOOGLE_CLIENT_ID) return;

  try {
    const gsi = await loadGsiScript();
    if (!gsi) return;

    gsi.initialize({
      client_id: GOOGLE_CLIENT_ID,
      auto_select: options.autoSelect ?? true,
      callback: async (response: { credential: string }) => {
        try {
          const res = await fetch(`${MEDUSA_BACKEND_URL}/store/auth/google/one-tap`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(MEDUSA_PUBLISHABLE_KEY
                ? { 'x-publishable-api-key': MEDUSA_PUBLISHABLE_KEY }
                : {}),
            },
            body: JSON.stringify({ credential: response.credential }),
          });
          const data = await res.json();
          if (!res.ok || !data.token) {
            throw new Error(data.message || 'Google sign-in failed.');
          }
          persistGoogleSignIn(data.token);
          await options.onSuccess?.(data.token);
        } catch (err: any) {
          options.onError?.(
            err instanceof Error ? err : new Error(err?.message || 'Google automatic sign-in failed.')
          );
        }
      },
    });

    gsi.prompt();
  } catch (err: any) {
    options.onError?.(
      err instanceof Error ? err : new Error(err?.message || 'Could not initialize Google One Tap.')
    );
  }
}

export interface GoogleOAuthOptions {
  loginHint?: string;
  returnTo?: string;
  onToken?: (token: string) => void | Promise<void>;
  onError?: (err: Error) => void;
}

/**
 * Starts the Google OAuth2 redirect flow via Medusa and optionally stores a safe post-login return path.
 */
export async function startGoogleOAuth(options: GoogleOAuthOptions = {}) {
  try {
    localStorage.setItem(PENDING_SIGN_IN_METHOD_KEY, 'google');
    if (options.returnTo && options.returnTo.startsWith('/') && !options.returnTo.startsWith('//')) {
      localStorage.setItem(AUTH_RETURN_TO_KEY, options.returnTo);
    } else {
      localStorage.removeItem(AUTH_RETURN_TO_KEY);
    }

    const extra = options.loginHint ? { login_hint: options.loginHint } : {};
    const result = await medusa.auth.login('customer', 'google', extra);
    if (typeof result === 'string') {
      persistGoogleSignIn(result);
      await options.onToken?.(result);
    } else if (result && 'location' in result && result.location) {
      window.location.href = result.location;
    }
  } catch (err: any) {
    localStorage.removeItem(PENDING_SIGN_IN_METHOD_KEY);
    localStorage.removeItem(AUTH_RETURN_TO_KEY);
    options.onError?.(
      err instanceof Error ? err : new Error(err?.message || 'Could not start Google sign-in.')
    );
  }
}
