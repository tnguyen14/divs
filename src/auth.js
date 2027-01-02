import createAuthClient from '@tridnguyen/auth/spa';

const loginErrors = ['missing_refresh_token', 'invalid_grant', 'login_required', 'mfa_required'];

/**
 * Whether only another trip through the login page can fix an Auth0 error.
 * @param {unknown} error
 */
export function needsLogin(error) {
  return loginErrors.includes(/** @type {any} */ (error)?.error);
}

/**
 * The audience of the redirect that led to this page load, if any. Asking for
 * the same one again would loop when Auth0 refuses it.
 * @type {string | undefined}
 */
let returnedFrom;

/** The URL path to restore after the redirect that led to this page load. */
export let returnPath = '';

/**
 * `useRefreshTokensFallback` must stay off. The fallback asks for tokens in a
 * hidden iframe, which fails when the browser blocks third-party cookies, and
 * the SDK then clears every cached token, logging the user out.
 *
 * @param {import('@auth0/auth0-spa-js').AuthorizationParams} authorizationParams
 */
export function createAuth(authorizationParams) {
  return createAuthClient({
    clientId: 'IxcfVZqCVF9b5FS2NVVnElOeBnoNG02Z',
    useRefreshTokensFallback: false,
    authorizationParams,
  });
}

/**
 * Redirect to Auth0 for a token. Without a prompt when the user has a session.
 * Remembers the page (URL path), since Auth0 only returns to the app's base URL.
 * @param {import('@auth0/auth0-spa-js').Auth0Client} auth
 * @param {string} audience
 */
export function redirectForToken(auth, audience) {
  return auth.loginWithRedirect({ authorizationParams: { audience }, appState: { audience, path: location.pathname } });
}

/** @param {{audience?: string, path?: string} | undefined} appState */
function readAppState(appState) {
  returnedFrom = appState?.audience;
  returnPath = appState?.path ?? '';
}

/**
 * Finish a redirect back from Auth0.
 * @param {import('@auth0/auth0-spa-js').Auth0Client} auth
 */
export async function handleCallback(auth) {
  try {
    const { appState } = await auth.handleRedirectCallback();
    readAppState(appState);
  } catch (error) {
    readAppState(/** @type {any} */ (error)?.appState);
    throw error;
  }
}

/**
 * Get a token for an API, leaving the page for Auth0 if there is no usable one.
 * Each API needs its own redirect, since an Auth0 login covers one audience.
 * @param {import('@auth0/auth0-spa-js').Auth0Client} auth
 * @param {string} audience
 * @returns {Promise<string>}
 */
export async function getToken(auth, audience) {
  try {
    return await auth.getTokenSilently({ authorizationParams: { audience } });
  } catch (error) {
    if (!needsLogin(error) || returnedFrom === audience) {
      throw error;
    }
    await redirectForToken(auth, audience);
    // The page is unloading; don't let callers carry on without a token.
    return new Promise(() => {});
  }
}
