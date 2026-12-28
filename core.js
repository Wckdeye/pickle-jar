/* The Pickle Jar — data core: phone storage, shared-database sync, and shop math. */
(() => {
"use strict";

/* ---------- small helpers ---------- */
const pad = n => String(n).padStart(2, "0");
const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// changes the server would not take (not allowed for this account) — kept on this phone so the person can see what didn't save
const REFUSED_KEY = "pj:refused";
const refusedList = () => { try { return JSON.parse(localStorage.getItem(REFUSED_KEY) || "[]"); } catch { return []; } };
function noteRefused(r) {
  const d = r.data || {}; const what = d.name || (d.no ? "Sale #" + d.no : "") || d.customer || d.item || "";
  const list = [{id: r.id, kind: r.kind, what, deleted: !!r.deleted, at: new Date().toISOString()}, ...refusedList().filter(x => x.id !== r.id)].slice(0, 30);
  try { localStorage.setItem(REFUSED_KEY, JSON.stringify(list)); } catch {}
}
const dropRefused = ids => { const l = refusedList(), k = l.filter(x => !ids.has(x.id)); if (k.length !== l.length) try { localStorage.setItem(REFUSED_KEY, JSON.stringify(k)); } catch {} };
// weak wifi: never wait for the internet longer than this. The request is cancelled and tried again later.
function limited(ms, fn) {
  const ac = new AbortController(); let t;
  const p = Promise.resolve().then(() => fn(ac.signal)); p.catch(() => {});
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => { rej(Object.assign(new Error("The network is too slow right now."), {slow: true})); ac.abort(); }, ms); })]).finally(() => clearTimeout(t));
}
const r2 = n => Math.round((+n || 0) * 100) / 100;
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() :
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
async function uuidFrom(text) { // same text always gives the same id (used so re-importing never duplicates)
  const h = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode("pickle-jar:" + text)));
  h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
  const x = [...h.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
const SETTINGS_ID = "00000000-0000-4000-8000-0000000000a1";
// consigned items: typed into a sale by name and price, never in stock. The shop always keeps this percent of the price; the rest is owed to the item's owner.
const CONSIGN_CUT = 10;
const consignShare = price => r2(r2(price) - r2(r2(price) * CONSIGN_CUT / 100));
// how much of a line's price the customer really paid: a discount is spread over the shop's own items only, never a consigned one
function paidRatio(s, it) {
  if (!s || it?.consign) return 1;
  let own = 0, cons = 0; for (const i of s.items || []) if (i.consign) cons += i.qty * i.price; else own += i.qty * i.price;
  return own ? ((+s.total || 0) - cons) / own : 1;
}
const custKey = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

/* ---------- phone storage (IndexedDB) ---------- */
const idb = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("pickle-jar", 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("records", {keyPath: "id"}); d.createObjectStore("meta"); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (store, mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store); let out;
    const q = fn(s); if (q && "onsuccess" in q) q.onsuccess = () => { out = q.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  }));
  return {
    all: () => run("records", "readonly", s => s.getAll()),
    putMany: recs => run("records", "readwrite", s => { for (const r of recs) s.put(r); }),
    get: k => run("meta", "readonly", s => s.get(k)),
    set: (k, v) => run("meta", "readwrite", s => s.put(v, k)),
    wipe: () => Promise.all([run("records", "readwrite", s => s.clear()), run("meta", "readwrite", s => s.clear())])
  };
})();

/* ---------- shared database ---------- */
function supabaseApi() {
  const C = window.PJ_CONFIG;
  const sb = window.supabase.createClient(C.url, C.key, {auth: {persistSession: true, autoRefreshToken: true, storageKey: "pj-auth", detectSessionInUrl: true}});
  const chk = ({data, error}) => { if (error) throw error; return data; };
  // Without a valid sign-in the library would quietly send with the public key and the database would refuse
  // the changes, so stop here instead: they stay on the device and go out on a later try.
  // One check at a time: on a dead signal each takes up to 25 seconds, and they would otherwise queue up behind each other.
  let checking = null;
  const getSession = () => checking || (checking = sb.auth.getSession().finally(() => { checking = null; }));
  const signedIn = async () => {
    const {data, error} = await getSession();
    if (error && (/Retryable/.test(error.name || "") || !error.status || error.status >= 500)) throw new Error("Couldn't renew the sign-in: weak network.");
    if (error || !data.session) throw Object.assign(new Error("Please sign in again."), {status: 401});
  };
  const run = async q => { const {data, error, status} = await q; if (error) { if (status === 401) throw Object.assign(new Error(error.message), {status: 401}); throw error; } return data; };
  return {
    // the library rests for a minute after a failed sign-in renewal; a tap on Send now shouldn't have to wait for that
    retrySignIn() { sb.auth.lastRefreshFailure = null; },
    async session() { const {data, error} = await getSession(); if (error) throw error; return data.session; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
    async signIn(email, password) { return chk(await sb.auth.signInWithPassword({email, password})).session; },
    async signUp(email, password, name) {
      return chk(await sb.auth.signUp({email, password, options: {data: {name}, emailRedirectTo: location.origin + location.pathname}})).session;
    },
    async resetPassword(email) { chk(await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname})); },
    async updatePassword(password) { chk(await sb.auth.updateUser({password})); },
    async signOut() { try { await sb.auth.signOut({scope: "local"}); } catch {} },
    async me(uid) { await signedIn(); return chk(await sb.from("members").select("*").eq("user_id", uid).maybeSingle()); },
    async members() { return chk(await sb.from("members").select("*").order("created_at")); },
    async setRole(uid, role) { chk(await sb.from("members").update({role}).eq("user_id", uid)); },
    // product photos go to file storage (bucket "photos"), so the shop data stays small; returns the photo's web address
    async uploadPhoto(blob) {
      const path = `p/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      chk(await sb.storage.from("photos").upload(path, blob, {contentType: "image/jpeg", cacheControl: "31536000", upsert: false}));
      return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
    },
    async push(rows, signal) { await signedIn(); return run(sb.from("records").upsert(rows, {onConflict: "id"}).select("id,updated_at").abortSignal(signal)); },
    async have(ids, signal) { await signedIn(); return run(sb.from("records").select("id,data,deleted,updated_at").in("id", ids).abortSignal(signal)); },
    async pull(since, limit, signal) {
      await signedIn();
      let q = sb.from("records").select("id,kind,data,deleted,updated_at,updated_by").order("updated_at", {ascending: true}).order("id").limit(limit);
      if (since) q = q.gt("updated_at", since);
      return run(q.abortSignal(signal));
    }
  };
}

/* ---------- the shop's records, in memory + on the phone ---------- */
const S = {
  recs: new Map(), ver: 0, api: null, user: null, member: null,
  sync: {state: "idle", pending: 0, last: 0, error: "", busy: false, manual: false},
  listeners: new Set()
};
const emit = () => { S.ver++; derived = null; for (const f of S.listeners) try { f(); } catch (e) { console.error(e); } };
const onChange = f => S.listeners.add(f);

async function loadLocal() {
  const all = await idb.all();
  S.recs = new Map(all.map(r => [r.id, r]));
  S.sync.last = +(await idb.get("lastSync").catch(() => 0)) || 0;
  emit();
}
const get = id => { const r = S.recs.get(id); return r && !r.deleted ? r : null; };
const list = kind => { const out = []; for (const r of S.recs.values()) if (r.kind === kind && !r.deleted) out.push(r); return out; };

async function put(kind, data, id, {silent} = {}) {
  id = id || uuid();
  const prev = S.recs.get(id);
  const rec = {id, kind, data, deleted: false, updated_at: prev ? prev.updated_at : new Date().toISOString(),
    created_local: prev ? prev.created_local : new Date().toISOString(), _dirty: true, _v: (prev?._v || 0) + 1};
  S.recs.set(id, rec);
  await idb.putMany([rec]);
  if (!silent) { emit(); kick(); }
  return rec;
}
async function putMany(items) { // [{kind,data,id}]
  const recs = items.map(({kind, data, id}) => {
    const prev = S.recs.get(id);
    return {id, kind, data, deleted: false, updated_at: prev ? prev.updated_at : new Date().toISOString(), created_local: new Date().toISOString(), _dirty: true, _v: (prev?._v || 0) + 1};
  });
  for (const r of recs) S.recs.set(r.id, r);
  await idb.putMany(recs); emit(); kick();
}
async function remove(id) {
  const prev = S.recs.get(id); if (!prev) return;
  const rec = {...prev, deleted: true, _dirty: true, _v: (prev._v || 0) + 1};
  S.recs.set(id, rec); await idb.putMany([rec]); emit(); kick();
}

/* ---------- store device: the owner picks which devices work offline first ----------
   One "setting" record per device (its id is made from the device's code). The database only lets the owner write settings. */
const deviceRecId = code => uuidFrom("device:" + code);
const isStore = () => !!(S.devId && get(S.devId)?.data.store);

/* ---------- sync: push my changes, pull everyone else's ---------- */
let kickTimer = null, syncing = null;
function kick(delay = 700) { clearTimeout(kickTimer); kickTimer = setTimeout(() => syncNow(), delay); }
const pendingCount = () => { let n = 0; for (const r of S.recs.values()) if (r._dirty) n++; return n; };

const SLOW = 25000;
let pushSize = 200, pullSize = 1000, fails = 0, nextTry = 0;
const rowOf = r => ({id: r.id, kind: r.kind, data: r.data, deleted: r.deleted});
// same content, ignoring the fields the database fills in or takes out itself
const SERVER_KEYS = new Set(["cost", "cogs", "freebieCost", "utangApproval", "utangBy", "utangAt", "reviewedBy", "reviewedAt"]);
const canon = x => Array.isArray(x) ? x.map(canon) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).filter(k => !SERVER_KEYS.has(k) && x[k] != null).sort().map(k => [k, canon(x[k])])) : x;
const sameAs = (r, row) => !!r.deleted === !!row.deleted && JSON.stringify(canon(r.data)) === JSON.stringify(canon(row.data));

// manual = a person tapped it; fresh = the internet just came back. Both try now, whatever happened before
async function syncNow({manual, fresh} = {}) {
  if (manual || fresh) S.api?.retrySignIn?.();
  if (fresh) nextTry = 0;
  if (manual) { nextTry = 0; if (syncing && !S.sync.manual) { S.sync.manual = true; emit(); } }
  if (syncing) return syncing;
  if (!S.api || !S.user) { S.sync.pending = pendingCount(); return; }
  const store = isStore();
  if (store && Date.now() < nextTry) return; // store device on a bad signal: tries further and further apart
  const maxPush = store ? 25 : 200, maxPull = store ? 200 : 1000;
  pushSize = Math.min(pushSize, maxPush); pullSize = Math.min(pullSize, maxPull);
  const uid = S.user.id;
  // if the person signs out while an answer is on its way, that answer must not be written to the cleared device
  const wait = async fn => { const out = await limited(SLOW, fn); if (S.user?.id !== uid) throw new Error("Signed out."); return out; };
  syncing = (async () => {
    S.sync.busy = true; S.sync.manual = !!manual; if (!store || manual) emit();
    try {
      // 1) push, oldest first
      const dirty = [...S.recs.values()].filter(r => r._dirty).sort((a, b) => (a.created_local || "").localeCompare(b.created_local || ""));
      for (let i = 0; i < dirty.length;) {
        const chunk = dirty.slice(i, i + pushSize); i += chunk.length;
        const sent = new Map(chunk.map(r => [r.id, r._v]));
        let res;
        try { res = await wait(sig => S.api.push(chunk.map(rowOf), sig)); }
        catch (e) {
          if (e.slow) pushSize = Math.max(1, Math.floor(pushSize / 4));
          if (!isPermission(e)) throw e;
          // one record wasn't allowed (e.g. staff editing a product) — send one by one, drop the refused ones
          res = [];
          for (const r of chunk) {
            try { res.push(...await wait(sig => S.api.push([rowOf(r)], sig))); }
            catch (e2) {
              if (!isPermission(e2)) throw e2;
              // it may have arrived on an earlier try whose answer got lost on weak wifi: then it is saved, not refused
              const row = S.api.have ? (await wait(sig => S.api.have([r.id], sig)))[0] : null;
              if (row && sameAs(r, row)) { res.push({id: r.id, updated_at: row.updated_at}); continue; }
              const cur = S.recs.get(r.id); if (cur) { cur._dirty = false; cur._refused = true; } noteRefused(r); await idb.set("cursor", null);
            }
          }
        }
        const changed = [];
        for (const row of res || []) {
          const cur = S.recs.get(row.id);
          if (!cur) continue;
          cur.updated_at = row.updated_at;
          if (cur._v === sent.get(row.id)) cur._dirty = false;
          changed.push(cur);
        }
        await idb.putMany(changed); dropRefused(new Set(changed.map(r => r.id)));
        if (S.sync.manual && i < dirty.length) emit(); // the number left counts down while sending
      }
      // 2) pull (overlap 2 minutes so nothing committed slightly late is missed)
      let cursor = await idb.get("cursor");
      let since = cursor ? new Date(new Date(cursor).getTime() - 120000).toISOString() : null;
      for (let page = 0; page < 2000; page++) {
        const size = pullSize; let rows;
        try { rows = await wait(sig => S.api.pull(since, size, sig)); }
        catch (e) { if (e.slow) pullSize = Math.max(10, Math.floor(pullSize / 4)); throw e; }
        if (!rows || !rows.length) break;
        const changed = [];
        for (const row of rows) {
          const cur = S.recs.get(row.id);
          if (cur && cur._dirty) continue;              // my unsent edit wins until it's sent
          if (cur && cur.updated_at === row.updated_at && !cur._refused) continue;
          const rec = {id: row.id, kind: row.kind, data: row.data, deleted: row.deleted, updated_at: row.updated_at,
            updated_by: row.updated_by, created_local: cur?.created_local || row.updated_at, _dirty: false, _v: cur?._v || 0};
          S.recs.set(row.id, rec); changed.push(rec);
        }
        if (changed.length) await idb.putMany(changed);
        const last = rows[rows.length - 1].updated_at;
        if (!cursor || last > cursor) { cursor = last; await idb.set("cursor", cursor); } // kept page by page, so a cut-off download carries on from here
        since = last;
        if (rows.length < size) break;
      }
      S.sync.state = "ok"; S.sync.error = ""; S.sync.last = Date.now(); fails = 0; nextTry = 0;
      pushSize = Math.min(maxPush, pushSize * 2); pullSize = Math.min(maxPull, pullSize * 2); // a full round worked: try bigger batches next time
      await idb.set("lastSync", S.sync.last);
    } catch (e) {
      S.sync.state = navigator.onLine === false || isNetwork(e) ? "offline" : "err";
      S.sync.error = e && e.message ? e.message : String(e);
      nextTry = Date.now() + Math.min(300000, 20000 * 2 ** fails++);
      if (isAuth(e) && S.onAuthLost) S.onAuthLost();
    } finally {
      S.sync.busy = false; S.sync.manual = false; S.sync.pending = pendingCount(); syncing = null; emit();
    }
  })();
  return syncing;
}
const isPermission = e => e && e.status !== 401 && (e.code === "42501" || /row-level security|permission denied/i.test(e.message || ""));
const isNetwork = e => e && (e.slow || e.name === "TypeError" || /fetch|network|Failed to fetch|Load failed/i.test(e.message || ""));
const isAuth = e => e && (e.status === 401 || e.code === "PGRST301" || /JWT|not authenticated/i.test(e.message || ""));

/* ---------- shop math (recomputed whenever records change) ---------- */
let derived = null;
const ACCTS = ["Cash", "GCash", "Maya", "Bank transfer"];
const OWNER_CASH = "Cash with owner"; // cash the owner collected from the drawer and hasn't spent, banked or drawn yet
const MONEY = [...ACCTS, OWNER_CASH];  // every place the shop's money can be; customers only ever pay into ACCTS
const EXCHANGE = "Exchange credit";
const CASH_TYPES = {
  opening: {label: "Starting balance", sign: 1, hint: "What's in this account on day one"},
  capital: {label: "Capital put in", sign: 1, hint: "Your own money added to the shop"},
  stockpay: {label: "Stock purchase paid", sign: -1, hint: "Paying a supplier (if not entered as a restock)"},
  buildout: {label: "Build-out / equipment", sign: -1, hint: "Shelves, signage, racks, tools"},
  draw: {label: "Owner draw", sign: -1, hint: "Money you take out for yourself"},
  other_in: {label: "Other money in", sign: 1, hint: ""},
  other_out: {label: "Other money out", sign: -1, hint: ""},
  transfer: {label: "Transfer", sign: 0, hint: "Move money between accounts, e.g. cash deposited to bank"}
};
const DEFAULT_CATEGORIES =["Paddles", "Pre-loved", "Balls", "Bags", "Accessories", "Apparel", "Shoes", "Caps", "Bottles", "Collectibles"];
const DEFAULT_SETTINGS = {shopName: "The Pickle Jar", minMargin: 15, receiptFooter: "Thank you!", categories: DEFAULT_CATEGORIES};

function derive() {
  if (derived) return derived;
  const settings = {...DEFAULT_SETTINGS, ...(get(SETTINGS_ID)?.data || {})};
  settings.categories = [...new Set([...(settings.categories || []), ...DEFAULT_CATEGORIES])];
  // costs live in owner-only records: "pcost" per product, "salecost" per sale (filled in by the database)
  const pcost = new Map(list("pcost").map(r => [r.data.pid, r.data]));
  const products = list("product").map(r => { const pc = pcost.get(r.id); return {id: r.id, ...r.data, ...(pc ? {cost: +pc.cost || 0, lastUnit: pc.lastUnit} : {})}; })
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const P = new Map(products.map(p => [p.id, p]));
  const isKit = p => p && Array.isArray(p.bundle) && p.bundle.length > 0;
  for (const p of products) if (isKit(p)) p.cost = r2(p.bundle.reduce((t, b) => t + (+b.qty || 1) * (+P.get(b.pid)?.cost || 0), 0));
  const stock = new Map(); // "pid|variant" -> qty
  const add = (pid, v, q) => { const k = pid + "|" + (v || ""); stock.set(k, (stock.get(k) || 0) + (+q || 0)); };
  const moves = new Map(); // pid -> [{date, qty, v, what, ref}]
  const mv = (pid, m) => { if (!moves.has(pid)) moves.set(pid, []); moves.get(pid).push(m); };
  const partsOf = it => it.parts || (isKit(P.get(it.pid)) ? P.get(it.pid).bundle : null);
  // move an item (or each piece of a kit) in or out of stock
  const take = (it, sign, m) => { if (it.consign) return; const parts = partsOf(it);
    if (parts) for (const b of parts) { const q = sign * it.qty * (+b.qty || 1); add(b.pid, b.v, q); mv(b.pid, {...m, qty: q, v: b.v || "", what: m.what + " (kit)"}); }
    else { add(it.pid, it.v, sign * it.qty); mv(it.pid, {...m, qty: sign * it.qty, v: it.v || ""}); } };

  const purchases = list("purchase").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  for (const pu of purchases) if (pu.status === "received") for (const it of pu.items || []) {
    add(it.pid, it.v, it.qty); mv(it.pid, {date: pu.date, qty: +it.qty, v: it.v || "", what: "Restock " + (pu.ref || ""), sub: pu.supplier || "", kind: "purchase", ref: pu.id});
  }
  // staff devices never receive purchases (they hold costs), only the owner's list of which pieces came in
  for (const r of list("setting")) if (r.data.type === "stockin" && !S.recs.has(r.data.purchase)) for (const it of r.data.items || []) {
    add(it.pid, it.v, it.qty); mv(it.pid, {date: r.data.date, qty: +it.qty, v: it.v || "", what: "Stock in", sub: "", kind: "purchase", ref: r.data.purchase});
  }
  const adjusts = list("adjust").map(r => ({id: r.id, ...r.data}));
  for (const a of adjusts) { add(a.pid, a.v, a.qty); mv(a.pid, {date: a.date, qty: +a.qty, v: a.v || "", what: a.reason || "Adjustment", sub: a.notes || "", kind: "adjust", ref: a.id}); }

  const scost = new Map(list("salecost").map(r => [r.data.sale, r.data]));
  const allSales = list("sale").map(r => { const s = {id: r.id, ...r.data, _dirty: S.recs.get(r.id)._dirty}; const sc = scost.get(r.id); if (!sc) return s;
    return {...s, cogs: +sc.cogs || 0, freebieCost: +sc.freebieCost || 0, items: (s.items || []).map((it, i) => ({...it, cost: sc.items?.[i] ?? it.cost})), freebies: (s.freebies || []).map((it, i) => ({...it, cost: sc.freebies?.[i] ?? it.cost}))}; });
  allSales.sort((a, b) => (b.at || b.date || "").localeCompare(a.at || a.date || ""));
  const sales = allSales.filter(s => !s.voided);
  const SALE = new Map(allSales.map(s => [s.id, s]));
  for (const s of sales) {
    const m = {date: s.date, sub: "#" + s.no, kind: "sale", ref: s.id};
    for (const it of s.items || []) take(it, -1, {...m, what: "Sold" + (s.customer ? " — " + s.customer : "")});
    for (const it of s.freebies || []) take(it, -1, {...m, what: "Freebie" + (s.customer ? " — " + s.customer : "")});
  }

  // returns & exchanges
  const returns = list("return").map(r => ({id: r.id, ...r.data})).filter(rt => SALE.get(rt.saleId) && !SALE.get(rt.saleId).voided)
    .sort((a, b) => (b.at || b.date || "").localeCompare(a.at || a.date || ""));
  const retBySale = new Map();
  for (const rt of returns) {
    if (!retBySale.has(rt.saleId)) retBySale.set(rt.saleId, []); retBySale.get(rt.saleId).push(rt);
    const s = SALE.get(rt.saleId); rt.costBack = 0;
    for (const it of rt.items || []) { const si = (s.items || []).find(x => x.pid === it.pid && (x.v || "") === (it.v || ""));
      if (si?.consign) continue; const full = {...it, parts: si?.parts}; rt.costBack = r2(rt.costBack + it.qty * (+si?.cost || 0));
      if (rt.restock) take(full, 1, {date: rt.date, sub: "#" + s.no, kind: "return", ref: rt.id, what: "Returned" + (s.customer ? " — " + s.customer : "")}); }
  }
  for (const arr of moves.values()) arr.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const lots = fifo(P, isKit, purchases, adjusts, sales, returns, SALE);
  for (const p of products) if (isKit(p)) p.cost = r2(p.bundle.reduce((t, b) => t + (+b.qty || 1) * (+P.get(b.pid)?.cost || 0), 0));
  const stockOf = (pid, v) => {
    const p = P.get(pid);
    if (isKit(p)) { let n = Infinity; for (const b of p.bundle) { const bp = P.get(b.pid); const have = (bp?.variants || []).length ? stockOf(b.pid, b.v || "") : stockOf(b.pid); n = Math.min(n, Math.floor(have / (+b.qty || 1))); } return n === Infinity ? 0 : n; }
    if (v !== undefined) return stock.get(pid + "|" + (v || "")) || 0;
    let t = 0; for (const [k, q] of stock) if (k.startsWith(pid + "|")) t += q; return t;
  };
  const returnedQty = (saleId, pid, v) => (retBySale.get(saleId) || []).reduce((t, rt) => t + (rt.items || []).filter(i => i.pid === pid && (i.v || "") === (v || "")).reduce((a, i) => a + i.qty, 0), 0);
  const toUtang = sid => (retBySale.get(sid) || []).reduce((t, rt) => t + (+rt.toUtang || 0), 0);

  // customers + utang (credit)
  const payments = list("payment").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const C = new Map();
  const cust = name => { const k = custKey(name); if (!k) return null; if (!C.has(k)) C.set(k, {key: k, name: String(name).trim(), phone: "", rec: null, sales: [], payments: [], charged: 0, paid: 0, owed: 0, last: ""}); return C.get(k); };
  for (const r of list("customer")) { const c = cust(r.data.name); if (c) { c.rec = {id: r.id, ...r.data}; c.name = r.data.name.trim(); c.phone = r.data.phone || ""; } }
  const owesOn = s => r2(s.total - (s.paid || 0) - toUtang(s.id));
  for (const s of sales) { const c = cust(s.customer); if (!c) continue; c.sales.push(s); const credit = owesOn(s); if (credit > 0) c.charged = r2(c.charged + credit); if ((s.date || "") > c.last) c.last = s.date; }
  for (const p of payments) { const c = cust(p.customer); if (!c) continue; c.payments.push(p); c.paid = r2(c.paid + (+p.amount || 0)); if ((p.date || "") > c.last) c.last = p.date; }
  for (const c of C.values()) {
    c.owed = r2(c.charged - c.paid);
    let pool = c.paid; // pay off the oldest unpaid sales first
    c.open = [...c.sales].filter(s => owesOn(s) > 0).sort((a, b) => (a.at || a.date || "").localeCompare(b.at || b.date || ""))
      .map(s => { const due = owesOn(s); const used = Math.min(pool, due); pool = r2(pool - used); return {sale: s, due, left: r2(due - used)}; })
      .filter(x => x.left > 0);
  }
  const customers = [...C.values()].sort((a, b) => a.name.localeCompare(b.name));
  const saleLeft = new Map(); for (const c of customers) for (const o of c.open) saleLeft.set(o.sale.id, o.left);

  const expenses = list("expense").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  // consignment: sale lines typed in as someone else's item; that person is owed the price less the shop's cut
  const payouts = list("payout").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const K = new Map();
  const cons = name => { const nm = String(name || "").trim(), k = custKey(nm) || "-"; if (!K.has(k)) K.set(k, {key: k, name: nm, sold: 0, sales: 0, earned: 0, paid: 0, payouts: [], lines: []}); return K.get(k); };
  for (const r of list("setting")) if (r.data.type === "consignor") cons(r.data.name).rec = r.id; // the owner's list of people, also before their first sale
  for (const s of sales) for (const it of s.items || []) {
    if (!it.consign) continue; const q = it.qty - returnedQty(s.id, it.pid, it.v); if (q <= 0) continue;
    const c = cons(it.consignor), owe = r2(q * consignShare(it.price));
    c.sold += q; c.sales = r2(c.sales + q * it.price); c.earned = r2(c.earned + owe);
    c.lines.push({date: s.date, no: s.no, name: it.name, pid: it.pid, qty: q, price: +it.price, owe, sale: s.id});
  }
  for (const po of payouts) { const c = cons(po.consignor); c.payouts.push(po); c.paid = r2(c.paid + (+po.amount || 0)); }
  for (const c of K.values()) { c.due = r2(c.earned - c.paid); c.lines.sort((a, b) => (b.date || "").localeCompare(a.date || "")); }
  const consignors = [...K.values()].sort((a, b) => b.due - a.due || a.name.localeCompare(b.name));

  // pre-orders: customer orders with a deposit, waiting for the item to arrive
  const preorders = list("preorder").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const openPre = preorders.filter(p => p.status === "open" || p.status === "arrived");

  // ---- cash ledger: every peso in or out, per account, with a time so closings can be checked ----
  const cashEntries = list("cash").map(r => ({id: r.id, ...r.data}));
  // the commission rate sits with the cash records because staff devices never receive those
  const commission = +cashEntries.find(c => c.type === "commission")?.rate || 0;
  const tOf = x => { const t = x.at ? Date.parse(x.at) : Date.parse((x.date || "1970-01-01") + "T12:00:00"); return isFinite(t) ? t : 0; };
  const ledger = [];
  const acct = m => MONEY.includes(m) ? m : "Cash";
  const L = (x, a, amt, what, sub, kind, ref, group) => { amt = r2(amt); if (amt) ledger.push({date: x.date || "", t: tOf(x), acct: acct(a), amt, what, sub: sub || "", kind, ref, group: group || kind}); };
  for (const s of sales) { const dep = Math.min(+s.deposit || 0, +s.paid || 0);
    if ((s.split || []).length) for (const x of s.split) L(s, x.method, +x.amount || 0, "Sale #" + s.no + " (split)", s.customer, "sale", s.id, "sales");
    else L(s, s.method, (+s.paid || 0) - dep, "Sale #" + s.no, s.customer, "sale", s.id, "sales"); }
  for (const s of sales) if (+s.changeBack > 0) L(s, "Cash", -s.changeBack, "Exchange change given back", "#" + s.no, "sale", s.id, "sales");
  for (const rt of returns) if (ACCTS.includes(rt.method) && +rt.refund > 0) L(rt, rt.method, -rt.refund, "Refund #" + (SALE.get(rt.saleId)?.no || ""), SALE.get(rt.saleId)?.customer, "return", rt.id, "sales");
  for (const p of preorders) if (+p.deposit > 0 && p.status !== "cancelled") L(p, p.depMethod, +p.deposit, "Pre-order deposit", p.customer + " · " + p.item, "preorder", p.id, "sales");
  for (const p of payments) L(p, p.method, +p.amount, "Utang payment", p.customer, "payment", p.id, "sales");
  for (const e of expenses) L(e, e.method, -(+e.amount || 0), e.notes || e.category, e.category, "expense", e.id, "expense");
  for (const po of payouts) L(po, po.method, -(+po.amount || 0), "Consignor payout", po.consignor, "payout", po.id, "payout");
  for (const pu of purchases) if (pu.status === "received" && MONEY.includes(pu.paidFrom)) {
    const tot = landed(pu).reduce((t, i) => t + i.qty * i.landed, 0); L(pu, pu.paidFrom, -tot, "Restock paid", (pu.ref || "") + (pu.supplier ? " · " + pu.supplier : ""), "purchase", pu.id, "stock"); }
  for (const c of cashEntries) {
    const t = CASH_TYPES[c.type] || CASH_TYPES.other_out; const a = +c.amount || 0;
    if (c.type === "transfer") { L(c, c.acct, -a, "Transfer to " + c.to, c.notes, "cash", c.id, "transfer"); L(c, c.to, a, "Transfer from " + c.acct, c.notes, "cash", c.id, "transfer"); }
    else if (c.type === "collect") { L(c, "Cash", -a, "Collected by owner", `Left ${"\u20b1" + (+c.left || 0).toLocaleString("en-PH")} in the drawer`, "cash", c.id, "transfer"); L(c, OWNER_CASH, a, "Collected from the drawer", c.notes, "cash", c.id, "transfer"); }
    else L(c, c.acct, t.sign * a, t.label, c.notes, "cash", c.id, c.type);
  }
  // drawer checks, oldest first: closings, cash counts during the day (closing records with type "count") and owner collections.
  // Each compares what was there with what should have been there at that moment, then the balance carries on from the counted amount.
  // A collection's own movement has the same time, so what it should match is the cash left behind.
  const closings = list("closing").map(r => ({id: r.id, ...r.data}));
  const collections = cashEntries.filter(c => c.type === "collect").map(c => ({...c, counted: {Cash: +c.left || 0}}));
  const checks = [...closings, ...collections].sort((a, b) => tOf(a) - tOf(b));
  const base = [...ledger];
  for (const ck of checks) {
    const tc = tOf(ck), col = ck.type === "collect", at = col ? "collection" : ck.type === "count" ? "cash count" : "closing"; ck.expected = {}; ck.diff = {};
    for (const a of Object.keys(ck.counted || {})) {
      if (!ACCTS.includes(a)) continue;
      const exp = r2(base.filter(m => m.acct === a && m.t <= tc).reduce((t, m) => t + m.amt, 0) + ledger.filter(m => m.group === "overshort" && m.acct === a).reduce((t, m) => t + m.amt, 0));
      ck.expected[a] = exp; ck.diff[a] = r2(+ck.counted[a] - exp);
      L(ck, a, ck.diff[a], (ck.diff[a] > 0 ? "Over at " : "Short at ") + at, ck.notes || ck.by, col ? "cash" : "closing", ck.id, "overshort");
    }
  }
  checks.reverse(); closings.sort((a, b) => tOf(b) - tOf(a));
  ledger.sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.t - a.t);
  const balances = Object.fromEntries(MONEY.map(a => [a, 0])); for (const m of ledger) balances[m.acct] = r2(balances[m.acct] + m.amt);
  const cashTotal = r2(Object.values(balances).reduce((t, v) => t + v, 0));
  const sumG = g => r2(ledger.filter(m => m.group === g).reduce((t, m) => t + m.amt, 0));
  const capital = {in: sumG("capital"), draws: -sumG("draw"), buildout: -sumG("buildout"), stock: -sumG("stock") - sumG("stockpay"), overshort: sumG("overshort"), hasOpening: cashEntries.some(c => c.type === "opening") || ACCTS.every(a => checks.some(c => a in (c.counted || {})))};

  let units = 0, valueCost = 0, valueRetail = 0, fUnits = 0, fCost = 0;
  for (const p of products) { if (isKit(p)) continue; const q = stockOf(p.id); if (q > 0) {
    if (p.freebie) { fUnits += q; fCost += q * (+p.cost || 0); continue; }
    units += q; valueCost += q * (+p.cost || 0); valueRetail += q * (+p.price || 0); } }

  const counts = list("count").map(r => ({id: r.id, ...r.data})).sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  derived = {settings, counts, lots, products, P, isKit, stockOf, moves, purchases, adjusts, sales, allSales, returns, retBySale, returnedQty, payments, customers, saleLeft, expenses,
    ledger, balances, cashTotal, capital, cashEntries, closings, checks, commission, day1: sales.reduce((m, s) => s.date && s.date < m ? s.date : m, today()),
    payouts, consignors, consignDue: r2(consignors.reduce((t, c) => t + Math.max(0, c.due), 0)),
    preorders, openPre, deposits: r2(openPre.reduce((t, p) => t + (+p.deposit || 0), 0)),
    utang: r2(customers.reduce((t, c) => t + Math.max(0, c.owed), 0)), inv: {units, valueCost: r2(valueCost), valueRetail: r2(valueRetail), fUnits, fCost: r2(fCost)}};
  return derived;
}

/* ---------- FIFO costing (owner phones only: staff never receive costs) ----------
   Every stock-in is a batch ("lot") with its own cost per piece and supplier. Sales, freebies and
   stock taken out use the oldest batch first; a return goes back into the batch it came from.
   Costs come from: received stock-ins (purchase records, landed cost), the owner's cost on a staff
   stock-in (purchase records with status "costs"), else the product's latest cost (pcost). */
function fifo(P, isKit, purchases, adjusts, sales, returns, SALE) {
  const pcost = new Map(list("pcost").map(r => [r.data.pid, r.data]));
  const owner = pcost.size > 0 || purchases.length > 0;
  const lots = new Map(); // pid -> [{key, v, qty, left, unit, supplier, date, src, t}]
  if (!owner) return lots;
  const latest = new Map(); // pid -> latest known cost per piece (by time, as events run)
  const fallback = pid => latest.get(pid) ?? (+pcost.get(pid)?.cost || 0);
  const adjCost = new Map(); // staff stock-in adjust id -> {unit, supplier}
  for (const pu of purchases) if (pu.status === "costs") for (const it of pu.items || []) if (it.ref) adjCost.set(it.ref, {unit: +it.unit || 0, supplier: pu.supplier || ""});
  const tOf = (at, date, endOfDay) => { const t = at ? Date.parse(at) : NaN; return isFinite(t) ? t : Date.parse((date || "1970-01-01") + (endOfDay ? "T23:59:59" : "T00:00:01")) || 0; };
  const ev = [];
  for (const pu of purchases) if (pu.status === "received") {
    const t = pu.receivedAt && pu.receivedAt.slice(0, 10) === pu.date ? tOf(pu.receivedAt) : tOf(null, pu.date);
    for (const it of landed(pu)) if (+it.qty > 0) ev.push({t, o: 0, in: true, pid: it.pid, v: it.v || "", qty: +it.qty, unit: +it.landed || 0, supplier: pu.supplier || "", date: pu.date, src: pu.ref || "Stock in"});
  }
  for (const a of adjusts) {
    const rec = S.recs.get(a.id); const made = rec?.created_local || "";
    const t = a.at ? tOf(a.at) : made.slice(0, 10) === a.date ? tOf(made) : tOf(null, a.date, true);
    if (+a.qty > 0) { const c = adjCost.get(a.id); ev.push({t, o: 0, in: true, pid: a.pid, v: a.v || "", qty: +a.qty, unit: c && c.unit ? c.unit : null, supplier: c?.supplier || "", date: a.date, src: a.reason || "Adjustment"}); }
    else if (+a.qty < 0) ev.push({t, o: 1, out: "adjust", pid: a.pid, v: a.v || "", qty: -a.qty});
  }
  for (const s of sales) ev.push({t: tOf(s.at, s.date), o: 1, sale: s});
  for (const rt of returns) if (rt.restock) ev.push({t: tOf(rt.at, rt.date), o: 2, ret: rt});
  ev.sort((a, b) => a.t - b.t || a.o - b.o);
  const key = (pid, v) => pid + "|" + (v || "");
  const take = (pid, v, n) => { // pieces out of the oldest batches; returns [{lot, n, unit}]
    const out = []; const arr = (lots.get(pid) || []).filter(l => l.v === (v || "")); let need = n;
    for (const l of arr) { if (need <= 0) break; if (l.left <= 0) continue; const k = Math.min(l.left, need); l.left -= k; need -= k; out.push({lot: l, n: k, unit: l.unit ?? fallback(pid)}); }
    if (need > 0) out.push({lot: null, n: need, unit: fallback(pid)}); // sold more than the batches hold
    return out;
  };
  const used = new Map(); // "saleId|items|i" -> [{pid, per, chunks}]
  const lineCost = (sale, list, i, it) => {
    if (it.consign) return (+it.qty || 0) * consignShare(it.price); // not from stock: what the item's owner gets
    const p = P.get(it.pid); const parts = it.parts || (isKit(p) ? p.bundle : null);
    const pieces = parts ? parts.map(b => ({pid: b.pid, v: b.v || "", per: +b.qty || 1})) : [{pid: it.pid, v: it.v || "", per: 1}];
    let total = 0; const rec = [];
    for (const pc of pieces) {
      const q = pc.per * (+it.qty || 0);
      const ch = take(pc.pid, pc.v, q); rec.push({...pc, chunks: ch}); total += ch.reduce((t, c) => t + c.n * c.unit, 0);
    }
    used.set(sale.id + "|" + list + "|" + i, rec);
    return total;
  };
  for (const e of ev) {
    if (e.in) { const arr = lots.get(e.pid) || []; lots.set(e.pid, arr);
      arr.push({key: key(e.pid, e.v), v: e.v, qty: e.qty, left: e.qty, unit: e.unit ?? fallback(e.pid), estimated: e.unit == null, supplier: e.supplier, date: e.date, src: e.src, t: e.t});
      if (e.unit) latest.set(e.pid, e.unit); continue; }
    if (e.out === "adjust") { take(e.pid, e.v, e.qty); continue; }
    if (e.sale) { const s = e.sale;
      let cogs = 0, fc = 0;
      const items = (s.items || []).map((it, i) => { const tot = lineCost(s, "items", i, it); cogs += tot; return {...it, cost: +it.qty ? tot / +it.qty : 0}; });
      const freebies = (s.freebies || []).map((it, i) => { const tot = lineCost(s, "freebies", i, it); fc += tot; return {...it, cost: +it.qty ? tot / +it.qty : 0}; });
      s.items = items; s.freebies = freebies; s.cogs = r2(cogs); s.freebieCost = r2(fc);
      continue; }
    if (e.ret) { const rt = e.ret; const s = SALE.get(rt.saleId); if (!s) continue; let back$ = 0;
      for (const it of rt.items || []) { const i = (s.items || []).findIndex(x => x.pid === it.pid && (x.v || "") === (it.v || "")); if (i < 0) continue;
        for (const pc of used.get(s.id + "|items|" + i) || []) { let back = pc.per * (+it.qty || 0); // put back into the batches it came from, newest first
          for (let k = pc.chunks.length - 1; k >= 0 && back > 0; k--) { const c = pc.chunks[k]; const n = Math.min(c.n, back); if (!n) continue;
            if (c.lot) c.lot.left += n; else { const arr = lots.get(pc.pid) || []; lots.set(pc.pid, arr); arr.push({key: key(pc.pid, pc.v), v: pc.v, qty: n, left: n, unit: c.unit, supplier: "", date: rt.date, src: "Returned", t: e.t}); }
            back$ += n * c.unit; c.n -= n; back -= n; } } }
      rt.costBack = r2(back$); }
  }
  // product cost = what the pieces still on the shelf cost (oldest first); no stock left = latest cost
  for (const [pid, arr] of lots) { const p = P.get(pid); if (!p) continue;
    let q = 0, val = 0; for (const l of arr) if (l.left > 0) { q += l.left; val += l.left * (l.unit ?? fallback(pid)); }
    p.cost = q > 0 ? val / q : r2(fallback(pid)); p.nextCost = r2((arr.find(l => l.left > 0)?.unit) ?? fallback(pid)); }
  for (const [pid, arr] of lots) for (const l of arr) l.cost = r2(l.unit ?? fallback(pid));
  return lots;
}

/* The owner's stock-ins are purchase records, which staff never receive because they hold costs. For each one the owner's
   device also keeps a "stockin" setting with only item, colour and quantity, so staff devices count the same stock.
   Runs after a full sync; also covers older stock-ins, edits and undone ones. */
async function shareStockIns() {
  if (S.member?.role !== "owner") return;
  const out = [];
  for (const r of S.recs.values()) if (r.kind === "purchase") {
    const id = await uuidFrom("stockin:" + r.id), cur = get(id);
    if (r.deleted || r.data.status !== "received") { if (cur) await remove(id); continue; }
    const data = {type: "stockin", purchase: r.id, date: r.data.date || "", items: (r.data.items || []).map(i => ({pid: i.pid, v: i.v || "", qty: +i.qty || 0}))};
    if (!cur || JSON.stringify(canon(cur.data)) !== JSON.stringify(canon(data))) out.push({kind: "setting", id, data});
  }
  if (out.length) await putMany(out);
}

/* pay slips for staff: the owner's device keeps a copy of the printed slip as a "setting", because staff devices never receive pay, cost or
   expense records. slips: [{from, to, total, lines}], forIds: the logins that may open it. Runs after a full sync, like shareStockIns.
   With no login picked, the copies are emptied, so nothing about pay stays on staff devices. */
async function sharePaySlips(slips, forIds) {
  if (S.member?.role !== "owner") return;
  const same = (a, b) => JSON.stringify(canon({...a, at: ""})) === JSON.stringify(canon({...b, at: ""})), out = [];
  const save = (id, data) => { const cur = get(id); if (!cur || !same(cur.data, data)) out.push({kind: "setting", id, data: {...data, at: new Date().toISOString()}}); };
  const kept = list("setting").filter(r => r.data.type === "payslip");
  if (!forIds.length) for (const r of kept) save(r.id, {type: "payslip", from: r.data.from, to: r.data.to, total: 0, lines: [], for: []});
  else {
    for (const s of slips) save(await uuidFrom("payslip:" + s.from), {type: "payslip", ...s, for: forIds});
    // older slips keep their content but follow who may open them
    for (const r of kept) if (!slips.some(s => s.from === r.data.from)) save(r.id, {...r.data, for: forIds});
  }
  if (out.length) await putMany(out);
}

/* report for a date range [from, to] inclusive (YYYY-MM-DD) */
function report(from, to) {
  const d = derive(); const inR = x => (!from || x >= from) && (!to || x <= to);
  const lineKey = it => it.consign ? "consigned:" + custKey(it.name) : it.pid;
  const r = {sales: 0, consign: 0, consignSales: 0, count: 0, units: 0, cogs: 0, freebies: 0, discounts: 0, expenses: 0, credit: 0, collected: 0, byMethod: {}, byProduct: new Map(), expByCat: {}};
  for (const s of d.sales) if (inR(s.date)) {
    r.count++; r.sales += +s.total || 0; r.cogs += +s.cogs || 0; r.freebies += +s.freebieCost || 0; r.discounts += +s.disc || 0;
    r.credit += Math.max(0, (s.total || 0) - (s.paid || 0));
    const dep = Math.min(+s.deposit || 0, +s.paid || 0), now = (+s.paid || 0) - dep;
    if ((s.split || []).length) for (const x of s.split) r.byMethod[x.method] = (r.byMethod[x.method] || 0) + (+x.amount || 0);
    else if (now > 0) { const m = s.method || "Cash"; r.byMethod[m] = (r.byMethod[m] || 0) + now; }
    if (+s.changeBack > 0) r.byMethod.Cash = (r.byMethod.Cash || 0) - s.changeBack;
    if (dep > 0 && s.depMethod !== EXCHANGE) { const m = s.depMethod || "Cash"; r.byMethod[m] = (r.byMethod[m] || 0) + dep; }
    for (const it of s.items || []) {
      r.units += +it.qty;
      if (it.consign) { r.consign += it.qty * consignShare(it.price); r.consignSales += it.qty * it.price; }
      const k = lineKey(it); const e = r.byProduct.get(k) || {pid: it.pid, name: it.name, qty: 0, sales: 0, profit: 0};
      e.qty += +it.qty; e.sales += it.qty * it.price; e.profit += it.qty * (it.price - (it.cost || 0)); r.byProduct.set(k, e);
    }
  }
  for (const rt of d.returns) if (inR(rt.date)) {
    r.returns = (r.returns || 0) + (+rt.value || 0); r.sales -= +rt.value || 0; if (rt.restock) r.cogs -= rt.costBack || 0;
    if (ACCTS.includes(rt.method) && +rt.refund > 0) r.byMethod[rt.method] = (r.byMethod[rt.method] || 0) - rt.refund;
    const sale = d.allSales.find(x => x.id === rt.saleId);
    for (const it of rt.items || []) { const si = (sale?.items || []).find(x => x.pid === it.pid && (x.v || "") === (it.v || "")); const ratio = paidRatio(sale, si);
      if (si?.consign) { const back = it.qty * consignShare(si.price); r.consign -= back; r.cogs -= back; r.consignSales -= it.qty * si.price; } // refunded: its owner is no longer owed, restocked or not
      const e = r.byProduct.get(si ? lineKey(si) : it.pid); if (!e) continue;
      r.units -= +it.qty; e.qty -= +it.qty; e.sales -= it.qty * it.price * ratio; e.profit -= it.qty * (it.price * ratio - (+si?.cost || 0)); }
  }
  for (const p of d.payments) if (inR(p.date)) { r.collected += +p.amount || 0; const m = p.method || "Cash"; r.byMethod[m] = (r.byMethod[m] || 0) + +p.amount; }
  for (const e of d.expenses) if (inR(e.date)) { r.expenses += +e.amount || 0; r.expByCat[e.category || "Other"] = (r.expByCat[e.category || "Other"] || 0) + +e.amount; }
  r.consign = r2(r.consign); r.consignSales = r2(r.consignSales);
  r.gross = r2(r.sales - r.cogs - r.freebies);
  r.net = r2(r.gross - r.expenses);
  r.margin = r.sales ? r.gross / r.sales * 100 : 0;
  r.moneyIn = r2(Object.values(r.byMethod).reduce((a, b) => a + b, 0));
  r.top = [...r.byProduct.values()].filter(e => e.qty > 0).sort((a, b) => b.sales - a.sales);
  return r;
}

/* 15-day periods counted from the shop's first sale (day 1). k = how many periods before the one holding `date`; n = its number, from 1 */
const dayNo = d => { const [y, m, dd] = d.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, dd) / 864e5); };
const dayStr = n => new Date(n * 864e5).toISOString().slice(0, 10);
function period(date, k = 0) {
  const start = dayNo(derive().day1), n = Math.floor((dayNo(date) - start) / 15) - k;
  return {from: dayStr(start + n * 15), to: dayStr(start + n * 15 + 14), n: n + 1};
}
/* every 15-day period that starts inside [from, to] and has begun */
function periodsIn(from, to) {
  const out = [], end = to && to < today() ? to : today();
  for (let h = period(from && from > derive().day1 ? from : derive().day1); h.from <= end; h = period(h.from, -1)) if (!from || h.from >= from) out.push(h);
  return out;
}
/* owner's profit report: report() plus staff pay earned but not paid yet (it's an expense from the day it's earned), the commission,
   and the things that would make the profit look too high */
function profit(from, to) {
  const d = derive(), r = report(from, to), inR = x => (!from || x >= from) && (!to || x <= to);
  r.staff = {salary: 0, comm: 0, owed: 0};
  for (const h of periodsIn(from, to)) { const p = staffPay(h); r.staff.salary = r2(r.staff.salary + p.salary); r.staff.comm = r2(r.staff.comm + p.comm); r.staff.owed = r2(r.staff.owed + p.owed); }
  r.expenses = r2(r.expenses + r.staff.owed); r.net = r2(r.gross - r.expenses);
  r.staffPaid = r2(d.expenses.filter(e => e.payFor && inR(e.date)).reduce((t, e) => t + (+e.amount || 0), 0));
  r.looseSalaries = r2(d.expenses.filter(e => e.category === "Salaries" && !e.payFor && inR(e.date)).reduce((t, e) => t + (+e.amount || 0), 0));
  r.rate = d.commission; r.commission = r2(Math.max(0, r.net) * r.rate / 100); r.after = r2(r.net - r.commission);
  r.noCost = new Set(d.sales.filter(s => inR(s.date)).flatMap(s => s.items || []).filter(i => !(+i.cost > 0)).map(i => i.name)).size;
  r.unpaid = r2(d.sales.filter(s => inR(s.date)).reduce((t, s) => t + Math.max(0, d.saleLeft.get(s.id) || 0), 0));
  r.overshort = r2(d.ledger.filter(m => m.group === "overshort" && inR(m.date)).reduce((t, m) => t + m.amt, 0));
  return r;
}

/* ---------- staff commission (owner only) ----------
   Either a percent of what the customer paid, by product type, or a share of each item's profit turned into a rounded peso amount so the
   pay slip never gives away the cost. Kept in one "cash" record because staff devices never receive those, as steps so a change leaves
   earlier 15-day periods as they were: [{from, on: "type" | "profit", rates: {type: %, "*": other types, K: consigned}, items: {pid: %}, pct: % of profit}].
   A step with "after" (a time on its first day) leaves that day's earlier sales on the old rates, for a change made after the period was paid. */
const COMM_TYPES = {Paddles: 3.5, "Pre-loved": 3.5, Balls: 5, Accessories: 5, Bags: 2, Shoes: 1, "*": 2, K: 2}, THIN_RATE = 1;
// Dec 14 to 28 was paid on Dec 28 at 20% of profit; product types start with the first sale after that payment
const COMM_STEPS = [{from: "2026-12-14", on: "profit"}, {from: "2026-12-28", after: "2026-12-28T08:17:36.176Z", on: "type"}], COMM_SHARE_PCT = 20;
const DAILY_PAY = 340, DAY_OFF = 5; // DAY_OFF: Friday
// days worked, one owner-only record per 15 days: {days: {"YYYY-MM-DD": 1 | 0.5 | 0}}. Only the days the owner tapped are in it.
const payDays = from => derive().cashEntries.find(c => c.type === "paydays" && c.from === from)?.days || {};
async function savePayDays(from, days) { return put("cash", {type: "paydays", from, days, amount: 0, acct: "Cash", date: today(), at: new Date().toISOString()}, await uuidFrom("paydays:" + from)); }
// commission in pesos for one piece: rounded, so nobody can work back the exact cost from it
function shareAmount(price, cost, pct) {
  const v = (price - cost) * pct / 100; if (!(v > 0)) return 0;
  const step = v >= 200 ? 50 : v >= 50 ? 25 : v >= 10 ? 5 : 1; return Math.max(1, Math.round(v / step) * step);
}
const isConsigned = it => !!(it.consign || String(it.pid || "").startsWith("c:") );
function commission() {
  const d = derive(), saved = d.cashEntries.find(c => c.type === "staffcomm") || {}, steps = saved.steps || COMM_STEPS;
  const full = s => ({...s, on: s.on === "profit" ? "profit" : "type", pct: s.pct || COMM_SHARE_PCT, rates: {...COMM_TYPES, ...(s.rates || {})}, items: s.items || {}});
  // on: the day a sale counts; at: when it was made. Without "at", a step that starts partway through that day doesn't apply yet.
  const stepAt = (on, at) => {
    const o = [...steps].sort((a, b) => b.from.localeCompare(a.from) || (b.after || "").localeCompare(a.after || ""));
    return full(o.find(s => s.from < on || (s.from === on && (!s.after || Date.parse(at || "") > Date.parse(s.after)))) || o[o.length - 1] || COMM_STEPS[0]);
  };
  const typeOf = it => isConsigned(it) ? "K" : d.P.get(it.pid)?.category || "Other";
  const typeRate = (st, k) => st.rates[k] ?? st.rates["*"];
  // an item where the type's rate would take more than half of the profit earns THIN_RATE, unless the owner set its own rate
  const isThin = (st, k, price, cost) => k !== "K" && cost > 0 && typeRate(st, k) > THIN_RATE && price * typeRate(st, k) / 100 > (price - cost) / 2;
  // what one line earns under a step: a peso amount per piece, or a percent of the price. it: {pid, price, cost, consign}
  const ruleOf = (st, it) => {
    const k = typeOf(it), price = +it.price || 0, cost = +it.cost || 0;
    if (st.on === "profit" && k !== "K" && cost > 0) return {k: "S", each: shareAmount(price, cost, st.pct)};
    if (k !== "K" && st.items[it.pid] != null) return {k, pct: +st.items[it.pid], own: true};
    return isThin(st, k, price, cost) ? {k, pct: Math.min(THIN_RATE, typeRate(st, k)), thin: true} : {k, pct: typeRate(st, k)};
  };
  return {steps, stepAt, typeOf, typeRate, ruleOf, dayOff: saved.dayOff ?? DAY_OFF, showTo: saved.showTo || [], name: saved.name || "", daily: saved.daily == null ? DAILY_PAY : +saved.daily || 0};
}
async function saveCommission(change) {
  const id = await uuidFrom("staff-commission"), {daily, name, steps, dayOff, showTo} = {...(get(id)?.data || {}), ...change};
  return put("cash", {type: "staffcomm", ...(daily == null ? {} : {daily}), ...(name ? {name} : {}), ...(steps ? {steps} : {}), ...(dayOff == null ? {} : {dayOff}), ...(showTo ? {showTo} : {}), amount: 0, acct: "Cash", date: today(), at: new Date().toISOString()}, id);
}
/* the day each sale became fully paid ("" = still owed). Utang payments clear a customer's oldest sales first, same as the utang list */
function paidDates(d) {
  const out = new Map(), utangBack = s => (d.retBySale.get(s.id) || []).filter(rt => +rt.toUtang > 0);
  for (const s of d.sales) out.set(s.id, r2((+s.total || 0) - (+s.paid || 0)) > 0 ? "" : s.date);
  for (const c of d.customers) {
    const pays = [...c.payments].sort((a, b) => (a.date || "").localeCompare(b.date || "")); let need = 0;
    for (const s of [...c.sales].sort((a, b) => (a.at || a.date || "").localeCompare(b.at || b.date || ""))) {
      if (out.get(s.id)) continue;
      const back = utangBack(s), due = r2(s.total - (s.paid || 0) - back.reduce((t, rt) => t + +rt.toUtang, 0));
      let on = back.reduce((m, rt) => rt.date > m ? rt.date : m, s.date);
      if (due > 0) { need = r2(need + due); let got = 0, hit = ""; for (const p of pays) { got = r2(got + (+p.amount || 0)); if (got >= need) { hit = p.date; break; } } if (!hit) continue; if (hit > on) on = hit; }
      out.set(s.id, on);
    }
  }
  return out;
}
/* what the staff earned in commission in a date range (sales saved by the owner count only if the owner says so): a sale counts on the day it's fully paid, a return comes off on the day it came back */
function staffComm(from, to) {
  const d = derive(), C = commission(), paidOn = paidDates(d), inR = x => (!from || x >= from) && (!to || x <= to);
  const r = {groups: new Map(), people: new Map(), sales: 0, total: 0, waiting: 0, waitingSales: 0, lines: []};
  // on: the day the sale counts, which picks the rule. A discount lowers the commission by the same percent as the price.
  const lineOf = (s, it, qty, on) => {
    const ratio = paidRatio(s, it), sales = r2(qty * it.price * ratio), {k, pct, each} = C.ruleOf(C.stepAt(on, s.at), it);
    return {k, pct, sales, name: it.name + (it.v ? ` (${it.v})` : ""), qty, comm: k === "S" ? r2(each * qty * ratio) : r2(sales * pct / 100)};
  };
  const count = (s, l, sign, date) => {
    const key = `${l.k}|${l.pct ?? ""}`, g = r.groups.get(key) || {key, k: l.k, pct: l.pct, sales: 0, comm: 0}; r.groups.set(key, g);
    r.lines.push({date, key, k: l.k, name: l.name, qty: l.qty, sales: r2(sign * l.sales), comm: r2(sign * l.comm), back: sign < 0});
    const id = s.byId || s.by || "?", p = r.people.get(id) || {by: s.by || "Unknown", sales: 0, comm: 0}; r.people.set(id, p);
    for (const o of [g, p]) { o.sales = r2(o.sales + sign * l.sales); o.comm = r2(o.comm + sign * l.comm); }
    r.sales = r2(r.sales + sign * l.sales); r.total = r2(r.total + sign * l.comm);
  };
  for (const s of d.sales) {
    if (!s.byId || (s.byId === S.user?.id && !s.commStaff)) continue; // commStaff: the owner entered it but gives staff the commission
    const on = paidOn.get(s.id);
    for (const it of s.items || []) { const l = lineOf(s, it, +it.qty || 0, on || today());
      if (!on) { const l2 = lineOf(s, it, (+it.qty || 0) - d.returnedQty(s.id, it.pid, it.v), today()); r.waiting = r2(r.waiting + l2.comm); r.waitingSales = r2(r.waitingSales + l2.sales); }
      else if (inR(on)) count(s, l, 1, on); }
    if (on) for (const rt of d.retBySale.get(s.id) || []) if (inR(rt.date > on ? rt.date : on))
      for (const it of rt.items || []) { const si = (s.items || []).find(x => x.pid === it.pid && (x.v || "") === (it.v || "")); if (si) count(s, lineOf(s, si, +it.qty || 0, on), -1, rt.date > on ? rt.date : on); }
  }
  r.lines.sort((a, b) => a.date.localeCompare(b.date));
  // share of profit first, consigned last, types with the higher rate first in between
  const rank = g => g.k === "S" ? 0 : g.k === "K" ? 2 : 1;
  r.groups = [...r.groups.values()].sort((a, b) => rank(a) - rank(b) || a.k.localeCompare(b.k) || b.pct - a.pct);
  r.people = [...r.people.values()].filter(p => p.sales || p.comm).sort((a, b) => b.comm - a.comm);
  return r;
}

/* one row per staff member per day: first and last thing they saved in the app */
function attendance(from, to) {
  const d = derive(), days = new Map();
  for (const x of [...d.allSales, ...d.returns, ...d.closings, ...d.counts]) { const on = x.date || ""; if (!x.at || on < from || on > to || !x.byId || x.byId === S.user?.id) continue;
    const k = x.byId + "|" + on, t = Date.parse(x.at), r = days.get(k); if (!r) days.set(k, {byId: x.byId, by: x.by, date: on, first: t, last: t}); else { r.first = Math.min(r.first, t); r.last = Math.max(r.last, t); } }
  return [...days.values()].map(r => ({...r, hours: (r.last - r.first) / 36e5})).sort((a, b) => b.date.localeCompare(a.date) || a.by.localeCompare(b.by));
}
/* staff pay for one 15-day period: days worked x daily rate + commission, and how much of it is still owed.
   A day the owner tapped is what they set. Otherwise every day up to today counts as worked except the weekly
   day off (0 Sunday to 6 Saturday), and that one counts too if staff saved anything in the app that day. */
function staffPay(h) {
  const d = derive(), key = h.from + "|" + today(), cache = d.staffPays || (d.staffPays = new Map()); if (cache.has(key)) return cache.get(key);
  const C = commission(), r = staffComm(h.from, h.to), set = payDays(h.from), seen = new Set(attendance(h.from, h.to).map(x => x.date)), days = [];
  for (let n = dayNo(h.from); n <= dayNo(h.to); n++) {
    const on = dayStr(n), wk = new Date(n * 864e5).getUTCDay(), later = on > today();
    const usual = seen.has(on) || (wk !== C.dayOff && !later);
    days.push({d: on, v: on in set ? +set[on] : usual ? 1 : 0, wd: "SMTWTFS"[wk], later});
  }
  const worked = days.reduce((t, x) => t + x.v, 0), salary = r2(worked * C.daily), comm = Math.max(0, r.total), total = r2(salary + comm);
  const paid = d.expenses.filter(e => e.payFor === h.from), paidSum = r2(paid.reduce((t, e) => t + (+e.amount || 0), 0));
  // a payment made after the 15 days ended settles them, even if the amount was rounded; one made earlier leaves what was earned since
  const settled = paid.some(e => (e.at ? today(new Date(e.at)) : e.date) > h.to);
  const out = {C, r, days, worked, salary, comm, total, paid, paidSum, owed: settled ? 0 : r2(Math.max(0, total - paidSum))};
  cache.set(key, out); return out;
}

/* ---------- rent and utilities the shop uses but doesn't pay (implicit expense, owner only) ----------
   Never touches cash, payables or net profit. Kept in one "cash" record (staff never receive those) as steps, so changing it
   for new periods leaves the earlier reports as they were: [{from, mode: "pct" of net profit | "fixed" per 15 days, value}] */
const implicitSteps = () => derive().cashEntries.find(c => c.type === "implicit")?.steps || [];
const implicitStep = h => implicitSteps().filter(s => s.from <= h.to).sort((a, b) => b.from.localeCompare(a.from))[0] || null;
const implicitOf = (step, net) => !step ? 0 : step.mode === "pct" ? r2(Math.max(0, net) * step.value / 100) : r2(step.value);
const implicit = (from, to) => r2(periodsIn(from, to).reduce((t, h) => t + implicitOf(implicitStep(h), profit(h.from, h.to).net), 0));
async function saveImplicit(from, mode, value) {
  const steps = [...implicitSteps().filter(s => s.from !== from), {from, mode, value}].sort((a, b) => a.from.localeCompare(b.from));
  return put("cash", {type: "implicit", steps, amount: 0, acct: "Cash", date: today(), at: new Date().toISOString()}, await uuidFrom("implicit-rent"));
}

/* ---------- financial statements (owner only) ----------
   Balance sheet as of now. Every line is worked out on its own, never as "whatever makes it balance", so `diff` shows
   when some record doesn't fit. Stock and equipment are at cost, equipment without depreciation. The rent value isn't in it. */
function balanceSheet() {
  const d = derive(), r = profit(null, null), sum = (...gs) => r2(d.ledger.filter(m => gs.includes(m.group)).reduce((t, m) => t + m.amt, 0));
  const plus = (list, f) => r2(list.reduce((t, x) => t + Math.max(0, f(x)), 0)), total = o => r2(Object.values(o).reduce((t, v) => t + v, 0));
  const stock = r2(d.inv.valueCost + d.inv.fCost), sold = r2(r.cogs - r.consign + r.freebies); // consigned items are never the shop's stock
  const assets = {cash: d.cashTotal, utang: d.utang, stock, equipment: r2(-sum("buildout")), ahead: plus(d.consignors, c => -c.due)};
  const owed = {consignors: d.consignDue, staff: r.staff.owed, deposits: d.deposits, credit: plus(d.customers, c => -c.owed)};
  // stock the owner supplied: everything on the shelves or already sold that wasn't paid from the shop's own money
  const equity = {cashIn: sum("opening", "capital"), stockIn: r2(stock + sold + sum("stock", "stockpay")), other: sum("other_in", "other_out"), overshort: sum("overshort"), draws: sum("draw"), profit: r.net};
  const t = {assets: total(assets), owed: total(owed), equity: total(equity)};
  return {assets, owed, equity, total: t, diff: r2(t.assets - t.owed - t.equity)};
}
/* money in and out of all accounts together, for a date range. Staff pay is saved with a date inside the days worked, so it goes by when it was really paid. */
function cashFlow(from, to) {
  const d = derive(), pay = new Set(d.expenses.filter(e => e.payFor && e.at).map(e => e.id));
  const on = m => m.kind === "expense" && pay.has(m.ref) ? today(new Date(m.t)) : m.date;
  const out = {start: 0, end: 0, by: {}};
  for (const m of d.ledger) { const x = on(m); if (to && x > to) continue; out.end += m.amt; if (from && x < from) { out.start += m.amt; continue; }
    const g = m.kind === "expense" && pay.has(m.ref) ? "staff" : m.group; out.by[g] = r2((out.by[g] || 0) + m.amt); }
  out.start = r2(out.start); out.end = r2(out.end); return out;
}

/* landed cost: spread shipping + other costs across a restock's items */
function landed(pu) {
  const items = pu.items || [];
  const extra = (+pu.shipping || 0) + (+pu.other || 0);
  const base = items.reduce((t, it) => t + (pu.alloc === "qty" ? +it.qty || 0 : (+it.qty || 0) * (+it.unit || 0)), 0);
  return items.map(it => {
    const w = pu.alloc === "qty" ? +it.qty || 0 : (+it.qty || 0) * (+it.unit || 0);
    const share = base ? extra * w / base : 0;
    const per = it.qty ? share / it.qty : 0;
    return {...it, extraPer: r2(per), landed: r2((+it.unit || 0) + per)};
  });
}

/* ---------- import from the old Pickle Jar app's backup file ---------- */
async function importOld(json) {
  const d = typeof json === "string" ? JSON.parse(json) : json;
  if (!d || !Array.isArray(d.products) || !Array.isArray(d.sales)) throw new Error("This doesn't look like a Pickle Jar backup file.");
  const out = []; const pid = {}; const pinfo = {};
  for (const p of d.products) {
    const id = await uuidFrom("product:" + p.id); pid[p.id] = id; pinfo[p.id] = p;
    const variants = (p.variants || []).map(v => ({name: v.name, color: v.color || ""}));
    out.push({kind: "product", id, data: {name: p.name || "", brand: p.brand || "", category: p.category || "", model: p.variant || "", sku: p.sku || "",
      cost: r2(p.cost), price: r2(p.price), low: +p.low || 0, notes: p.notes || "", photo: p.photo || "", variants}});
  }
  for (const o of d.orders || []) {
    out.push({kind: "purchase", id: await uuidFrom("order:" + o.id), data: {ref: o.name || "", supplier: o.supplier || "", date: o.orderDate || o.arriveDate || "",
      shipping: +o.ship || 0, other: +o.other || 0, alloc: o.alloc === "qty" ? "qty" : "value", notes: o.notes || "", status: o.finalized ? "received" : "draft",
      items: (o.items || []).filter(i => pid[i.pid]).map(i => ({pid: pid[i.pid], v: i.vname || "", qty: +i.qty || 0, unit: r2(i.unitCost), landed: r2(i.landed)}))}});
  }
  const name = pidOld => pinfo[pidOld] ? pinfo[pidOld].name + (pinfo[pidOld].variant ? " " + pinfo[pidOld].variant : "") : "Item";
  for (const s0 of d.sales) {
    // apply the old app's returns: take returned items off the sale; a fully returned sale becomes voided
    const s = {...s0, items: (s0.items || []).map(i => ({...i})), freebies: (s0.freebies || []).map(i => ({...i}))};
    let returned = false;
    for (const rt of s0.returns || []) for (const [arr, from] of [[s.items, rt.items || []], [s.freebies, rt.freebies || []]]) for (const ri of from) {
      const it = arr.find(i => i.pid === ri.pid && (i.vname || "") === (ri.vname || "")); if (it) { it.qty -= +ri.qty || 0; returned = true; }
    }
    s.items = s.items.filter(i => i.qty > 0); s.freebies = s.freebies.filter(i => i.qty > 0);
    const credit = /credit|unpaid/i.test(s.pay || "");
    const owes = r2(+s.balance || 0) > 0;
    const total = r2(s.revenue ?? ((s.items || []).reduce((t, i) => t + i.qty * i.price, 0) - (s.disc || 0)));
    out.push({kind: "sale", id: await uuidFrom("sale:" + s.id), data: {
      no: "OLD-" + s.id, date: s.date, at: (s.date || today()) + "T12:00:00", customer: (s.customer || "").trim() || (owes ? "No name (old sale #" + s.id + ")" : ""),
      items: (s.items || []).filter(i => pid[i.pid]).map(i => ({pid: pid[i.pid], v: i.vname || "", name: name(i.pid), qty: +i.qty, price: r2(i.price), cost: r2(i.cost)})),
      freebies: (s.freebies || []).filter(i => pid[i.pid]).map(i => ({pid: pid[i.pid], v: i.vname || "", name: name(i.pid), qty: +i.qty, cost: r2(i.cost)})),
      disc: r2(s.disc), total, cogs: r2(s.cogs), freebieCost: r2(s.freebieCost), method: s.paid > 0 ? (credit ? "Collected (old app)" : s.pay || "Cash") : "",
      paid: r2(s.paid), notes: s.notes || "", by: "Imported",
      voided: returned && !s.items.length, voidReason: returned && !s.items.length ? "Returned" + (s0.returns[0]?.date ? " " + s0.returns[0].date : "") : ""}});
  }
  for (const e of d.expenses || []) {
    out.push({kind: "expense", id: await uuidFrom("expense:" + e.id), data: {date: e.date || today(), amount: r2(e.amount ?? e.amt), category: e.category || e.cat || "Other",
      method: e.method || e.pay || "Cash", notes: e.notes || e.desc || e.name || ""}});
  }
  // work out stock from the imported history, then add one "opening balance" fix per product/variant so counts match the old app exactly
  const st = {};
  const addq = (p, v, q) => { const k = p + "|" + (v || ""); st[k] = (st[k] || 0) + q; };
  for (const r of out) {
    if (r.kind === "purchase" && r.data.status === "received") for (const it of r.data.items) addq(it.pid, it.v, it.qty);
    if (r.kind === "sale" && !r.data.voided) { for (const it of r.data.items) addq(it.pid, it.v, -it.qty); for (const it of r.data.freebies) addq(it.pid, it.v, -it.qty); }
  }
  for (const p of d.products) {
    const id = pid[p.id]; const targets = {};
    if (p.variants && p.variants.length) { targets[""] = 0; for (const v of p.variants) targets[v.name] = +v.stock || 0; }
    else targets[""] = +p.stock || 0;
    for (const k of Object.keys(st)) if (k.startsWith(id + "|")) { const v = k.slice(id.length + 1); if (!(v in targets)) targets[v] = 0; }
    for (const [v, want] of Object.entries(targets)) {
      const have = st[id + "|" + v] || 0; const diff = want - have;
      if (diff) out.push({kind: "adjust", id: await uuidFrom("fix:" + p.id + ":" + v), data: {pid: id, v, qty: diff, date: (d.sales.at(-1)?.date) || today(), reason: "Imported stock count", notes: "Matches the old app's count"}});
    }
  }
  if (d.settings && !get(SETTINGS_ID)) out.push({kind: "setting", id: SETTINGS_ID, data: {...DEFAULT_SETTINGS, minMargin: +d.settings.minMargin || DEFAULT_SETTINGS.minMargin}});
  await putMany(out);
  const count = k => out.filter(r => r.kind === k).length;
  return {products: count("product"), purchases: count("purchase"), sales: count("sale"), expenses: count("expense"), fixes: count("adjust")};
}

function backup() {
  return JSON.stringify({app: "pickle-jar-v2", exported: new Date().toISOString(),
    records: [...S.recs.values()].filter(r => !r.deleted).map(r => ({id: r.id, kind: r.kind, data: r.data}))}, null, 1);
}

window.PJ = {S, idb, supabaseApi, loadLocal, get, list, put, putMany, remove, syncNow, limited, isStore, deviceRecId, kick, pendingCount, onChange, derive, shareStockIns, sharePaySlips, report, profit, commission, saveCommission, payDays, savePayDays, staffComm, attendance, staffPay, periodsIn, implicit, implicitStep, implicitOf, saveImplicit, balanceSheet, cashFlow, period, landed,
  importOld, backup, uuid, uuidFrom, today, refusedList, REFUSED_KEY, r2, custKey, CONSIGN_CUT, consignShare, paidRatio, SETTINGS_ID, DEFAULT_SETTINGS, ACCTS, OWNER_CASH, MONEY, CASH_TYPES, EXCHANGE};
})();
