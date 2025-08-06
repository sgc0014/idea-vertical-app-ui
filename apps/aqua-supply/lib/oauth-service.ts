import { ToolManifest } from '@/hooks/data-fetching/useAgentMeta';

interface OAuthResult {
  code: string;
  state: string;
  pkceVerifier: string;
}

// Generates a random hex string with given length
function randomString(length = 48): string {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map(b => ('0' + b.toString(16)).slice(-2))
    .join('');
}

// Encrypted verifier from randomString which server does the same 'SHA-256' encryption at the later stage
// and verifies whether the cilent that sent request is same
async function sha256(data: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return new Uint8Array(buf);
}

//Convert the sha256 Uint8Array to url safe string to be sent in the request
function base64UrlEncode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-') // plus signs aren’t URL-safe
    .replace(/\//g, '_') // slashes would be mistaken for path delimiters
    .replace(/=+$/, ''); // remove “=” padding at the end
}

async function makePkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const verifier = randomString(64);
  const hash = await sha256(verifier);
  const challenge = base64UrlEncode(hash);
  return { verifier, challenge };
}

export function loginPopUp({
  fields,
  toolManifest,
}: {
  toolManifest: ToolManifest | undefined;
  fields: string[];
}): Promise<OAuthResult> {
  // first field is client and second tenent (as order from BE)
  const [clientId, tenantId] = fields;
  const cfg = toolManifest?.tool_manifest;
  const state = `${cfg?.tool_id}|${randomString(16)}`;

  return new Promise(async (resolve, reject) => {
    {
      /* 
      Verifier is the actual secret that server uses to verify if the request was made from same client.
      We send the verifier later in the token generation stage where the server hashes the verifier and compares 
      it to the code_challage we sent which was also hashed with sha-256 algorithm
      */
    }
    const { verifier, challenge } = await makePkcePair();
    // store verifier so callback can pick it up by state
    sessionStorage.setItem(`pkce_verifier:${state}`, verifier);
    const scopeParam = cfg?.auth_config?.scopes.join(' ');
    const url = new URL(
      (cfg?.auth_config?.authorization_generation_url ?? '').replace('{TENANT_ID}', tenantId ?? '')
    );
    url.searchParams.set('client_id', clientId);
    // Needs response_code as code for authorization code flow
    url.searchParams.set('response_type', 'code');
    // URI where authenticaiton responses are sent and received by our app
    url.searchParams.set('redirect_uri', cfg?.auth_config?.redirect_uri ?? '');
    // list of scopes
    url.searchParams.set('scope', scopeParam ?? '');
    // for the response to be in query params
    url.searchParams.set('response_mode', 'query');
    url.searchParams.set('state', state);
    // actual code challege to compare for the server
    url.searchParams.set('code_challenge', challenge);
    // which hashing algorithm to use
    url.searchParams.set('code_challenge_method', 'S256');
    // ask user to select account even if they are logged in
    url.searchParams.set('prompt', 'select_account');

    const popup = window.open(url.toString(), 'oauthPopup', 'width=500,height=600');
    if (!popup) {
      return reject(new Error('Popup blocked'));
    }

    // Pooling to see if user has cancelled the popup window
    const popupChecker = setInterval(() => {
      if (popup.closed) {
        sessionStorage.removeItem(`pkce_verifier:${state}`);
        clearInterval(popupChecker);
        window.removeEventListener('message', handler);
        reject(new Error('Login cancelled'));
      }
    }, 300);

    // Close the popup if user takes too long so promises don't hang
    // i.e 5 minutes
    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error('Login timed out'));
    }, 5 * 60 * 1000);

    // 3) Common cleanup function
    function cleanup() {
      clearInterval(popupChecker);
      clearTimeout(timeoutId);
      window.removeEventListener('message', handler);
      if (!popup?.closed) popup?.close();
    }

    function handler(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as { type: string; code?: string; state?: string; error?: string };
      if (msg.state !== state) return;

      cleanup();
      // clearInterval(popupChecker);
      // window.removeEventListener('message', handler);
      // popup?.close();

      if (msg.type === 'oauth' && msg.code) {
        const pkceVerifier = sessionStorage.getItem(`pkce_verifier:${state}`);
        if (!pkceVerifier) {
          return reject(new Error('PKCE verifier missing'));
        }
        resolve({ code: msg.code, state, pkceVerifier });
      } else {
        reject(new Error(msg.error || 'OAuth error'));
      }
      sessionStorage.removeItem(`pkce_verifier:${state}`);
    }

    window.addEventListener('message', handler);
  });
}
