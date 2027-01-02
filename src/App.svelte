<script>
  import { onMount } from 'svelte';
  import { Copy, Check, LogOut } from '@lucide/svelte';
  import { clearCache, createCache } from '@tridnguyen/client-cache';
  import { patchJson } from 'simple-fetch';
  import { createAuth, getToken, handleCallback, needsLogin, redirectForToken, returnPath } from './auth';
  import Monthly from './Monthly.svelte';
  import Summary from './Summary.svelte';
  import Projections from './Projections.svelte';
  import Transactions from './Transactions.svelte';
  import { openPage, page, pages, syncPage } from './page';
  import Loading from './Loading.svelte';
  import { schwab } from './schwab';
  import { accountValuePatch, listMeta, listsAudience, listsMetaUrl, mergeMeta } from './lists';
  import { dollarsToCents } from './summary';

  const sheetsAudience = 'https://sheets.cloud.tridnguyen.com';

  const basePath = import.meta.env.BASE_URL || '/';
  const returnTo = `${window.location.origin}${basePath}`;
  const schwabUrl = import.meta.env.DEV
    ? 'http://localhost:3000/schwab'
    : 'https://sheets.cloud.tridnguyen.com/schwab';

  /** @type {any} */
  let auth;
  let isLoading = true;
  let isAuthenticated = false;
  /** @type {{name?: string, email?: string, picture?: string} | null} */
  let user = null;
  let token = '';
  let listsToken = '';
  let authStatus = '';
  let errorMessage = '';
  let schwabLoading = false;
  let schwabError = '';
  let metaLoading = false;
  let metaError = '';
  let tokenCopyMessage = '';
  let menuOpen = false;
  let avatarFailed = false;
  /** @type {HTMLElement} */
  let menuEl;

  $: initials = (user?.name || user?.email || '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  /** @param {MouseEvent} event */
  function handleWindowClick(event) {
    if (menuOpen && menuEl && !menuEl.contains(/** @type {Node} */ (event.target))) {
      menuOpen = false;
    }
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key === 'Escape') {
      menuOpen = false;
    }
  }

  function isAuthCallback() {
    return (
      location.search.includes('state=') &&
      (location.search.includes('code=') || location.search.includes('error='))
    );
  }

  // Saved data shows at once and is loaded again in the background when it's old.
  // Each API has its own cache, so that one failing doesn't hold back the other.
  const cachePrefix = 'invest:cache:';
  const schwabCache = createCache({
    prefix: cachePrefix,
    sources: { schwab: () => loadJson(schwabUrl, token) },
    onChange: (values) => schwab.set(values.schwab),
    onError: (error) => (schwabError = `These transactions may be out of date: ${errorText(error)}`),
  });
  const metaCache = createCache({
    prefix: cachePrefix,
    sources: { meta: () => loadJson(listsMetaUrl, listsToken) },
    onChange: (values) => listMeta.set(values.meta),
    onError: (error) => (metaError = `Portfolio values may be out of date: ${errorText(error)}`),
  });

  /** @param {unknown} error */
  const errorText = (error) => /** @type {{message?: string} | null} */ (error)?.message || 'unknown error';

  /**
   * @param {string} url
   * @param {string} accessToken
   */
  async function loadJson(url, accessToken) {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }
    return response.json();
  }

  function clearAuthState() {
    clearCache(cachePrefix);
    isAuthenticated = false;
    user = null;
    token = '';
    listsToken = '';
    schwab.set(null);
    schwabLoading = false;
    schwabError = '';
    listMeta.set(null);
    metaLoading = false;
    metaError = '';
    tokenCopyMessage = '';
    menuOpen = false;
    avatarFailed = false;
  }

  async function refreshAuthState() {
    if (!auth) {
      throw new Error('auth client is not initialized');
    }

    const authenticated = await auth.isAuthenticated();
    isAuthenticated = authenticated;
    if (!authenticated) {
      authStatus = '';
      clearAuthState();
      return;
    }

    token = await getToken(auth, sheetsAudience);

    try {
      listsToken = await getToken(auth, listsAudience);
    } catch (error) {
      setMetaError(error);
    }

    user = await auth.getUser();
    authStatus = '';
  }

  async function initializeAuth() {
    try {
      auth = await createAuth({
        redirect_uri: returnTo,
        audience: sheetsAudience,
        scope: 'openid profile email',
      });

      if (isAuthCallback()) {
        authStatus = 'Verifying authentication';
        try {
          await handleCallback(auth);
        } catch (error) {
          // An earlier login may still be valid, so carry on and check it.
          errorMessage = `Authentication error: ${/** @type {Error} */ (error).message}`;
        }
        window.history.replaceState({}, document.title, returnPath || basePath);
        syncPage();
      }

      await refreshAuthState();
    } catch (error) {
      const authError = /** @type {{error?: string, message?: string}} */ (error || {});
      if (authError?.error === 'unauthorized' || needsLogin(error)) {
        clearAuthState();
      } else {
        errorMessage = `Authentication error: ${authError?.message || JSON.stringify(authError)}`;
      }
    } finally {
      isLoading = false;
    }
  }

  function login() {
    if (!auth) {
      return;
    }
    authStatus = 'Redirecting to login';
    redirectForToken(auth, sheetsAudience);
  }

  function logout() {
    if (!auth) {
      return;
    }

    authStatus = 'Logging out...';
    clearAuthState();
    auth.logout({
      logoutParams: {
        returnTo,
      },
    });
  }

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(token);
      tokenCopyMessage = 'Copied!';
      setTimeout(() => (tokenCopyMessage = ''), 2000);
    } catch (error) {
      tokenCopyMessage = 'Unable to copy token.';
      console.error('Failed to copy token:', error);
    }
  }

  async function loadSchwabData() {
    if (!token) {
      schwabError = 'No JWT token available. Please log in again.';
      schwab.set(null);
      return;
    }

    schwabLoading = true;
    schwabError = '';

    try {
      await schwabCache.load();
    } catch (error) {
      const requestError = /** @type {{message?: string}} */ (error || {});
      schwabError = requestError.message || 'Unable to call /schwab endpoint.';
      schwab.set(null);
    } finally {
      schwabLoading = false;
    }
  }

  /** @param {unknown} error */
  function setMetaError(error) {
    metaError = `Unable to load portfolio values: ${errorText(error)}`;
  }

  /** Load Portfolio and Cost Basis from the lists API, which needs its own token. */
  async function loadListMeta() {
    if (!listsToken) {
      return;
    }

    metaLoading = true;
    metaError = '';

    try {
      await metaCache.load();
    } catch (error) {
      setMetaError(error);
      listMeta.set(null);
    } finally {
      metaLoading = false;
    }
  }

  /**
   * Save some meta fields. The API merges deeply, so all other fields, including
   * other months of accountValues, stay as they are.
   * @param {Record<string, any>} patch
   */
  async function saveListMeta(patch) {
    try {
      // The page may have been open for a while, so don't rely on the token from page load.
      // Not getToken(), which could leave the page and lose what was typed.
      listsToken = await auth.getTokenSilently({ authorizationParams: { audience: listsAudience } });
    } catch (error) {
      throw new Error(
        needsLogin(error) ? 'Your login expired. Refresh the page and try again.' : 'Not saved. Please try again.',
      );
    }

    try {
      await patchJson(listsMetaUrl, patch, { headers: { Authorization: `Bearer ${listsToken}` } });
    } catch (error) {
      const status = /** @type {{response?: Response}} */ (error).response?.status;
      throw new Error(
        status ? `Not saved (error ${status}). Please try again.` : 'Not saved. Check your connection and try again.',
      );
    }

    const meta = mergeMeta($listMeta, patch);
    listMeta.set(meta);
    metaCache.update({ meta });
  }

  /**
   * @param {'portfolioValue' | 'costBasis'} field
   * @param {number | null} dollars
   */
  const saveSummaryValue = (field, dollars) => saveListMeta({ [field]: dollarsToCents(dollars) });

  /**
   * @param {string} month - a month label, e.g. 'Nov 2026'
   * @param {number | null} dollars - null clears the month
   */
  const saveAccountValue = (month, dollars) =>
    saveListMeta(accountValuePatch($listMeta, month, dollarsToCents(dollars)));

  onMount(async () => {
    await initializeAuth();

    if (isAuthenticated) {
      await Promise.all([loadSchwabData(), loadListMeta()]);
    }
  });
</script>

<svelte:window on:click={handleWindowClick} on:keydown={handleKeydown} />

<main class="main">
  <header class="app-header">
    {#if !isLoading && isAuthenticated}
      <nav class="page-nav" aria-label="Pages">
        {#each Object.entries(pages) as [name, path]}
          <a href={path} aria-current={$page === name ? 'page' : undefined} on:click={openPage}>{name}</a>
        {/each}
      </nav>
    {/if}

    <h1>invest</h1>

    {#if !isLoading && isAuthenticated}
      <div class="user-menu" bind:this={menuEl}>
        <button
          class="avatar-button"
          type="button"
          on:click={() => (menuOpen = !menuOpen)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="User menu"
          title={user?.name || user?.email || 'User'}
        >
          {#if user?.picture && !avatarFailed}
            <img
              src={user.picture}
              alt=""
              referrerpolicy="no-referrer"
              on:error={() => (avatarFailed = true)}
            />
          {:else}
            <span>{initials}</span>
          {/if}
        </button>

        {#if menuOpen}
          <div class="user-dropdown" role="menu">
            <div class="px-4 py-3 border-b border-slate-200">
              <p class="font-semibold text-slate-900 truncate">{user?.name || 'Unknown user'}</p>
              <p class="text-sm text-slate-500 truncate">{user?.email || 'N/A'}</p>
            </div>
            {#if token}
              <button class="menu-item" type="button" role="menuitem" on:click={copyToken}>
                {#if tokenCopyMessage === 'Copied!'}
                  <Check size={16} aria-hidden="true" />
                {:else}
                  <Copy size={16} aria-hidden="true" />
                {/if}
                {tokenCopyMessage || 'Copy token'}
              </button>
            {/if}
            <button class="menu-item" type="button" role="menuitem" on:click={logout}>
              <LogOut size={16} aria-hidden="true" />
              Log out
            </button>
          </div>
        {/if}
      </div>
    {/if}
  </header>

  {#if isLoading}
    <div class="loading-block">
      <Loading message="Checking authentication..." />
    </div>
  {:else}
    {#if errorMessage}
      <p class="error">{errorMessage}</p>
    {/if}

    {#if authStatus}
      <p class="status">{authStatus}</p>
    {/if}

    {#if isAuthenticated}
      {#if schwabError}
        <p class="error">{schwabError}</p>
      {/if}

      {#if $page === 'schwab'}
        <Transactions loading={schwabLoading} />
      {:else}
        {#if metaError}
          <p class="error">{metaError}</p>
        {/if}

        <Summary loading={schwabLoading || metaLoading} onSave={saveSummaryValue} />
        <Projections loading={schwabLoading || metaLoading} />
        <Monthly loading={schwabLoading} onSaveAccountValue={saveAccountValue} />
      {/if}
    {:else}
      <button type="button" on:click={login}>Log In</button>
    {/if}
  {/if}
</main>
