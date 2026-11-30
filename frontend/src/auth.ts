import { AppConfig, loadConfig } from './config';

/**
 * Minimal Amazon Cognito user-pool client over the public JSON API (no SDK).
 * https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_InitiateAuth.html
 */
interface Tokens { idToken: string; refreshToken: string; expiresAt: number }

const STORAGE_KEY = 'fmd.session';
/** Refresh one minute before expiry. */
const REFRESH_MARGIN_MS = 60_000;

async function cognito<T>(target: string, body: object): Promise<T> {
  const cfg = await loadConfig();
  const r = await fetch(`https://cognito-idp.${cfg.region}.amazonaws.com/`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': `AWSCognitoIdentityProviderService.${target}` },
    body: JSON.stringify({ ClientId: cfg.userPoolClientId, ...body }),
  });
  const json = (await r.json()) as T & { message?: string; __type?: string };
  if (!r.ok) throw new Error(json.message ?? `Sign-in service error (${json.__type ?? r.status})`);
  return json;
}

/** Local mode (docker compose up) has no Cognito: the server treats every request as one built-in buyer. */
let localMode = false;
/** Reads /config.json once at start-up. A missing or broken config leaves the normal sign-in page, which reports it. */
export async function initAuth(load: () => Promise<AppConfig> = loadConfig): Promise<void> {
  localMode = false;
  try { localMode = (await load()).localMode === true; } catch { /* the sign-in page shows the configuration error */ }
}
export function isLocalMode(): boolean { return localMode; }
function save(t: Tokens): void { localStorage.setItem(STORAGE_KEY, JSON.stringify(t)); }
function load(): Tokens | null {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Tokens | null; } catch { return null; }
}

export async function signUp(email: string, password: string): Promise<void> {
  await cognito('SignUp', { Username: email, Password: password, UserAttributes: [{ Name: 'email', Value: email }] });
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  await cognito('ConfirmSignUp', { Username: email, ConfirmationCode: code });
}

export async function signIn(email: string, password: string): Promise<void> {
  const r = await cognito<{ AuthenticationResult?: { IdToken: string; RefreshToken: string; ExpiresIn: number }; ChallengeName?: string }>(
    'InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: email, PASSWORD: password } });
  if (!r.AuthenticationResult) throw new Error(`Additional sign-in step required (${r.ChallengeName ?? 'unknown'}), which this app does not support yet.`);
  save({ idToken: r.AuthenticationResult.IdToken, refreshToken: r.AuthenticationResult.RefreshToken, expiresAt: Date.now() + r.AuthenticationResult.ExpiresIn * 1000 });
}

export function signOut(): void { localStorage.removeItem(STORAGE_KEY); }

export function isSignedIn(): boolean { return localMode || load() !== null; }

/** Current ID token, refreshed when close to expiry. Throws when the session cannot be renewed. */
export async function idToken(): Promise<string> {
  if (localMode) return 'local-mode';
  const t = load();
  if (!t) throw new Error('Not signed in');
  if (Date.now() < t.expiresAt - REFRESH_MARGIN_MS) return t.idToken;
  try {
    const r = await cognito<{ AuthenticationResult: { IdToken: string; ExpiresIn: number } }>('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', AuthParameters: { REFRESH_TOKEN: t.refreshToken } });
    save({ ...t, idToken: r.AuthenticationResult.IdToken, expiresAt: Date.now() + r.AuthenticationResult.ExpiresIn * 1000 });
    return r.AuthenticationResult.IdToken;
  } catch (e) {
    signOut();
    throw new Error(`Session expired; please sign in again. (${(e as Error).message})`);
  }
}
