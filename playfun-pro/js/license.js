

const VERIFY_URL = 'https://ebgoolsymyzkftvavpyj.supabase.co/functions/v1/verify-play';
const PUBKEY = { kty: 'EC', crv: 'P-256', x: 'TRVuOcoZYEagtQgi5GRgUOSIkAjiW_aUS4O9U6cfK0I', y: 'IknjHnofBQw-5FhVBgeI2hx9WFT4OIs90G4aPYBNbuc' };
const LS_AUTH = 'npl_auth_v1', LS_DEV = 'npl_device_id';
const RECHECK_MS = 30 * 60000, RETRY_MS = 60000;

const REFUSE = { inactive: '사용이 중지된 라이선스입니다.', trial_expired: '체험 기간이 끝났습니다.', expired: '라이선스 사용 기간이 끝났습니다.', device_limit: '등록된 기기 수를 모두 사용 중입니다.' };
export const LOCAL = false;

const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export function authInfo() {
  const a = lsGet(LS_AUTH, null);
  return !LOCAL && a && a.tok && /^(NPL|NPF)-/.test(a.key || '') ? { key: a.key, device: deviceId() } : null;
}

function b64u(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function checkTok(key, tok) {
  try {
    if (!tok || !(window.crypto && crypto.subtle)) return null;
    const parts = String(tok).split('.'); if (parts.length !== 2) return null;
    const k = await crypto.subtle.importKey('jwk', PUBKEY, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, b64u(parts[1]), new TextEncoder().encode(parts[0]));
    if (!ok) return null;
    const c = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
    if (c.k !== key || !/^(NPL|NPF)-/.test(c.k)) return null;
    if (!c.sxp || Date.now() > c.sxp) return null;
    if (c.exp && Date.now() > c.exp) return null;
    return c;
  } catch (e) { return null; }
}
function deviceId() {
  try {
    let id = localStorage.getItem(LS_DEV);
    if (!id) { id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); localStorage.setItem(LS_DEV, id); }
    return id;
  } catch (e) { return 'dev-fallback'; }
}
async function verifyOnline(key) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ license_key: key, device_id: deviceId() }), signal: ac.signal });
    return await r.json();
  } finally { clearTimeout(tm); }
}

export function startLicense(o) {
  let claims = null, pending = '', lastCheck = 0, waitNet = false;
  const info = c => ({ store: c.dj || '노디온플레이', lic: c.bt ? 'beta' : (c.tr || c.lt === 'trial') ? 'trial' : 'lifetime' });
  const expired = () => !!claims && ((claims.sxp && Date.now() > claims.sxp) || (claims.exp && Date.now() > claims.exp));
  const showGate = msg => { o.gate.box.hidden = false; o.gate.err.textContent = msg || ''; o.onNeedKey?.(); o.gate.input.focus?.(); };
  function lockNow(msg) {
    if (o.busy()) { pending = msg; return; }
    pending = ''; claims = null;
    showGate(msg); o.onLock(msg);
  }
  async function login() {
    const key = o.gate.input.value.trim().toUpperCase(), btn = o.gate.button, err = o.gate.err;
    if (!/^(NPL|NPF)-/.test(key)) { err.textContent = /^NP[KS]-/.test(key) ? '노디온플레이 ' + (key[2] === 'K' ? '키즈' : '실버') + ' 라이선스 키입니다. 펀 라이선스 키를 입력해 주세요.' : '노디온플레이 펀 라이선스 키(NPF- 또는 NPL-)를 입력해 주세요.'; return; }
    btn.disabled = true; btn.textContent = '인증 중…'; err.textContent = '';
    try {
      const res = await verifyOnline(key);
      if (!res || !res.valid) throw new Error(res && res.reason === 'rate_limited' ? '인증 시도가 너무 많습니다. 잠시 뒤 다시 해 주세요.' : ((res && res.error) || '유효하지 않은 키입니다.'));
      const c = await checkTok(key, res.tok);
      if (!c) throw new Error('인증 도장 확인에 실패했습니다.');
      claims = c; waitNet = false; lsSet(LS_AUTH, { key, tok: res.tok, at: Date.now() });
      o.gate.box.hidden = true; o.gate.input.value = '';
      o.onGrant(info(c));
    } catch (e) {
      err.textContent = e && e.name === 'AbortError' ? '인증 서버가 응답하지 않습니다. 인터넷을 확인해 주세요.'
        : e instanceof TypeError ? '인증 서버에 연결하지 못했습니다. 인터넷을 확인한 뒤 다시 눌러 주세요.'
        : (e && e.message ? e.message : '인증에 실패했습니다.');
    } finally { btn.disabled = false; btn.textContent = '인증하고 시작하기'; }
  }
  async function recheck(force) {
    if (!force && Date.now() - lastCheck < 5 * 60000) return;
    lastCheck = Date.now();
    const a = lsGet(LS_AUTH, null); if (!a || !a.key) return;
    const offline = () => { if (!claims || expired()) { waitNet = true; lockNow('인증 서버에 연결하지 못했습니다. 인터넷을 확인해 주세요. 연결되면 저절로 시작됩니다.'); } };
    try {
      const res = await verifyOnline(a.key);
      if (res && res.valid === false && REFUSE[res.reason]) { waitNet = false; lockNow(REFUSE[res.reason] + ' 문의 010-7657-3579'); return; }
      const c2 = res && res.valid && res.tok ? await checkTok(a.key, res.tok) : null;
      if (!c2) { offline(); return; }
      const was = claims; claims = c2; waitNet = false; pending = '';
      lsSet(LS_AUTH, { key: a.key, tok: res.tok, at: Date.now() });
      if (was) o.onRenew?.(info(c2)); else { o.gate.box.hidden = true; o.onGrant(info(c2)); }
    } catch (e) { offline(); }
  }

  o.gate.button.addEventListener('click', login);
  o.gate.input.addEventListener('keydown', e => { if (e.key === 'Enter') login(); e.stopPropagation(); });
  setInterval(() => recheck(true), RECHECK_MS);
  setInterval(() => { if (waitNet && !claims) recheck(true); }, RETRY_MS);
  addEventListener('online', () => { if (waitNet) recheck(true); });
  setInterval(() => { if (pending && !o.busy()) lockNow(pending); else if (!pending && expired()) { waitNet = true; lockNow('라이선스 기간을 다시 확인하고 있습니다. 인터넷을 확인해 주세요.'); } }, 3000);
  addEventListener('visibilitychange', () => { if (!document.hidden) recheck(false); });

  (async () => {
    if (LOCAL) { o.onGrant({ store: null, lic: 'beta', local: true }); return; }
    const a = lsGet(LS_AUTH, null);
    if (!a || !/^(NPL|NPF)-/.test(a.key || '')) { showGate(''); return; }
    const c = await checkTok(a.key, a.tok);
    if (!c) { recheck(true); return; }
    claims = c; o.onGrant(info(c)); recheck(true);
  })();
}
