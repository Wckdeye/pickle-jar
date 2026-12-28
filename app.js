/* The Pickle Jar — shop app screens. */
(() => {
"use strict";
const PJ = window.PJ, S = PJ.S;
const VERSION = "4.7.1";

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const r2 = PJ.r2;
const peso = (n, sign) => {
  n = r2(n); const neg = n < 0; const a = Math.abs(n);
  const s = a.toLocaleString("en-PH", {minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2});
  return (neg ? "−" : sign && n > 0 ? "+" : "") + "₱" + s;
};
const num = v => { const n = parseFloat(String(v ?? "").replace(/[,₱\s]/g, "")); return isFinite(n) ? n : 0; };
const today = PJ.today;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fdate = d => { if (!d) return ""; const [y, m, dd] = d.slice(0, 10).split("-").map(Number); const t = today();
  if (d.slice(0, 10) === t) return "Today"; const yd = new Date(); yd.setDate(yd.getDate() - 1); if (d.slice(0, 10) === today(yd)) return "Yesterday";
  return `${MONTHS[m - 1]} ${dd}${y !== new Date().getFullYear() ? ", " + y : ""}`; };
const ftime = iso => { try { return new Date(iso).toLocaleTimeString("en-PH", {hour: "numeric", minute: "2-digit"}); } catch { return ""; } };
const monthLabel = ym => { const [y, m] = ym.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
const shiftMonth = (ym, k) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const lastDay = ym => { const [y, m] = ym.split("-").map(Number); return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };
const initials = s => String(s || "?").replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
const isOwner = () => S.member?.role === "owner";
const canTakePayments = () => isOwner() || !!PJ.derive().settings.staffPayments;
const pname = (p, v) => p ? p.name + (p.model ? " " + p.model : "") + (v ? " — " + v : "") : "Deleted item";
// name of a sale/cart line: a consigned item carries its own typed name, it isn't a product
const lineName = (D, i) => i.consign ? i.name : pname(D.P.get(i.pid), i.v);
const METHODS = ["Cash", "GCash", "Maya", "Bank transfer"];
const VCOLORS = ["#C5F03C", "#E7B65E", "#7FB2FF", "#FF8FB1", "#71E0A3", "#C59BFF", "#FF9F5A", "#5FD9E8"];
const pref = {get(k, d) { try { const v = localStorage.getItem("pj:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("pj:" + k, JSON.stringify(v)); } catch {} }};

const IC = {
  jar: '<path d="M7 3.5h10M8 3.5v2.2c0 .6-.4 1.1-.9 1.4C5.5 8 4.5 9.6 4.5 11.5V18a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-6.5c0-1.9-1-3.5-2.6-4.4-.5-.3-.9-.8-.9-1.4V3.5"/><circle cx="9.5" cy="13" r="1.6"/><circle cx="14.5" cy="15.5" r="1.6"/><circle cx="13.5" cy="11" r="1.1"/>',
  home: '<path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 7.5H6"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  hand: '<path d="M4 14.5h3.2l3.6 2.3c.7.4 1.6.2 2-.4.4-.6.3-1.4-.3-1.9L10 12.8"/><path d="M2.5 13v6.5M7.2 19l5.6 1.6c1 .3 2 .1 2.8-.5l5.6-4.4c.7-.5.8-1.5.2-2.2-.5-.6-1.4-.7-2.1-.3l-3.6 2.1"/><circle cx="15" cy="6.5" r="3.5"/><path d="M15 5v3"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="m9 5 7 7-7 7"/>',
  receipt: '<path d="M5.5 3h13v18l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5L5.5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  wallet: '<path d="M19.5 7.5V6a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3"/><path d="M20.5 9.5h-4a2.5 2.5 0 0 0 0 5h4z"/>',
  truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  upload: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M4 15v4.5h16V15"/>',
  download: '<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5M4 15v4.5h16V15"/>',
  out: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8S10.5 3.5 8 4.2C6 4.8 7 8 12 8zm0 0s1.5-4.5 4-3.8C18 4.8 17 8 12 8z"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.6M4 5v4h4M4 13a8 8 0 0 0 14.3 4.6M20 19v-4h-4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  printer: '<path d="M7 8V3.5h10V8M7 17H4.5V9.5A1.5 1.5 0 0 1 6 8h12a1.5 1.5 0 0 1 1.5 1.5V17H17"/><path d="M7 13.5h10v7H7z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>'
};
// small line icons per category, used on chips and on tiles without a photo
const CAT_IC = {
  paddle: '<path d="M8.5 2.5h7a3.5 3.5 0 0 1 3.5 3.5v5.5a5.5 5.5 0 0 1-5.5 5.5h-3A5.5 5.5 0 0 1 5 11.5V6a3.5 3.5 0 0 1 3.5-3.5z"/><path d="M10.5 17v4.5h3V17"/>',
  ball: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="9" r=".9"/><circle cx="14" cy="10" r=".9"/><circle cx="10" cy="14.5" r=".9"/><circle cx="15" cy="15" r=".9"/>',
  bag: '<rect x="4" y="8" width="16" height="12" rx="2.5"/><path d="M9 8V6a3 3 0 0 1 6 0v2M4 13h16"/>',
  shirt: '<path d="M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3c-.5 1.5-2 2.5-4 2.5S8.5 5.5 8 4z"/>',
  cap: '<path d="M4 15a8 8 0 0 1 16 0z"/><path d="M12 15h9"/><path d="M12 7v1"/>',
  shoe: '<path d="M3 16v-5l5 1 3-4 4 3 6 2v3z"/><path d="M3 18h18"/>',
  bottle: '<path d="M10 3h4v3l1.5 2v12h-7V8L10 6z"/><path d="M8.5 12h7"/>',
  car: '<path d="M4 15v-3l2-4h12l2 4v3z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  kit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5h8v2M3 12h18"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'
};
const catIcon = c => { c = String(c || "").toLowerCase();
  return /pre-?loved|second/.test(c) ? "loop" : /paddle/.test(c) ? "paddle" : /ball/.test(c) ? "ball" : /bag/.test(c) ? "bag" : /apparel|shirt|cloth|wear/.test(c) ? "shirt"
    : /cap|hat/.test(c) ? "cap" : /shoe/.test(c) ? "shoe" : /bottle/.test(c) ? "bottle" : /collect|diecast|toy/.test(c) ? "car" : /kit/.test(c) ? "kit" : /access|grip|tape/.test(c) ? "tag" : "box"; };
const cic = (c, size = 15) => `<svg class="ic" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-hidden="true">${CAT_IC[catIcon(c)]}</svg>`;
const tileBadge = (p, D) => /pre-?loved/i.test(p.category || "") ? `<span class="tbadge">Pre-loved</span>` : D.isKit(p) ? `<span class="tbadge kit">Kit</span>` : "";
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ""}</svg>`;

function toast(msg, bad) {
  $$(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast" + (bad ? " bad" : ""); t.textContent = msg; t.setAttribute("role", "status");
  document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4200 : 2400);
}

/* ================= UI state ================= */
const U = {
  tab: pref.get("tab", "home"), sub: null, period: "today",
  sellQ: "", sellCat: "", stockQ: "", stockF: "all", utQ: "", utPaid: false,
  histQ: "", histMonth: today().slice(0, 7), expMonth: today().slice(0, 7), cntQ: "", counts: pref.get("counts", {}), newItems: pref.get("newItems", []), preAll: false, cashMonth: today().slice(0, 7),
  cart: pref.get("cart", null) || newCart(), offline: false
};
function newCart() { return {items: [], freebies: [], customer: "", phone: "", tendered: "", open: {}, disc: "", method: "Cash", split: null, paid: "", credit: false, notes: "", deposit: 0, depMethod: "", preorder: ""}; }
const saveCart = () => pref.set("cart", U.cart);

/* ================= sheets ================= */
let sheetClose = null;
function openSheet(title, body, mount, {wide} = {}) {
  closeSheet(true);
  const scrim = document.createElement("div"); scrim.className = "scrim";
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div>
    <div class="sh"><h2>${esc(title)}</h2><button class="x" data-x aria-label="Close">${ic("x")}</button></div><div class="sb">${body}</div></div>`;
  document.body.appendChild(scrim); document.body.style.overflow = "hidden";
  const sheet = $(".sheet", scrim);
  scrim.addEventListener("click", e => { if (e.target === scrim || e.target.closest("[data-x]")) closeSheet(); });
  sheetClose = () => { scrim.remove(); document.body.style.overflow = ""; };
  if (mount) mount($(".sb", sheet), sheet);
  if (!history.state?.sheet) history.pushState({sheet: 1}, "");
  return sheet;
}
let ignorePop = false;
function closeSheet(silent) {
  if (!sheetClose) return;
  const f = sheetClose; sheetClose = null; f();
  if (!silent) { if (history.state?.sheet) { ignorePop = true; history.back(); } }
  else setTimeout(() => { if (!sheetClose && history.state?.sheet) { ignorePop = true; history.back(); } }, 0);
}
window.addEventListener("popstate", () => {
  if (ignorePop) { ignorePop = false; return; }
  if (sheetClose) { const f = sheetClose; sheetClose = null; f(); } else if (U.sub) { U.sub = null; render(); }
});
window.addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented) return; const cv = $(".custview"); if (cv) cv.remove(); else closeSheet(); });
function confirmSheet(title, msg, okLabel, onOk, danger) {
  openSheet(title, `<p class="note" style="font-size:14.5px;color:var(--ink)">${msg}</p><div class="btns" style="margin-top:16px">
    <button class="btn" data-x>Cancel</button><button class="btn ${danger ? "danger" : "primary"}" id="cf-ok">${esc(okLabel)}</button></div>`,
    b => { $("#cf-ok", b).onclick = async () => { closeSheet(); await onOk(); }; });
}
// keeps typing focus when part of the screen re-renders
function keepFocus(fn) {
  const a = document.activeElement; const id = a && a.id; const s = a && a.selectionStart, e = a && a.selectionEnd;
  fn();
  if (id) { const n = document.getElementById(id); if (n && n !== document.activeElement) { n.focus({preventScroll: true}); try { n.setSelectionRange(s, e); } catch {} } }
}

/* ================= boot & auth ================= */
const app = $("#app");
let booted = false;

async function boot() {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloaded && !saving) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
  }
  S.api = window.PJ_API || PJ.supabaseApi();
  await PJ.loadLocal().catch(() => {});
  const cached = await PJ.idb.get("me").catch(() => null);
  S.devId = await PJ.deviceRecId(deviceCode()).catch(() => null);
  const known = cached && ["owner", "staff"].includes(cached.role);
  const useCached = () => { S.user = {id: cached.user_id, email: cached.email}; S.member = cached; };
  const fast = known && PJ.isStore(); // store device: open from what's saved here, connect in the background
  if (fast) { useCached(); keepStorage(); }
  else {
    let session = null, failed = false;
    try { session = await PJ.limited(5000, () => S.api.session()); } catch { failed = true; }
    if (session) await enter(session.user, cached).catch(e => { U.authMsg = e.message; });
    else if (cached && (failed || navigator.onLine === false)) { useCached(); U.offline = true; }
    else if (known && PJ.pendingCount()) { useCached(); U.needSignIn = true; } // signed out by the server with unsent changes: keep them
  }
  if (S.member?.role === "staff") U.tab = "sell"; // staff phones open on the Sale screen
  booted = true; render();
  S.api.onAuth(async (ev, s) => {
    if (ev === "PASSWORD_RECOVERY") { if (s) await enter(s.user, cached).catch(e => { U.authMsg = e.message; }); render(); newPasswordSheet(); return; }
    if (ev === "SIGNED_IN" && s && !U.signing && (!S.user || S.user.id !== s.user.id)) { await enter(s.user, await PJ.idb.get("me").catch(() => null)).catch(e => { U.authMsg = e.message; }); render(); }
    // the sign-in ended without the person asking: never throw away what hasn't been sent
    if (ev === "SIGNED_OUT" && S.user && !U.signingOut) { if (PJ.pendingCount() || PJ.isStore() || U.offline) U.needSignIn = true; else await wipeLocal(); render(); }
  });
  let okAt = S.sync.last, wasStore = PJ.isStore();
  PJ.onChange(() => {
    if (S.sync.last !== okAt) { okAt = S.sync.last; if (okAt) { U.offline = false; U.needSignIn = false; if (!U.meChecked) refreshMe(); warmFonts(); warmPhotos(); PJ.shareStockIns().catch(() => {}); } }
    if (S.sync.last) slipsSoon();
    if (S.user && PJ.isStore() !== wasStore) { wasStore = !wasStore; toast(wasStore ? "Store device is on" : "Store device is off"); if (wasStore) keepStorage(); }
    if (booted) scheduleRender();
  });
  if (fast) connect();
  window.addEventListener("online", () => { U.offline = false; refreshMe(); PJ.syncNow({fresh: true}); });
  window.addEventListener("offline", () => render());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { refreshMe(); PJ.syncNow(); } });
  setInterval(() => { if (document.visibilityState === "visible" && S.user) { PJ.syncNow(); movePhotos().catch(() => {}); } }, 20000);
  S.onAuthLost = async () => { try { const s = await PJ.limited(10000, () => S.api.session()); if (!s && S.user && !U.needSignIn) { U.needSignIn = true; render(); } } catch {} };
}
// store device: check the sign-in and send in the background, after the app is already open
async function connect() {
  let s; try { s = await PJ.limited(20000, () => S.api.session()); } catch { return; } // no signal: the regular tries carry on
  if (!s) { U.needSignIn = true; return render(); }
  refreshMe(); PJ.syncNow();
}
// a short code that names this device, so the owner can pick it from their own phone
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function deviceCode() {
  let c = pref.get("device", "");
  if (!c) { c = [...crypto.getRandomValues(new Uint32Array(6))].map(n => CODE_CHARS[n % CODE_CHARS.length]).join(""); pref.set("device", c); }
  return c;
}
const showCode = c => c.slice(0, 3) + "-" + c.slice(3);
const keepStorage = () => { try { navigator.storage?.persist?.().catch(() => {}); } catch {} }; // ask the browser not to clear this device's saved sales
// save the font list too, so opening the app never waits for it on weak wifi
async function warmFonts() {
  const u = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]')?.href;
  if (!u || !window.caches || !navigator.serviceWorker?.controller) return;
  try { const c = await caches.open("pj-media"); if (await c.match(u, {ignoreVary: true})) return;
    const res = await PJ.limited(20000, signal => fetch(u, {mode: "cors", credentials: "omit", signal})); if (res.ok) await c.put(u, res); } catch {}
}
// store device: save product photos ahead of time so they show with no wifi
let warming = false;
async function warmPhotos() {
  if (warming || !PJ.isStore() || !window.caches || !navigator.serviceWorker?.controller) return; warming = true;
  try { const c = await caches.open("pj-media"); let n = 0;
    for (const r of PJ.list("product")) { const u = String(r.data.photo || ""); if (!u.startsWith("http") || await c.match(u, {ignoreVary: true})) continue;
      const res = await PJ.limited(20000, signal => fetch(u, {mode: "cors", credentials: "omit", signal})); if (res.ok) await c.put(u, res); if (++n >= 10) break; } }
  catch {} finally { warming = false; }
}
async function enter(user, cached) {
  const mine = cached && cached.user_id === user.id;
  if (cached && !mine && PJ.pendingCount()) { // another person's unsent changes are on this device: don't erase them
    U.signingOut = true; try { await S.api.signOut(); } finally { U.signingOut = false; }
    throw new Error(`This device still has unsent changes from ${cached.email}. Sign in with that account first so they can be sent.`);
  }
  S.user = user; U.offline = false; U.needSignIn = false; U.authMsg = "";
  let m = null;
  try { m = await PJ.limited(mine ? 5000 : 15000, () => S.api.me(user.id)); U.meChecked = true; }
  catch { if (!mine) { S.user = null; throw new Error("Couldn't reach the shop database. Check the internet, then try again."); } m = cached; }
  if (cached && cached.user_id !== user.id) { await PJ.idb.wipe(); await PJ.loadLocal(); }
  S.member = m || {user_id: user.id, email: user.email, role: "pending", name: ""};
  await PJ.idb.set("me", S.member).catch(() => {});
  if (["owner", "staff"].includes(S.member.role)) PJ.syncNow();
}
async function refreshMe() {
  if (!S.user || U.offline) return;
  try { const m = await PJ.limited(15000, () => S.api.me(S.user.id)); U.meChecked = true; if (m && S.user) { const changed = m.role !== S.member?.role; S.member = m; await PJ.idb.set("me", m); if (changed) { render(); if (["owner", "staff"].includes(m.role)) PJ.syncNow(); } } } catch {}
}
async function wipeLocal() { await PJ.idb.wipe().catch(() => {}); S.recs = new Map(); S.sync.last = 0; S.sync.state = "idle"; U.needSignIn = false; U.meChecked = false; S.user = null; S.member = null; U.cart = newCart(); saveCart();
  U.counts = {}; pref.set("counts", {}); U.newItems = []; pref.set("newItems", []); try { localStorage.removeItem(PJ.REFUSED_KEY); } catch {} PJ.loadLocal(); }
async function signOut() {
  const n = PJ.pendingCount();
  if (n && PJ.isStore() && !isOwner()) { sendSheet(); return toast("Send these first, then sign out", true); }
  const go = async () => { U.signingOut = true; try { await S.api.signOut(); await wipeLocal(); } finally { U.signingOut = false; } U.tab = "home"; U.sub = null; render(); };
  if (n) confirmSheet("Sign out?", `${n} change${n > 1 ? "s haven't" : " hasn't"} been sent to the shop database yet. Connect to the internet first, or they'll be lost.`, "Sign out anyway", go, true);
  else go();
}

function authScreen(mode = "in", msg = "") {
  document.body.className = "no-nav";
  app.innerHTML = `<div class="auth">
    <div class="logo">${ic("jar")}</div>
    <h1>The Pickle Jar</h1>
    <p class="tagline" style="margin:8px 0 18px">Sealed for better play</p>
    <p class="note" style="margin:0 0 22px">${mode === "up" ? "Create your account. The first account becomes the owner. Staff accounts wait for the owner to approve them." : mode === "reset" ? "We'll email you a link to set a new password." : "Sign in to sell, check stock and track utang."}</p>
    <form id="af">
      ${mode === "up" ? `<div class="field"><label for="a-name">Your name</label><input class="in-text" id="a-name" autocomplete="name" required></div>` : ""}
      <div class="field"><label for="a-email">Email</label><input class="in-text" id="a-email" type="email" autocomplete="email" inputmode="email" required></div>
      ${mode !== "reset" ? `<div class="field"><label for="a-pw">Password</label><input class="in-text" id="a-pw" type="password" autocomplete="${mode === "up" ? "new-password" : "current-password"}" minlength="6" required></div>` : ""}
      <div class="err" id="a-err" role="alert">${esc(msg)}</div>
      <button class="btn primary block" id="a-go" style="margin-top:8px">${mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
    </form>
    <div style="display:flex;justify-content:space-between;margin-top:14px">
      <button class="link" id="a-sw">${mode === "in" ? "Create an account" : "Back to sign in"}</button>
      ${mode === "in" ? `<button class="link" id="a-rs" style="color:var(--ink)">Forgot password?</button>` : ""}
    </div></div>`;
  $("#a-sw").onclick = () => authScreen(mode === "in" ? "up" : "in");
  if ($("#a-rs")) $("#a-rs").onclick = () => authScreen("reset");
  $("#af").onsubmit = async e => {
    e.preventDefault(); const err = $("#a-err"); const btn = $("#a-go"); err.textContent = ""; btn.disabled = true; U.signing = true;
    const email = $("#a-email").value.trim(), pw = $("#a-pw")?.value || "";
    try {
      if (mode === "reset") { await S.api.resetPassword(email); err.style.color = "var(--good)"; err.textContent = "Check your email for the reset link."; btn.disabled = false; return; }
      if (mode === "up") {
        const s = await S.api.signUp(email, pw, $("#a-name").value.trim());
        if (!s) { authScreen("in", ""); $("#a-email").value = email; const m = $("#a-err"); m.style.color = "var(--good)"; m.textContent = "Account created. Open the confirmation email we sent you, then sign in here."; return; }
        await enter(s.user, null);
      } else { const s = await S.api.signIn(email, pw); await enter(s.user, await PJ.idb.get("me").catch(() => null)); }
      render();
    } catch (ex) {
      btn.disabled = false;
      err.textContent = /Invalid login/i.test(ex.message) ? "Wrong email or password." : /not confirmed/i.test(ex.message) ? "Please confirm your email first (check your inbox), then sign in." :
        /fetch|network/i.test(ex.message) ? "No internet. You need internet to sign in the first time." : ex.message || "Something went wrong.";
    } finally { U.signing = false; }
  };
}
function newPasswordSheet() {
  openSheet("Set a new password", `<form id="np"><div class="field"><label for="np-pw">New password</label><input class="in-text" id="np-pw" type="password" minlength="6" autocomplete="new-password" required></div>
    <div class="err" id="np-err"></div><button class="btn primary block">Save password</button></form>`, b => {
    $("#np", b).onsubmit = async e => { e.preventDefault(); try { await S.api.updatePassword($("#np-pw", b).value); closeSheet(); toast("Password updated"); } catch (ex) { $("#np-err", b).textContent = ex.message; } };
  });
}
function pendingScreen() {
  document.body.className = "no-nav";
  const removed = S.member.role === "removed";
  app.innerHTML = `<div class="auth"><div class="logo">${ic("jar")}</div><h1 style="margin-bottom:10px">${removed ? "No access" : "Almost there"}</h1>
    <p class="note" style="font-size:14.5px">${removed ? "The owner has removed this account from the shop." : `Your account <b>${esc(S.member.email || S.user.email)}</b> is waiting for the owner to approve it. Ask the owner to open <b>More › Team</b> and tap Approve.`}</p>
    <div class="btns" style="margin-top:18px"><button class="btn" id="p-out">${ic("out")} Sign out</button>${removed ? "" : `<button class="btn primary" id="p-chk">${ic("sync")} Check again</button>`}</div></div>`;
  $("#p-out").onclick = signOut;
  if ($("#p-chk")) $("#p-chk").onclick = async () => { await refreshMe(); if (S.member.role === "pending") toast("Not approved yet"); };
}

/* ================= main render ================= */
let rq = false;
function scheduleRender() { if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; render(); }); }
function render() {
  if (!booted) return;
  if (!S.user) return authScreen("in", U.authMsg || "");
  if (!["owner", "staff"].includes(S.member?.role)) return pendingScreen();
  if (!isOwner() && ["expenses", "purchases", "team", "settings", "import", "consign", "cash", "profit", "accounts", "staffcomm", "attendance"].includes(U.sub)) U.sub = null;
  const D = PJ.derive();
  const tabs = [["home", "Home", "home"], ["stock", "Stock", "box"], ["sell", "Sell", "cart"], ["utang", "Utang", "hand"], ["more", "More", "more"]];
  const cartN = U.cart.items.reduce((t, i) => t + i.qty, 0);
  const onSell = U.tab === "sell" && !U.sub;
  document.body.className = `app s-${U.sub || U.tab}${onSell && cartN ? " has-cart" : ""}`;
  const y = window.scrollY, cpY = $("#cp-lines")?.scrollTop;
  keepFocus(() => {
    const off = U.offline || navigator.onLine === false || S.sync.state === "offline";
    app.innerHTML = `${header(D)}<main class="stack" id="main">${syncBanner()}${off && !PJ.isStore() && !U.needSignIn ? `<div class="offline">You're offline. Sales are saved on this device and will sync when the internet is back.</div>` : ""}${screen(D)}</main>
      ${onSell ? cartPanel(D) : ""}
      <nav class="tabs" aria-label="Main"><div class="in">${tabs.map(([k, l, i]) => `<button data-tab="${k}" class="${k === "sell" ? "sellbtn" : ""}" ${U.tab === k ? 'aria-current="page"' : ""}><span class="pill">${ic(i)}</span>${l}</button>`).join("")}</div></nav>`;
  });
  if (renderedTab === U.tab + (U.sub || "")) window.scrollTo(0, y); else window.scrollTo(0, 0);
  renderedTab = U.tab + (U.sub || "");
  bind(D);
  // the receipt list jumps to the newest line when one is added, otherwise it stays where it was
  const L = $("#cp-lines"); if (L) { L.scrollTop = cpY == null || U.cart.items.length > cpCount ? L.scrollHeight : cpY; cpCount = U.cart.items.length; }
}
let renderedTab = "", cpCount = 0;

function header(D) {
  const n = PJ.pendingCount(), st = S.sync; const off = U.offline || navigator.onLine === false || st.state === "offline";
  const store = PJ.isStore(), busy = st.busy && (!store || st.manual);
  const cls = busy ? "busy pending" : U.needSignIn ? "err" : off ? (n ? "pending" : "") : st.state === "err" ? "err" : n ? "pending" : st.state === "ok" ? "ok" : "";
  const txt = busy ? (store ? "Sending" : "Syncing") : U.needSignIn ? "Sign in again" : store ? (n ? `${n} to send` : st.last ? "Sent " + when(st.last) : "Not sent yet")
    : off ? (n ? `Offline · ${n} to send` : "Offline") : st.state === "err" ? "Sync issue" : n ? `${n} to send` : st.state === "ok" ? "Synced" : "Connecting";
  return `<header class="top"><div class="brand"><div class="jar">${ic("jar")}</div><div style="min-width:0"><h1>${esc(D.settings.shopName)}</h1><small>${esc(S.member.name || S.member.email || "")}, ${S.member.role}${store ? ", store device" : ""}</small></div></div>
    <button class="sync ${cls}" id="syncbtn" aria-label="Sync status: ${txt}"><i></i>${txt}</button></header>`;
}

/* ---- store device: what's unsent, Send now, and the owner's device list ---- */
const when = t => { const iso = new Date(t).toISOString(), d = today(new Date(t)); return d === today() ? ftime(iso) : fdate(d); };
function unsent() {
  let sales = 0, other = 0; for (const r of S.recs.values()) if (r._dirty) r.kind === "sale" ? sales++ : other++;
  const s = k => k === 1 ? "" : "s";
  return {n: sales + other, text: [sales && `${sales} sale${s(sales)}`, other && `${other} other change${s(other)}`].filter(Boolean).join(" and ")};
}
function syncBanner() {
  const u = unsent();
  if (U.needSignIn) return `<button class="offline act" data-act="signin">Sign in again to keep sending. ${u.n ? `${u.text} saved on this device.` : "You can keep selling."}</button>`;
  if (PJ.isStore() && u.n && S.sync.last && Date.now() - S.sync.last > 864e5) return `<button class="offline act" data-act="sync">${u.text} not sent. Last sent ${when(S.sync.last)}. Tap to send.</button>`;
  return "";
}
function signInSheet() {
  const email = S.user.email || S.member.email;
  openSheet("Sign in again", `<p class="note" style="margin-top:-6px">Everything on this device is still saved. Sign in as <b>${esc(email)}</b> to send it.</p>
    <form id="si"><div class="field"><label for="si-pw">Password</label><input class="in-text" id="si-pw" type="password" autocomplete="current-password" required></div>
    <div class="err" id="si-err" role="alert"></div><button class="btn primary block" id="si-go">Sign in</button></form>`, b => {
    $("#si", b).onsubmit = async e => { e.preventDefault(); const go = $("#si-go", b), err = $("#si-err", b); go.disabled = true; err.textContent = "";
      try { await PJ.limited(20000, () => S.api.signIn(email, $("#si-pw", b).value)); U.needSignIn = false; closeSheet(); render(); refreshMe(); PJ.syncNow({manual: true}); }
      catch (ex) { go.disabled = false; err.textContent = /Invalid login/i.test(ex.message) ? "Wrong password." : ex.slow || /fetch|network/i.test(ex.message) ? "No internet, or the signal is too weak. Try again." : ex.message; } };
  });
}
let sendPaint = null;
PJ.onChange(() => { if (sendPaint) sendPaint(); });
function sendSheet(title = "Send to the shop database") {
  let going = false, tried = false;
  openSheet(title, `<div id="snd"></div>`, b => {
    const box = $("#snd", b);
    const send = async () => {
      going = tried = true; paint();
      for (let i = 0; i < 6 && box.isConnected; i++) { const before = PJ.pendingCount(); await PJ.syncNow({manual: true}); const left = PJ.pendingCount();
        if ((S.sync.state === "ok" && !left) || U.needSignIn || (navigator.onLine === false && left >= before)) break; }
      going = false; if (box.isConnected) paint();
    };
    const paint = sendPaint = () => {
      if (!box.isConnected) { sendPaint = null; return; }
      const u = unsent(), done = !u.n && S.sync.state === "ok" && !going;
      const html = `<div class="card" style="background:var(--surface-2)" role="status"><b style="font-size:17px">${going ? (u.n ? `Sending… ${u.n} left` : "Checking for updates…") : u.n ? `${u.text} to send` : "Everything is sent"}</b>
          <div class="note" style="margin-top:4px">${S.sync.last ? `Last sent ${when(S.sync.last)}.` : "Not sent from this device yet."}</div></div>
        ${U.needSignIn ? `<p class="note bad">Sign in again first. Nothing on this device is lost.</p>` : tried && !going && !done ? `<p class="note bad">Couldn't finish sending. ${u.n ? "What's left is still saved here." : ""} Move closer to the wifi or connect to a phone hotspot, then tap Send now again.</p>`
          : `<p class="note">${done ? "You can close the app now." : "Keep the app open until this says everything is sent."}</p>`}
        <button class="btn ${done ? "" : "primary"} block" id="snd-go" ${going ? "disabled" : ""}>${U.needSignIn ? "Sign in again" : going ? "Sending…" : done ? "Check again" : "Send now"}</button>`;
      if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
      $("#snd-go", box).onclick = () => U.needSignIn ? signInSheet() : send();
    };
    paint();
  });
}
const storeDevices = () => PJ.list("setting").filter(r => r.data.type === "device").sort((a, b) => (a.data.name || "").localeCompare(b.data.name || ""));
function devicesSheet() {
  const mine = deviceCode();
  openSheet("Store devices", `<div id="dv"></div>`, b => {
    const box = $("#dv", b);
    const save = async (code, name, store) => { await PJ.put("setting", {type: "device", code, name, store, by: S.member.name || S.member.email, at: new Date().toISOString()}, await PJ.deviceRecId(code)); };
    const paint = () => { const L = storeDevices(); const here = L.some(r => r.data.code === mine);
      box.innerHTML = `<p class="note" style="margin-top:-6px">A store device opens and sells without waiting for wifi. It sends in the background when the signal is good, and when someone taps Send now. Only you can change this list.</p>
        ${L.length ? `<div class="list">${L.map(r => `<div class="li"><span class="grow"><span class="t ell" style="display:block">${esc(r.data.name)}${r.data.code === mine ? " (this device)" : ""}</span><span class="s num">${showCode(r.data.code)}</span></span>
          <button class="btn ${r.data.store ? "primary" : ""}" role="switch" aria-checked="${!!r.data.store}" aria-label="Store device: ${esc(r.data.name)}" data-dvt="${r.id}" style="min-width:64px">${r.data.store ? "On" : "Off"}</button>
          <button class="x" data-dvx="${r.id}" aria-label="Remove ${esc(r.data.name)}">${ic("x")}</button></div>`).join("")}</div>` : ""}
        <div class="card" style="background:var(--surface-2);margin-top:12px"><b>Add a device</b><p class="note" style="margin:4px 0 10px">On that device, open More. The code is near the bottom.</p>
          <div class="field"><label for="dv-c">Device code</label><input class="in-text num" id="dv-c" placeholder="ABC-234" autocapitalize="characters" autocomplete="off" maxlength="9"></div>
          <div class="field"><label for="dv-n">Name</label><input class="in-text" id="dv-n" placeholder="Store tablet" maxlength="40"></div>
          <div class="err" id="dv-err" role="alert"></div><button class="btn primary block" id="dv-add">Turn on Store device</button>
          ${here ? "" : `<button class="btn block" id="dv-me" style="margin-top:8px">Use this device (${showCode(mine)})</button>`}</div>
        <p class="note">On or off reaches the device the next time it has internet. Until a store device sends, your phone won't show its sales, and both could sell the same last item.</p>`;
      $$("[data-dvt]", box).forEach(x => x.onclick = async () => { const d = PJ.get(x.dataset.dvt)?.data; if (d) { await save(d.code, d.name, !d.store); paint(); } });
      $$("[data-dvx]", box).forEach(x => x.onclick = () => { const d = PJ.get(x.dataset.dvx)?.data; if (d) confirmSheet("Remove this device?", `${esc(d.name)} goes back to normal mode the next time it has internet. Its sales are kept.`, "Remove", async () => { await PJ.remove(x.dataset.dvx); devicesSheet(); }); });
      if ($("#dv-me", box)) $("#dv-me", box).onclick = () => { $("#dv-c", box).value = showCode(mine); $("#dv-n", box).focus(); };
      $("#dv-add", box).onclick = async () => { const code = $("#dv-c", box).value.toUpperCase().replace(/[^A-Z0-9]/g, ""), name = $("#dv-n", box).value.trim() || "Store device";
        if (code.length !== 6 || [...code].some(c => !CODE_CHARS.includes(c))) return $("#dv-err", box).textContent = "Type the 6-character code exactly as the device shows it.";
        await save(code, name, true); toast(code === mine ? "This is now a store device" : `${name} is on. It switches when it next has internet.`); paint(); };
    };
    paint();
  });
}

function screen(D) {
  if (U.sub === "sales") return salesScreen(D);
  if (U.sub === "expenses") return expensesScreen(D);
  if (U.sub === "purchases") return purchasesScreen(D);
  if (U.sub === "team") return teamScreen();
  if (U.sub === "settings") return settingsScreen(D);
  if (U.sub === "import") return importScreen(D);
  if (U.sub === "consign") return consignScreen(D);
  if (U.sub === "preorders") return preordersScreen(D);
  if (U.sub === "count") return countScreen(D);
  if (U.sub === "cash") return cashScreen(D);
  if (U.sub === "profit") return profitScreen(D);
  if (U.sub === "accounts") return U.stmt ? statementScreen(D) : accountsScreen(D);
  if (U.sub === "staffcomm") return staffCommScreen(D);
  if (U.sub === "mypay") return myPayScreen();
  if (U.sub === "attendance") return attendanceScreen(D);
  if (U.sub === "tags") return tagsScreen(D);
  if (U.tab === "sell") return sellScreen(D);
  if (U.tab === "stock") return stockScreen(D);
  if (U.tab === "utang") return utangScreen(D);
  if (U.tab === "more") return moreScreen(D);
  return homeScreen(D);
}
const subHead = (title, extra = "") => `<div class="row" style="margin-top:2px"><button class="x" data-back aria-label="Back">${ic("back")}</button><h2 class="grow pt">${esc(title)}</h2>${extra}</div>`;

/* ================= home ================= */
const PERIODS = [["today", "Today"], ["week", "7 days"], ["month", "This month"], ["last", "Last month"], ["year", "This year"], ["all", "All time"]];
function periodRange(p) {
  const t = today(), d = new Date();
  if (p === "today") return [t, t];
  if (p === "week") { const s = new Date(); s.setDate(s.getDate() - 6); return [today(s), t]; }
  if (p === "month") return [t.slice(0, 8) + "01", t];
  if (p === "last") { const ym = shiftMonth(t.slice(0, 7), -1); return [ym + "-01", lastDay(ym)]; }
  if (p === "year") return [d.getFullYear() + "-01-01", t];
  return [null, null];
}
function homeScreen(D) {
  const own = isOwner();
  if (!D.products.length) return `<div class="card" style="padding:22px"><div class="eyebrow">Welcome</div><h2 style="font-size:24px;margin:6px 0 8px">Let's stock the shelves</h2>
    <p class="note" style="font-size:14px">${own ? "Add your products, then count what's on the shelves under More › Count stock. Snap a photo of each one as you go." : "Add what's on the shelves. It counts right away, and the owner checks it and adds the cost."}</p>
    <div class="btns" style="margin-top:14px">${own ? `<button class="btn primary" data-act="new-product">${ic("plus")} Add product</button>` : `<button class="btn primary" data-act="add-stock">${ic("plus")} Add stock</button>`}</div></div>`;
  return own ? ownerHome(D) : staffHome(D);
}
function needsYou(D) {
  const A = [];
  const pendAll = D.counts.filter(c => c.status === "pending");
  const added = pendAll.filter(c => c.live); const addN = added.reduce((t, c) => t + (c.newItems || []).length, 0);
  if (added.length) A.push({n: added.length, cls: "ok", t: `Stock added by staff — check it`, s: `${[...new Set(added.map(c => c.by))].join(", ")} · already in stock` + (addN ? ` · ${addN} new item${addN > 1 ? "s" : ""} need your cost` : ""), act: "review-counts"});
  const pendCounts = pendAll.filter(c => !c.live); const newN = pendCounts.reduce((t, c) => t + (c.newItems || []).length, 0);
  if (pendCounts.length) A.push({n: pendCounts.length, t: `Staff stock update${pendCounts.length > 1 ? "s" : ""} to approve`, s: pendCounts.map(c => c.by).join(", ") + (newN ? ` · ${newN} new item${newN > 1 ? "s" : ""} need your cost` : ""), act: "review-counts"});
  const sc = staffChecks(D); if (sc.length) A.push({n: sc.length, cls: sc.some(x => x.cls === "bad") ? "bad" : "", t: `Refunds, voids or discounts by staff`, s: sc.slice(0, 3).map(x => x.t).join(" · "), act: "review-prices"});
  const pendUt = D.sales.filter(s => s.utangApproval === "pending"); if (pendUt.length) A.push({n: pendUt.length, t: `Utang sale${pendUt.length > 1 ? "s" : ""} to approve`, s: pendUt.map(s => `${s.customer} ${peso(s.total - s.paid)}`).join(" · "), act: "review-utang"});
  const wk = today(new Date(Date.now() - 6 * 864e5)); const shorts = D.checks.filter(c => c.date >= wk && Object.values(c.diff || {}).reduce((a, b) => a + b, 0) < -0.004);
  if (shorts.length) A.push({n: shorts.length, cls: "bad", t: `Cash drawer short this week`, s: shorts.map(c => `${fdate(c.date)} ${peso(Object.values(c.diff).reduce((a, b) => a + b, 0))}`).join(" · "), go: "cash"});
  const arrived = D.preorders.filter(p => p.status === "arrived"); if (arrived.length) A.push({n: arrived.length, cls: "ok", t: "Pre-orders ready for pickup", s: arrived.map(p => p.customer).join(", "), go: "preorders"});
  { const h = PJ.period(today(), 1), pr = h.n > 0 && PJ.period(today(new Date(Date.now() - 3 * 864e5))).n === h.n ? PJ.profit(h.from, h.to) : null; // shown for the first 3 days after a period ends
    if (pr?.count) A.push({n: "%", cls: "ok", t: `Report ready: ${halfLabel(h)}`, s: `Net profit ${peso(pr.net)}${pr.rate ? ` · commission ${peso(pr.commission)}` : ""}`, act: "last-report"}); }
  const low = D.products.filter(p => !D.isKit(p) && D.stockOf(p.id) <= (+p.low || 0)); if (low.length) A.push({n: low.length, t: "Items running low", s: low.slice(0, 4).map(p => pname(p)).join(", ") + (low.length > 4 ? "…" : ""), stockf: "low"});
  if (D.consignDue > 0) A.push({n: "₱", t: `${peso(D.consignDue)} owed to consignors`, s: D.consignors.filter(c => c.due > 0).map(conName).join(", "), go: "consign"});
  if (!D.capital.hasOpening) A.push({n: "!", t: "Set your starting cash balances", s: "So the end-of-day count lines up", go: "cash"});
  return A;
}
function ownerHome(D) {
  const [f, t] = periodRange(U.period); const r = PJ.report(f, t); const A = needsYou(D);
  const closedToday = D.closings.find(c => c.type !== "count" && c.date === today());
  const h = PJ.period(today()), pr = PJ.profit(h.from, today());
  return `${refusedAlert()}<div class="home2"><div class="hc">
  <section class="hero">
    <div class="row"><h2 class="grow" style="font-size:20px">Sales</h2><select class="plain-sel" id="period" aria-label="Period">${PERIODS.map(([k, l]) => `<option value="${k}" ${U.period === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="big">${peso(r.sales)}</div>
    <div class="muted">${r.count} sale${r.count === 1 ? "" : "s"}, ${r.units} item${r.units === 1 ? "" : "s"}${r.returns ? `, ${peso(r.returns)} returned` : ""}</div>
    ${U.period === "today" ? goalBar(D, r.sales) : ""}
    <div class="kpis"><div><div class="eyebrow">Gross profit</div><div class="v">${peso(r.gross)}</div></div>
      <div><div class="eyebrow">Expenses</div><div class="v">${peso(r.expenses)}</div></div>
      <div><div class="eyebrow">Net</div><div class="v ${r.net < 0 ? "bad" : ""}">${peso(r.net)}</div></div></div>
    <div id="week">${weekBars()}</div>
  </section>
  ${A.length ? `<section class="card" style="padding-block:14px 4px"><div class="section-h" style="margin:0"><h2>Needs you</h2></div>${A.map(a => `<button class="alert" ${a.act ? `data-act="${a.act}"` : a.go ? `data-go="${a.go}"` : `data-stockf="${a.stockf}"`}><span class="dotn ${a.cls || ""}">${ic(NEED_IC[a.act || a.go] || "box")}</span><span class="grow"><span class="t" style="display:block;font-weight:700">${esc(a.t)}</span><span class="s ell" style="display:block">${esc(a.s)}</span></span>${+a.n ? `<span class="cntn">${a.n}</span>` : ""}${ic("chev")}</button>`).join("")}</section>` : ""}
  <section class="card latest"><div class="section-h"><h2>Latest sales</h2><button class="link" data-go="sales">All sales</button></div>
    ${D.allSales.length ? `<div class="list">${D.allSales.slice(0, 4).map(saleRow).join("")}</div>` : `<div class="empty">No sales yet.</div>`}</section></div><div class="hc">
  <section class="card money" aria-label="Money">
    <div class="mrow"><button data-go="cash"><span class="grow"><span class="t">Cash on hand</span><span class="s">${PJ.ACCTS.filter(a => D.balances[a]).map(a => `${ACCT_SHORT(a)} ${peso(D.balances[a])}`).join(", ") || "No balances yet"}</span></span><span class="num ${D.cashTotal < 0 ? "bad" : ""}">${peso(D.cashTotal)}</span></button></div>
    <div class="mrow"><button data-go="profit"><span class="grow"><span class="t">Net profit</span><span class="s">${halfLabel(h)}${pr.staff.owed ? `, after ${peso(pr.staff.owed)} unpaid staff pay` : ""}${pr.rate ? `, commission ${peso(pr.commission)}` : ""}</span></span><span class="num ${pr.net < 0 ? "bad" : ""}">${peso(pr.net)}</span></button></div>
    <div class="mrow"><button data-tab="utang"><span class="grow"><span class="t">Utang owed</span><span class="s">${(n => `${n} customer${n === 1 ? "" : "s"}`)(D.customers.filter(c => c.owed > 0.004).length)}</span></span><span class="num ${D.utang > 0 ? "warn" : ""}">${peso(D.utang)}</span></button></div>
    <div class="mrow"><button data-tab="stock"><span class="grow"><span class="t">Stock at cost</span><span class="s">${D.inv.units} units</span></span><span class="num">${peso(Math.round(D.inv.valueCost))}</span></button></div>
    <div style="padding:12px 0">${closedToday ? `<span class="badge ok">Day closed</span>` : `<button class="btn block" data-act="close-day">Close the day</button>`}</div>
  </section>
  ${r.top.length ? `<section class="card"><div class="section-h"><h2>Best sellers</h2></div><div class="list">
    ${r.top.slice(0, 3).map(e => { const p = D.P.get(e.pid); return `<div class="li">${thumb(p || {name: e.name})}<span class="grow"><span class="t ell" style="display:block">${esc(p ? pname(p) : e.name)}</span><span class="s">${e.qty} sold, ${peso(e.profit)} profit</span></span><span class="amt">${peso(e.sales)}</span></div>`; }).join("")}</div></section>` : ""}</div></div>`;
}
const NEED_IC = {"review-counts": "box", "review-prices": "receipt", "review-utang": "hand", cash: "wallet", preorders: "gift", "last-report": "receipt", consign: "hand"};
// last 7 days of sales. Tap a day to read it; today is the green one.
function weekBars() {
  const days = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); const d = today(x), r = PJ.report(d, d); return {d, v: Math.max(0, r.sales), n: r.count, w: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][x.getDay()]}; });
  const max = Math.max(1, ...days.map(x => x.v)), sel = days.find(x => x.d === U.weekDay);
  return `<div class="week" role="group" aria-label="Sales in the last 7 days">${days.map((x, i) => `<button class="${i === 6 ? "now" : ""}" data-wk="${x.d}" aria-pressed="${U.weekDay === x.d}" aria-label="${fdate(x.d)}: ${peso(x.v)}, ${x.n} sale${x.n === 1 ? "" : "s"}" title="${fdate(x.d)}: ${peso(x.v)}"><span class="col"><i style="height:${x.v ? Math.max(4, Math.round(x.v / max * 100)) : 0}%"></i></span>${x.w}</button>`).join("")}</div>
    <div class="weekcap" aria-live="polite">${sel ? `${fdate(sel.d)}: <b class="num">${peso(sel.v)}</b> from ${sel.n} sale${sel.n === 1 ? "" : "s"}` : `Last 7 days: <b class="num">${peso(days.reduce((t, x) => t + x.v, 0))}</b>`}</div>`;
}
function goalBar(D, sales) {
  const g = +D.settings.dailyGoal || 0; if (!g) return "";
  const pct = Math.min(100, Math.round(sales / g * 100));
  return `<div class="goalbar"><div class="bar"><i style="width:${pct}%"></i></div><b class="num">${pct}%</b> of today's ${peso(g)} goal</div>`;
}
function staffHome(D) {
  const t = today(); const r = PJ.report(t, t); const closedToday = D.closings.find(c => c.type !== "count" && c.date === t), lastCount = D.closings[0];
  const mine = D.allSales.filter(s => s.date === t).slice(0, 5);
  const arrived = D.preorders.filter(p => p.status === "arrived");
  const declined = D.sales.filter(s => s.utangApproval === "declined" && (D.saleLeft.get(s.id) || 0) > 0);
  const pendCount = D.counts.find(c => c.status === "pending" && !c.live && c.byId === S.user.id);
  return `${refusedAlert()}<div class="home2"><div class="hc">
  <div class="bigact"><button class="btn primary" data-tab="sell">${ic("cart")} New sale</button><button class="btn" data-act="add-stock">${ic("plus")} Add stock</button><button class="btn" data-go="count">${ic("box")} Count stock</button></div>
  <section class="hero"><h2 style="font-size:20px">Today</h2><div class="big">${peso(r.sales)}</div>
    <div class="muted">${r.count} sale${r.count === 1 ? "" : "s"}, ${r.units} item${r.units === 1 ? "" : "s"}</div>${goalBar(D, r.sales)}
    <div class="kpis">${PJ.ACCTS.slice(0, 3).map(a => `<div><div class="eyebrow">${ACCT_SHORT(a)}</div><div class="v">${peso(r.byMethod[a] || 0)}</div></div>`).join("")}</div></section>
  ${declined.length ? `<section class="card" style="border-color:var(--bad)"><b class="bad">Utang not approved — collect payment</b><div class="list">${declined.map(saleRow).join("")}</div></section>` : ""}
  ${arrived.length ? `<section class="card"><div class="section-h"><h2>Ready for pickup</h2><button class="link" data-go="preorders">Pre-orders</button></div><div class="list">${arrived.map(p => `<button class="li" data-pre="${p.id}"><span class="thumb" style="font-size:13px">${esc(initials(p.customer))}</span><span class="grow"><span class="t ell" style="display:block">${esc(p.customer)} · ${esc(p.item)}</span><span class="s">${p.deposit ? peso(p.deposit) + " deposit paid" : "No deposit"}</span></span>${ic("chev")}</button>`).join("")}</div></section>` : ""}
  </div><div class="hc">${pendCount ? `<div class="note" style="text-align:center">Your count from ${ftime(pendCount.at)} is waiting for the owner's approval.</div>` : ""}
  <section class="card"><div class="row"><span class="grow"><b>Cash drawer</b><div class="note">${closedToday ? `Day closed by ${esc(closedToday.by)} at ${ftime(closedToday.at)}` : "Count it any time, and close the day before going home."}</div></span>${closedToday ? `<span class="badge ok">Closed</span>` : ""}</div>
    ${lastCount ? `<div class="note" style="margin-top:6px">Last count: <b class="num">${peso(lastCount.counted?.Cash)}</b> by ${esc(lastCount.by || "")}, ${fdate(lastCount.date)} ${ftime(lastCount.at)}</div>` : ""}
    <div class="btns" style="margin-top:10px"><button class="btn" data-act="count-cash">${ic("wallet")} Count cash</button>${closedToday ? "" : `<button class="btn primary" data-act="close-day">Close the day</button>`}</div></section>
  <section class="card"><div class="section-h"><h2>Today's sales</h2><button class="link" data-go="sales">All</button></div>
    ${mine.length ? `<div class="list">${mine.map(saleRow).join("")}</div>` : `<div class="empty">No sales yet today.</div>`}</section></div></div>`;
}
// what staff did with money that the owner should see: price changes, discounts, voids, refunds
const byOther = r => r.byId && r.byId !== S.user?.id;
function staffChecks(D) {
  const out = [];
  for (const s of D.allSales) { if (!byOther(s) || s.ownerOk) continue;
    if (s.voided) { out.push({id: s.id, kind: "sale", t: `Voided sale #${s.no} · ${peso(s.total)}`, s: `${s.voidReason ? "“" + s.voidReason + "” · " : "No reason given · "}by ${s.voidedBy || s.by}`, at: s.voidedAt || s.at, cls: "bad"}); continue; }
    const pc = !s.priceSeen ? s.priceChanged || [] : []; const bits = [];
    if (pc.length) bits.push(pc.map(x => `${x.name} ${peso(x.from)} → ${peso(x.to)}`).join(", "));
    if (+s.disc > 0) bits.push(`${peso(s.disc)} discount`);
    if (bits.length) out.push({id: s.id, kind: "sale", t: `Sale #${s.no} · ${bits.join(" · ")}`, s: `${fdate(s.date)} · by ${s.by}${s.customer ? " · " + s.customer : ""}`, at: s.at, cls: "low"}); }
  for (const rt of D.returns) { if (!byOther(rt) || rt.ownerOk) continue;
    out.push({id: rt.id, kind: "return", t: `${rt.method === PJ.EXCHANGE ? "Exchange" : "Refund"} ${peso(rt.refund)} on #${rt.saleNo}`, s: `${(rt.items || []).map(i => i.qty + "× " + i.name).join(", ")}${rt.reason ? " · “" + rt.reason + "”" : ""} · by ${rt.by}`, at: rt.at, cls: "bad"}); }
  return out.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
}
function staffCheckSheet() {
  const list = staffChecks(PJ.derive());
  if (!list.length) return closeSheet(true);
  openSheet("Money moves by staff", `<p class="note" style="margin-top:-6px">Refunds, voids, discounts and price changes staff made. Tap OK once you've checked each one against the cash.</p>
    <div class="list">${list.map(x => `<div class="li" style="align-items:flex-start"><span class="dotn ${x.cls}" style="margin-top:2px">${x.kind === "return" ? "↩" : "₱"}</span><span class="grow"><span class="t" style="display:block">${esc(x.t)}</span>
      <span class="s" style="display:block">${esc(x.s)}</span></span>
      <span style="display:flex;flex-direction:column;gap:6px">${x.kind === "sale" ? `<button class="btn" data-cview="${x.id}" style="min-height:44px;padding:6px 12px">View</button>` : ""}<button class="btn" data-cok="${x.id}" style="min-height:44px;padding:6px 12px">OK</button></span></div>`).join("")}</div>
    ${list.length > 1 ? `<button class="btn block" id="cok-all" style="margin-top:12px">All checked</button>` : ""}`, b => {
    const ok = async ids => { const who = S.member.name || S.member.email, at = new Date().toISOString();
      await PJ.putMany(ids.map(id => { const rec = PJ.get(id); const data = {...rec.data, ownerOk: true, ownerOkBy: who, ownerOkAt: at}; if (rec.kind === "sale") data.priceSeen = true; return {kind: rec.kind, id, data}; })); staffCheckSheet(); };
    $$("[data-cok]", b).forEach(x => x.onclick = () => ok([x.dataset.cok]));
    $$("[data-cview]", b).forEach(x => x.onclick = () => { const s = PJ.derive().allSales.find(y => y.id === x.dataset.cview); if (s) receiptSheet(s); });
    if ($("#cok-all", b)) $("#cok-all", b).onclick = () => ok(list.map(x => x.id));
  });
}
// changes this device tried to save that the server refused (not allowed for this account)
function refusedSheet() {
  const list = PJ.refusedList();
  const KIND = {sale: "Sale", product: "Item", preorder: "Pre-order", return: "Return", payment: "Payment", count: "Count", adjust: "Stock change", customer: "Customer", closing: "Closing", expense: "Expense", setting: "Setting"};
  openSheet("Changes that didn't save", `<p class="note" style="margin-top:-6px">Your account isn't allowed to make these changes, so they were put back the way they were. Ask the owner if one of them is needed.</p>
    <div class="list">${list.map(x => `<div class="li"><span class="grow"><span class="t" style="display:block">${esc(KIND[x.kind] || x.kind)}${x.what ? " · " + esc(x.what) : ""}${x.deleted ? " (delete)" : ""}</span><span class="s">${fdate(x.at.slice(0, 10))} ${ftime(x.at)}</span></span></div>`).join("")}</div>
    <button class="btn primary block" id="rf-ok" style="margin-top:12px">OK, clear this list</button>`, b => {
    $("#rf-ok", b).onclick = () => { localStorage.removeItem(PJ.REFUSED_KEY); closeSheet(true); render(); };
  });
}
const refusedAlert = () => { const n = PJ.refusedList().length; return n ? `<button class="alert card" data-act="refused" style="margin-bottom:12px"><span class="dotn bad">${n}</span><span class="grow"><span class="t" style="display:block;font-weight:700">${n} change${n > 1 ? "s" : ""} didn't save</span><span class="s" style="display:block">Not allowed for this account — tap to see</span></span>${ic("chev")}</button>` : ""; };
function utangApprovalSheet() {
  const D = PJ.derive(); const list = D.sales.filter(s => s.utangApproval === "pending");
  if (!list.length) return toast("Nothing waiting");
  openSheet("Utang to approve", `<p class="note" style="margin-top:-6px">Staff sold these on utang. The items already left the shop; approving confirms you're OK with the credit.</p>
    <div class="list">${list.map(s => `<div class="li" style="align-items:flex-start"><span class="grow"><span class="t" style="display:block">${esc(s.customer)} · <span class="warn num">${peso(s.total - s.paid)}</span> on utang</span>
      <span class="s" style="display:block">#${esc(s.no)} · ${fdate(s.date)} · by ${esc(s.by)} · ${esc(s.items.map(i => i.qty + "× " + i.name).join(", "))}</span>
      <span class="btns" style="margin-top:8px"><button class="btn" data-ud="${s.id}">Decline</button><button class="btn primary" data-ua="${s.id}">Approve</button></span></span></div>`).join("")}</div>`, b => {
    const setA = async (id, v) => { const rec = PJ.get(id); await PJ.put("sale", {...rec.data, utangApproval: v, utangBy: S.member.name || S.member.email, utangAt: new Date().toISOString()}, id); toast(v === "approved" ? "Approved" : "Declined — staff will be asked to collect"); utangApprovalSheet(); };
    $$("[data-ua]", b).forEach(x => x.onclick = () => setA(x.dataset.ua, "approved"));
    $$("[data-ud]", b).forEach(x => x.onclick = () => setA(x.dataset.ud, "declined"));
  });
}
function countReviewSheet() {
  const D = PJ.derive(); const pend = D.counts.filter(c => c.status === "pending");
  if (!pend.length) return toast("No counts waiting");
  const c = pend[0];
  const diffs = c.lines.filter(l => l.counted !== l.expected); const same = c.lines.length - diffs.length; const NI = (c.newItems || []).map(n => ({...n}));
  const dlv = c.type === "delivery";
  if (c.live) return addedReviewSheet(c, pend.length);
  openSheet(`${dlv ? "Stock in" : "Count"} by ${c.by}`, `<p class="note" style="margin-top:-6px">${fdate(c.date)} at ${ftime(c.at)}${dlv ? "" : ` · ${c.lines.length} item${c.lines.length === 1 ? "" : "s"} counted · ${same} matched`}${c.note ? " · " + esc(c.note) : ""}</p>
    ${diffs.length ? `<div class="list">${diffs.map(l => { const p = D.P.get(l.pid); const d = l.counted - l.expected; return `<div class="li">${thumb(p)}<span class="grow"><span class="t ell" style="display:block;font-size:14px">${esc(pname(p, l.v))}</span><span class="s">${dlv ? `+${l.counted - l.expected} came in · had ${l.expected}` : `App said ${l.expected} · counted ${l.counted}`}</span></span><span class="amt ${d < 0 ? "bad" : "good"}">${d > 0 ? "+" : ""}${d}</span></div>`; }).join("")}</div>`
      : dlv ? "" : `<div class="empty">Every count matched the app. Approving just records it.</div>`}
    ${diffs.length && D.P ? `<p class="note">Approving adds ${diffs.length} stock adjustment${diffs.length === 1 ? "" : "s"}.${(() => { const m = diffs.reduce((t, l) => t + Math.min(0, l.counted - l.expected) * -(+D.P.get(l.pid)?.cost || 0), 0); return m > 0 ? ` Missing items cost about <b>${peso(m)}</b>.` : ""; })()}</p>` : ""}
    ${NI.length ? `<div class="section-h" style="margin-top:14px"><h2 style="font-size:15px">New items — add your cost</h2></div><div class="list">${NI.map((n, i) => `<div class="li" style="align-items:flex-start">${n.photo ? `<span class="thumb"><img src="${esc(n.photo)}" alt=""></span>` : `<span class="thumb">${esc(initials(n.name))}</span>`}<div class="grow"><div class="t" style="font-size:14.5px">${esc(n.name)} <span class="badge ok">${n.qty} ${dlv ? "came in" : "counted"}</span></div>
      <div class="two" style="margin-top:6px"><div class="field" style="margin:0"><label for="nc-${i}">Cost each</label><input class="in-text num" id="nc-${i}" data-nc="${i}" inputmode="decimal" placeholder="0"></div>
      <div class="field" style="margin:0"><label for="np-${i}">Selling price</label><input class="in-text num" id="np-${i}" data-np="${i}" inputmode="decimal" value="${esc(n.price)}"></div></div></div></div>`).join("")}</div>` : ""}
    <div class="err" id="cr-err"></div>
    <div class="btns" style="margin-top:12px"><button class="btn danger" id="cr-no">Reject</button><button class="btn primary" id="cr-ok">Approve</button></div>${pend.length > 1 ? `<p class="note" style="text-align:center">${pend.length - 1} more after this one</p>` : ""}`, b => {
    const done = async status => { const rec = PJ.get(c.id); const items = [{kind: "count", id: c.id, data: {...rec.data, status, reviewedBy: S.member.name || S.member.email, reviewedAt: new Date().toISOString()}}];
      if (status === "approved") items.push(...await createNewItems(NI.map((n, i) => ({...n, cost: num($("#nc-" + i, b).value), price: num($("#np-" + i, b).value) || n.price})), c.by, c.date));
      if (status === "approved") for (const l of diffs) items.push({kind: "adjust", id: PJ.uuid(), data: {pid: l.pid, v: l.v, qty: l.counted - l.expected, reason: dlv ? "Stock in" : "Stock count", notes: dlv ? `Received ${l.counted - l.expected} by ${c.by}${c.note ? " · " + c.note : ""}` : `Counted ${l.counted} by ${c.by}`, date: c.date, by: S.member.name || S.member.email}});
      await PJ.putMany(items); closeSheet(true); toast(status === "approved" ? `${dlv ? "Stock in" : "Count"} approved — stock updated` : `${dlv ? "Stock in" : "Count"} rejected`); if (PJ.derive().counts.some(x => x.status === "pending")) countReviewSheet(); };
    $("#cr-ok", b).onclick = () => { if (NI.some((n, i) => !num($("#nc-" + i, b).value)) && !$("#cr-ok", b).dataset.sure) { $("#cr-ok", b).dataset.sure = 1; return $("#cr-err", b).textContent = "Some new items have no cost yet. Tap Approve again to add them at ₱0 cost (you can fix it later)."; } done("approved"); };
    $("#cr-no", b).onclick = () => done("rejected");
  });
}
// staff stock-in that already counts: the owner checks it against the receipt/order, adds costs, or undoes it
function addedReviewSheet(c, left) {
  const D = PJ.derive(); const newIds = new Set((c.newItems || []).map(n => n.pid));
  // the stock-in pieces staff added (one per item and colour), each gets the owner's cost per piece = its FIFO batch cost
  const rows = PJ.list("adjust").filter(r => r.data.count === c.id && +r.data.qty > 0).map(r => ({adj: r.id, pid: r.data.pid, v: r.data.v || "", qty: +r.data.qty, isNew: newIds.has(r.data.pid)}));
  const lc = p => p ? (+p.lastUnit || +p.nextCost || +p.cost || 0) : 0;
  openSheet(`Stock added by ${c.by}`, `<p class="note" style="margin-top:-6px">${fdate(c.date)} at ${ftime(c.at)}${c.note ? " · " + esc(c.note) : ""}. This is already in stock. Check it against the receipt, then type what each piece cost you.</p>
    <div class="field"><label for="ar-sup">Supplier</label><input class="in-text" id="ar-sup" list="ar-sups" value="${esc(c.supplier || PJ.list("adjust").find(r => r.data.count === c.id && r.data.supplier)?.data.supplier || "")}" placeholder="optional"><datalist id="ar-sups">${[...new Set(D.purchases.map(x => x.supplier).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>
    <div class="list">${rows.map((r, i) => { const p = D.P.get(r.pid); return `<div class="li" style="align-items:flex-start">${thumb(p)}<div class="grow"><div class="t" style="font-size:14.5px">${esc(pname(p, r.v))} <span class="badge ok">+${r.qty}</span>${r.isNew ? ` <span class="badge">New</span>` : ""}</div>
      <div class="two" style="margin-top:6px"><div class="field" style="margin:0"><label for="ac-${i}">Cost each</label><input class="in-text num" id="ac-${i}" inputmode="decimal" placeholder="${r.isNew ? "0" : lc(p) || "0"}"></div>
      ${r.isNew ? `<div class="field" style="margin:0"><label for="ap-${i}">Selling price</label><input class="in-text num" id="ap-${i}" inputmode="decimal" value="${esc(p?.price ?? "")}"></div>` : `<div class="s" style="align-self:end;padding-bottom:12px">${lc(p) ? `Last cost ${peso(lc(p))}` : ""}</div>`}</div></div></div>`; }).join("")}</div>
    <div class="err" id="ar-err"></div>
    <div class="btns" style="margin-top:12px"><button class="btn danger" id="ar-undo">Undo it</button><button class="btn primary" id="ar-ok">Checked ✓</button></div>${left > 1 ? `<p class="note" style="text-align:center">${left - 1} more after this one</p>` : ""}`, b => {
    const who = S.member.name || S.member.email; const at = new Date().toISOString();
    const finish = async (items, status, msg) => { const rec = PJ.get(c.id); items.push({kind: "count", id: c.id, data: {...rec.data, status, reviewedBy: who, reviewedAt: at}});
      await PJ.putMany(items); closeSheet(true); toast(msg); if (PJ.derive().counts.some(x => x.status === "pending")) countReviewSheet(); };
    $("#ar-ok", b).onclick = async () => {
      const cost = i => r2(num($("#ac-" + i, b).value)); const D = PJ.derive();
      if (rows.some((r, i) => r.isNew && !cost(i)) && !$("#ar-ok", b).dataset.sure) { $("#ar-ok", b).dataset.sure = 1; return $("#ar-err", b).textContent = "Some new items have no cost yet. Tap Checked again to leave them at ₱0 (you can fix it later)."; }
      const items = []; const its = []; const sup = $("#ar-sup", b).value.trim();
      for (const [i, r] of rows.entries()) { const p = PJ.get(r.pid); if (!p) continue; const u = cost(i) || (r.isNew ? 0 : lc(D.P.get(r.pid)));
        if (r.isNew) { const price = r2(num($("#ap-" + i, b).value)); if (price && price !== +p.data.price) items.push({kind: "product", id: r.pid, data: {...p.data, price}}); }
        its.push({ref: r.adj, pid: r.pid, v: r.v, qty: r.qty, unit: u});
        if (cost(i)) { const prev = PJ.list("pcost").find(x => x.data.pid === r.pid);
          items.push({kind: "pcost", id: await PJ.uuidFrom("pcost:" + r.pid), data: {...(prev?.data || {}), pid: r.pid, cost: prev && !r.isNew ? +prev.data.cost || 0 : cost(i), lastUnit: cost(i)}}); if (r.isNew) items.push(...saleCostFix(r.pid, cost(i))); } }
      if (its.length) items.push({kind: "purchase", id: await PJ.uuidFrom("costs:" + c.id), data: {status: "costs", count: c.id, by: c.by, supplier: sup, date: c.date, items: its}});
      finish(items, "approved", "Checked — costs saved");
    };
    $("#ar-undo", b).onclick = () => {
      if (!$("#ar-undo", b).dataset.sure) { $("#ar-undo", b).dataset.sure = 1; return $("#ar-err", b).textContent = "Tap Undo it again to take these back out of stock."; }
      const items = rows.map(r => ({kind: "adjust", id: PJ.uuid(), data: {pid: r.pid, v: r.v, qty: -r.qty, reason: "Stock in undone", notes: `Undid stock added by ${c.by}`, date: today(), at: new Date().toISOString(), by: who}}));
      finish(items, "rejected", "Undone — taken back out of stock");
    };
  });
}
// a new item can sell before the owner adds its cost; once the cost is in, fix those sales' cost so profit is right
function saleCostFix(pid, cost) {
  const out = []; const sales = new Map(PJ.list("sale").map(r => [r.id, r.data]));
  for (const r of PJ.list("salecost")) { const s = sales.get(r.data.sale); if (!s) continue; const its = s.items || [], costs = [...(r.data.items || [])]; let hit = false;
    its.forEach((it, k) => { if (it.pid === pid && !it.parts && !+costs[k]) { costs[k] = cost; hit = true; } });
    if (hit) out.push({kind: "salecost", id: r.id, data: {...r.data, items: costs, cogs: r2(its.reduce((t, it, k) => t + (+costs[k] || 0) * (+it.qty || 0), 0))}}); }
  return out;
}
function saleRow(s) {
  const left = PJ.derive().saleLeft.get(s.id) || 0;
  const n = (s.items || []).reduce((t, i) => t + i.qty, 0);
  return `<button class="li" data-sale="${s.id}"><span class="thumb">${s.voided ? ic("x") : s.customer ? esc(initials(s.customer)) : ic("receipt")}</span>
    <span class="grow"><span class="t ell" style="display:block;${s.voided ? "text-decoration:line-through;opacity:.6" : ""}">${esc(s.customer || "Walk-in")}</span>
    <span class="s">${fdate(s.date)}${s.at && !s.no?.startsWith("OLD") ? " " + ftime(s.at) : ""} · ${n} item${n === 1 ? "" : "s"} · ${s.voided ? "Voided" : esc(left > 0 ? "Utang" : s.method || "Cash")}${s._dirty ? " · not sent yet" : ""}</span></span>
    <span class="right"><span class="amt" style="display:block">${peso(s.total)}</span>${left > 0 && !s.voided ? `<span class="badge owe">${peso(left)} due</span>` : ""}</span></button>`;
}
function thumb(p) {
  if (p && p.photo) return `<span class="thumb"><img src="${esc(p.photo)}" alt="" loading="lazy"></span>`;
  return `<span class="thumb">${p?.category ? cic(p.category, 20) : esc(initials(p?.brand || p?.name))}</span>`;
}

/* ================= sell ================= */
// a freebie item with a selling price (grip, edge tape) is sold on its own too; at ₱0 it is only given away
const sellable = p => !p.freebie || +p.price > 0;
function categories(D) { const s = new Set(D.products.filter(sellable).map(p => p.category).filter(Boolean)); return [...s].sort(); }
function sellScreen(D) {
  const cats = categories(D);
  return `${refusedAlert()}<div class="sellbar"><div class="row"><div class="search grow">${ic("search")}<input id="sell-q" type="search" placeholder="Search" value="${esc(U.sellQ)}" autocomplete="off" enterkeyhint="search"></div>
      <button class="btn" data-act="consign-sale">${ic("hand")} Consigned</button></div>
    ${cats.length > 1 ? `<div class="chips"><button class="chip" data-cat="" aria-pressed="${!U.sellCat}">All</button>${cats.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${U.sellCat === c}">${cic(c)}${esc(c)}</button>`).join("")}</div>` : ""}</div>
    <div id="sell-res">${sellResults(D)}</div>
    <p class="note" style="text-align:center;margin:0">Tap to add · hold<span class="w-only"> or right-click</span> for details</p>`;
}
function sellResults(D) {
  const q = U.sellQ.trim().toLowerCase();
  const items = D.products.filter(p => sellable(p) && (!U.sellCat || p.category === U.sellCat) && (!q || [p.name, p.brand, p.model, p.sku, p.category, ...(p.variants || []).map(v => v.name)].join(" ").toLowerCase().includes(q)));
  if (!D.products.length) return `<div class="empty">No products yet.${isOwner() ? ` <button class="link" data-act="new-product">Add one</button>` : ""}</div>`;
  if (!items.length) return `<div class="empty">Nothing matches “${esc(U.sellQ)}”. Someone else's item? Tap <b>Consigned</b>.</div>`;
  items.sort((a, b) => (D.stockOf(b.id) > 0) - (D.stockOf(a.id) > 0));
  return `<div class="pgrid">${items.map(p => {
    const q = D.stockOf(p.id); const inCart = U.cart.items.filter(i => i.pid === p.id).reduce((t, i) => t + i.qty, 0);
    return `<button class="pcard ${q <= 0 ? "out" : ""}" data-add="${p.id}" aria-label="Add ${esc(pname(p))}">${inCart ? `<span class="incart">${inCart}</span>` : ""}
      ${tileBadge(p, D)}<span class="img">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : `<span class="ph">${cic(p.category, 30)}<span>${esc(initials(p.brand || p.name))}</span></span>`}</span>
      <span class="nm">${esc(pname(p))}</span>
      ${(p.variants || []).length ? `<span class="vrow">${p.variants.map(v => { const vq = D.stockOf(p.id, v.name); return `<span class="vbtn${vq <= 0 ? " out" : ""}" role="button" tabindex="0" data-addv="${esc(v.name)}" aria-label="Add ${esc(v.name)}, ${vq} left"><i style="background:${esc(v.color || "var(--muted)")}"></i>${esc(v.name)} ${vq}</span>`; }).join("")}</span>` : ""}
      <span class="pbot"><span class="pr">${peso(p.price)}</span><span class="badge ${q <= 0 ? "out" : q <= (+p.low || 0) ? "low" : ""}">${q <= 0 ? "Out" : q + " left"}</span></span></button>`;
  }).join("")}</div>`;
}
function addToCart(pid, v, list = "items") {
  const D = PJ.derive(); const p = D.P.get(pid); if (!p) return;
  const arr = U.cart[list]; const line = arr.find(i => i.pid === pid && (i.v || "") === (v || ""));
  if (line) line.qty++; else arr.push(list === "items" ? {pid, v: v || "", qty: 1, price: +p.price || 0} : {pid, v: v || "", qty: 1});
  saveCart();
}
function pickVariant(p, cb, title) {
  const D = PJ.derive();
  openSheet(title || pname(p), `<p class="note" style="margin-top:-6px">Which one?</p><div class="list">${p.variants.map(v => { const q = D.stockOf(p.id, v.name);
    return `<button class="li" data-v="${esc(v.name)}"><span class="thumb" style="background:${esc(v.color || "var(--surface-2)")};color:#111">${esc(initials(v.name))}</span><span class="grow t">${esc(v.name)}</span><span class="badge ${q <= 0 ? "out" : ""}">${q <= 0 ? "Out" : q + " left"}</span></button>`; }).join("")}
    ${D.stockOf(p.id, "") > 0 ? `<button class="li" data-v=""><span class="thumb">?</span><span class="grow t">Not specified</span><span class="badge">${D.stockOf(p.id, "")} left</span></button>` : ""}</div>`,
    b => $$("[data-v]", b).forEach(x => x.onclick = () => { closeSheet(); cb(x.dataset.v); }));
}
function cartTotals(D) {
  const c = U.cart; let sub = 0, own = 0, cogs = 0, fc = 0;
  for (const i of c.items) { sub += i.qty * num(i.price); cogs += i.qty * (i.consign ? PJ.consignShare(num(i.price)) : +D.P.get(i.pid)?.cost || 0); if (!i.consign) own += i.qty * num(i.price); }
  for (const i of c.freebies) fc += i.qty * (+D.P.get(i.pid)?.cost || 0);
  const disc = Math.min(num(c.disc), own); // a discount never comes off a consigned item
  const total = r2(sub - disc);
  const dep = r2(Math.min(+c.deposit || 0, total)); const left = r2(total - dep);
  const paid = dep + (c.credit ? Math.min(num(c.paid), left) : left);
  return {sub: r2(sub), own: r2(own), disc: r2(disc), total, dep, paid: r2(paid), owe: r2(total - paid), cogs: r2(cogs), fc: r2(fc), profit: r2(total - cogs - fc)};
}
// running receipt on the Sell screen: pinned above the tabs on phones, a full column beside the products on wide screens
function cartPanel(D) {
  const c = U.cart, t = cartTotals(D), n = c.items.reduce((a, i) => a + i.qty, 0), fr = c.freebies.reduce((a, i) => a + i.qty, 0);
  return `<section class="cartpanel${n ? "" : " none"}" id="cartpanel" aria-label="Current sale"><h2 class="cp-h">Current sale</h2>
    <div class="cp-lines" id="cp-lines">${n ? "" : `<div class="empty cp-empty">${ic("cart")}<span>Tap a product to start a sale.</span></div>`}${c.items.map((i, k) => { const p = D.P.get(i.pid); const nm = esc(lineName(D, i)); return `<div class="cp-line">${thumb(p || i)}<span class="cp-q num">${i.qty}<i>×</i></span><span class="grow cp-nm">${nm}</span><span class="amt">${peso(i.qty * num(i.price))}</span><button class="cp-x" data-cpdec="${k}" aria-label="Remove one ${nm}">−</button><button class="cp-x cp-inc" data-cpinc="${k}" aria-label="Add one more ${nm}">+</button></div>`; }).join("")}
    ${fr ? `<div class="cp-line free muted"><span class="cp-q num">${fr}<i>×</i></span><span class="grow cp-nm">Freebie${fr > 1 ? "s" : ""}</span><span class="amt">₱0</span><span class="cp-x" aria-hidden="true"></span></div>` : ""}</div>
    ${n ? `<button class="cartbar" id="cartbar">${ic("cart")}<span class="grow" style="text-align:left">${n} item${n > 1 ? "s" : ""}${t.disc ? ` · ${peso(t.disc)} off` : ""} · Checkout</span><span class="amt">${peso(t.total)}</span></button>` : ""}</section>`;
}
// staff can't put more in a sale than what's in stock; says why and returns false
function canAddOne(D, p, v) {
  const vs = (p.variants || []).length; const has = vs ? D.stockOf(p.id, v) : D.stockOf(p.id);
  const inCart = U.cart.items.filter(i => i.pid === p.id && (!vs || (i.v || "") === (v || ""))).reduce((t, i) => t + i.qty, 0);
  if (isOwner() || D.isKit(p) || inCart < has) return true;
  buzz(30); toast(has <= 0 ? `${pname(p, v)} is out of stock — use Add stock if it just came in` : `Only ${has} of ${pname(p, v)} in stock`, true); return false;
}
const doneLabel = t => `${t.owe > 0 ? "Save with utang" : "Complete sale"} · ${peso(r2(t.total - t.dep))}`;
// the "sealed" moment: jar lid drops on, tick draws in
function sealed(total, utang) {
  return new Promise(res => {
    const el = document.createElement("div"); el.className = "sealfx"; el.setAttribute("role", "status");
    el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 16c-3 2-5 5-5 9v12a5 5 0 0 0 5 5h20a5 5 0 0 0 5-5V25c0-4-2-7-5-9"/><g class="lid"><rect x="12" y="7" width="24" height="7" rx="2"/></g><path class="tick" d="M17 29l5 5 9-10"/></svg>
      <b>${utang ? "Saved — utang" : "Sealed"}</b><span>${peso(total)}</span><small>Sealed for better play</small>`;
    document.body.appendChild(el); const done = () => { el.remove(); res(); }; el.onclick = done; setTimeout(done, 1100);
  });
}
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
function coTotals(t, c, own) {
  return `<span class="muted">Subtotal</span><span class="amt">${peso(t.sub)}</span>
        ${t.disc ? `<span class="muted">Discount</span><span class="amt">−${peso(t.disc)}</span>` : ""}
        <span class="grand">Total</span><span class="amt grand">${peso(t.total)}</span>
        ${t.dep ? `<span class="muted">${c.depMethod === PJ.EXCHANGE ? "Exchange credit" : "Deposit already paid"}</span><span class="amt">−${peso(t.dep)}</span>` : ""}
        ${+c.deposit > t.total ? `<span class="warn" style="font-weight:700">Credit left over — give back</span><span class="amt warn">${peso(+c.deposit - t.total)}</span>` : ""}
        <span class="muted">Paid now${t.paid - t.dep ? " · " + esc(c.method) : ""}</span><span class="amt">${peso(t.paid - t.dep)}</span>
        ${t.owe > 0 ? `<span class="warn" style="font-weight:700">Goes to utang</span><span class="amt warn">${peso(t.owe)}</span>` : ""}`;
}
function checkoutSheet() {
  const own = isOwner();
  openSheet("Checkout", `<div id="co"></div>`, b => {
    const co = $("#co", b);
    const draw = () => keepFocus(() => {
      const D = PJ.derive(); const c = U.cart; const t = cartTotals(D); delete c._override;
      const custs = D.customers.map(x => x.name); const known = D.customers.find(x => x.key === PJ.custKey(c.customer));
      const due = r2(t.total - t.dep); const ex = c.open || {};
      const showCust = ex.cust || c.credit || !!c.customer; const showDisc = ex.disc || !!num(c.disc); const showNote = ex.note || !!c.notes;
      const tender = num(c.tendered); const change = r2(tender - due);
      const quick = [...new Set([due, Math.ceil(due / 100) * 100, Math.ceil(due / 500) * 500, Math.ceil(due / 1000) * 1000].filter(v => v >= due && v > 0))].slice(0, 4);
      co.innerHTML = `
      <div class="row" style="margin:-8px 0 2px"><span class="grow note">${c.items.reduce((a, i) => a + i.qty, 0)} item${c.items.reduce((a, i) => a + i.qty, 0) === 1 ? "" : "s"}</span><button class="link" id="co-clear" style="color:var(--bad)">Clear sale</button></div>
      <div class="list">${c.items.map((i, k) => { const p = D.P.get(i.pid); const st = D.stockOf(i.pid, (p?.variants || []).length ? i.v : undefined);
        return `<div class="li co-line">${thumb(p || i)}<div class="grow"><div class="t co-nm">${esc(lineName(D, i))}</div>${i.consign ? `<div class="s">Consigned</div>` : ""}
          <div class="row" style="gap:6px;margin-top:4px"><span class="muted" style="font-size:13px">₱</span><input class="in-text num co-price" id="pr-${k}" data-price="${k}" inputmode="decimal" value="${esc(i.price)}" aria-label="Price">
          ${!i.consign && i.qty > st ? `<span class="badge out">${Math.max(0, st)} in stock</span>` : ""}</div></div>
          <div class="stepper big"><button data-dec="${k}" aria-label="Less">−</button><input class="cnt" data-qty="${k}" inputmode="numeric" value="${i.qty}" aria-label="How many"><button data-inc="${k}" aria-label="More">+</button></div></div>`; }).join("")}</div>
      ${c.freebies.length ? `<div class="list">${c.freebies.map((i, k) => { const p = D.P.get(i.pid); return `<div class="li co-line"><span class="thumb">${ic("gift")}</span><span class="grow"><span class="t">Free: ${esc(pname(p, i.v))}</span></span><div class="stepper big"><button data-fdec="${k}" aria-label="Less">−</button><span>${i.qty}</span><button data-finc="${k}" aria-label="More">+</button></div></div>`; }).join("")}</div>` : ""}
      <button class="link" id="co-more" style="margin:2px 0 6px">${ic("plus")} Add another item</button>
      <div class="chips co-extras">
        <button class="chip" id="x-free">${ic("gift")} Freebie</button>
        <button class="chip" id="x-cons">${ic("hand")} Consigned</button>
        <button class="chip" data-open="disc" aria-pressed="${showDisc}">Discount${num(c.disc) ? " · " + peso(num(c.disc)) : ""}</button>
        <button class="chip" data-open="cust" aria-pressed="${showCust}">Customer${c.customer ? " · " + esc(c.customer) : ""}</button>
        <button class="chip" data-open="note" aria-pressed="${showNote}">Note</button>
      </div>
      ${showDisc ? `<div class="field" style="margin-top:10px"><label for="co-disc">Discount (₱ off the total)</label><input class="in-text num" id="co-disc" inputmode="decimal" value="${esc(c.disc)}" placeholder="0">${c.items.some(i => i.consign) ? `<div class="note">Only comes off the shop's own items. For a consigned item, change its price above.</div>` : ""}</div>` : ""}
      ${showCust ? `<div class="field" style="margin-top:10px"><label for="co-cust">Customer <span id="co-cl">${c.credit ? '<span class="warn">(needed for utang)</span>' : "(optional)"}</span></label>
        <input class="in-text" id="co-cust" list="cust-list" value="${esc(c.customer)}" autocomplete="off" placeholder="Name"><datalist id="cust-list">${custs.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
        <div class="field" id="co-phw" ${c.customer.trim() && !known?.phone ? "" : "hidden"}><label for="co-ph">Phone ${c.credit ? '<span class="warn">(for utang reminders)</span>' : "(optional)"}</label><input class="in-text" id="co-ph" type="tel" inputmode="tel" value="${esc(c.phone || "")}" placeholder="09xx xxx xxxx"></div>` : ""}
      ${showNote ? `<div class="field" style="margin-top:10px"><label for="co-notes">Note</label><input class="in-text" id="co-notes" value="${esc(c.notes)}" placeholder="e.g. reserved, delivery"></div>` : ""}
      <div class="co-foot">
        <div class="row" style="align-items:flex-end"><div class="grow"><div class="eyebrow">Total${t.disc ? ` · ${peso(t.disc)} off` : ""}${t.dep ? ` · ${c.depMethod === PJ.EXCHANGE ? "credit" : "deposit"} ${peso(t.dep)}` : ""}</div>
          <div class="num co-due" id="co-total">${peso(due)}</div></div>
          <button class="btn" id="co-show" style="padding-inline:12px;font-size:14px">${ic("share")} Show customer</button></div>
        <div class="paygrid">${METHODS.map(m => `<button class="pay" data-method="${m}" aria-pressed="${!c.credit && c.method === m}">${m === "Bank transfer" ? "Bank" : m}</button>`).join("")}<button class="pay" data-split aria-pressed="${!c.credit && !!c.split}">Split</button><button class="pay utang" data-credit aria-pressed="${c.credit}">Utang</button></div>
        ${!c.credit && c.split ? (() => { const a2 = Math.min(r2(num(c.split.a2)), due); return `<div class="card" style="background:var(--surface-2);padding:12px;margin:4px 0 8px">
          <div class="lbl" style="margin-bottom:6px">Second way to pay</div>
          <div class="seg" style="margin-bottom:8px">${METHODS.filter(m => m !== c.method).map(m => `<button class="chip" data-sp2="${m}" aria-pressed="${c.split.m2 === m}">${m === "Bank transfer" ? "Bank" : m}</button>`).join("")}</div>
          <div class="field" style="margin:0"><label for="co-sp2">Amount by ${esc(c.split.m2 === "Bank transfer" ? "Bank" : c.split.m2)}</label><input class="in-text num" id="co-sp2" inputmode="decimal" value="${esc(c.split.a2)}" placeholder="0"></div>
          <div class="note" id="co-spn" style="margin-top:8px">${esc(c.method === "Bank transfer" ? "Bank" : c.method)} pays <b class="num">${peso(r2(due - a2))}</b> · ${esc(c.split.m2 === "Bank transfer" ? "Bank" : c.split.m2)} pays <b class="num">${peso(a2)}</b></div></div>`; })()
        : !c.credit && c.method === "Cash" ? `<div class="tender"><span class="note">Received</span>${quick.map(v => `<button class="chip" data-tend="${v}" aria-pressed="${tender === v}">${v === due ? "Exact" : peso(v)}</button>`).join("")}
          <input class="in-text num" id="co-tend" inputmode="decimal" placeholder="Other" aria-label="Other amount received" value="${c.tendered && !quick.includes(tender) ? esc(c.tendered) : ""}"></div>
          <div class="change ${c.tendered === "" ? "" : change < 0 ? "bad" : "good"}" id="co-change">${c.tendered === "" ? "Tap what the customer handed you" : change < 0 ? `Short by ${peso(-change)}` : `Change: <b class="num">${peso(change)}</b>`}</div>` : ""}
        ${c.credit ? `<div class="field" style="margin:10px 0 6px"><label for="co-paid">Down payment now (optional)</label><input class="in-text num" id="co-paid" inputmode="decimal" value="${esc(c.paid)}" placeholder="0"></div>
          <div class="seg" style="margin-bottom:6px">${METHODS.map(m => `<button class="chip" data-dpm="${m}" aria-pressed="${c.method === m}">${m === "Bank transfer" ? "Bank" : m}</button>`).join("")}</div>
          <div class="note" id="co-owe">${t.owe > 0 ? `<b class="warn">${peso(t.owe)}</b> goes on ${esc(c.customer || "the customer")}'s utang${own ? "" : " — sent to the owner for approval"}.` : ""}</div>` : ""}
        <div class="err" id="co-err" style="margin:6px 0"></div>
        <button class="btn primary block" id="co-done">${doneLabel(t)}</button>
      </div>`;
      wire();
    });
    const wire = () => {
      const c = U.cart; const set = (k, v) => { c[k] = v; saveCart(); };
      $$("[data-inc]", co).forEach(x => x.onclick = () => { c.items[+x.dataset.inc].qty++; saveCart(); buzz(); draw(); });
      $$("[data-dec]", co).forEach(x => x.onclick = () => { const k = +x.dataset.dec; if (--c.items[k].qty <= 0) c.items.splice(k, 1); saveCart(); if (!c.items.length) { closeSheet(); render(); } else draw(); });
      $$("[data-qty]", co).forEach(x => { x.onfocus = () => x.select();
        x.oninput = () => { const q = Math.round(num(x.value)); if (q > 0) { c.items[+x.dataset.qty].qty = q; saveCart(); upd(); } };
        x.onchange = () => { const k = +x.dataset.qty; const q = Math.round(num(x.value)); if (q > 0) c.items[k].qty = q; else c.items.splice(k, 1); saveCart(); if (!c.items.length) { closeSheet(); render(); } else draw(); }; });
      $$("[data-finc]", co).forEach(x => x.onclick = () => { c.freebies[+x.dataset.finc].qty++; saveCart(); draw(); });
      $$("[data-fdec]", co).forEach(x => x.onclick = () => { const k = +x.dataset.fdec; if (--c.freebies[k].qty <= 0) c.freebies.splice(k, 1); saveCart(); draw(); });
      $$("[data-price]", co).forEach(x => x.oninput = () => { c.items[+x.dataset.price].price = x.value; saveCart(); upd(); });
      $$("[data-open]", co).forEach(x => x.onclick = () => { c.open = {...(c.open || {}), [x.dataset.open]: !(c.open || {})[x.dataset.open]}; draw(); const f = $("#co-" + (x.dataset.open === "disc" ? "disc" : x.dataset.open === "cust" ? "cust" : "notes"), co); if (f) f.focus(); });
      $$("[data-method]", co).forEach(x => x.onclick = () => { c.method = x.dataset.method; c.credit = false; c.paid = ""; c.tendered = ""; if (c.split && c.split.m2 === c.method) c.split.m2 = METHODS.find(m => m !== c.method); saveCart(); draw(); });
      $("[data-split]", co).onclick = () => { c.credit = false; c.paid = ""; c.tendered = ""; c.split = c.split ? null : {m2: METHODS.find(m => m !== c.method), a2: ""}; saveCart(); draw(); const f = $("#co-sp2", co); if (f) f.focus(); };
      $$("[data-sp2]", co).forEach(x => x.onclick = () => { c.split.m2 = x.dataset.sp2; saveCart(); draw(); });
      const sp = $("#co-sp2", co); if (sp) sp.oninput = e => { c.split.a2 = e.target.value; saveCart(); upd(); };
      $("[data-credit]", co).onclick = () => { c.credit = true; c.split = null; c.paid = ""; c.tendered = ""; c.open = {...(c.open || {}), cust: true}; saveCart(); draw(); const f = $("#co-cust", co); if (f && !f.value) f.focus(); };
      $$("[data-dpm]", co).forEach(x => x.onclick = () => { set("method", x.dataset.dpm); draw(); });
      $$("[data-tend]", co).forEach(x => x.onclick = () => { set("tendered", x.dataset.tend); draw(); });
      const tf = $("#co-tend", co); if (tf) tf.oninput = e => { set("tendered", e.target.value); upd(); };
      const cf = $("#co-cust", co); if (cf) cf.oninput = e => { set("customer", e.target.value); const k = PJ.derive().customers.find(x => x.key === PJ.custKey(c.customer)); $("#co-phw", co).hidden = !c.customer.trim() || !!k?.phone; upd(); };
      const pf = $("#co-ph", co); if (pf) pf.oninput = e => set("phone", e.target.value);
      const df = $("#co-disc", co); if (df) df.oninput = e => { set("disc", e.target.value); upd(); };
      const pd = $("#co-paid", co); if (pd) pd.oninput = e => { set("paid", e.target.value); upd(); };
      const nf = $("#co-notes", co); if (nf) nf.oninput = e => set("notes", e.target.value);
      $("#co-clear", co).onclick = () => confirmSheet("Clear this sale?", "Everything in the cart is removed.", "Clear", () => { U.cart = newCart(); saveCart(); render(); }, true);
      $("#co-more", co).onclick = () => { closeSheet(); U.tab = "sell"; U.sub = null; render(); };
      $("#x-free", co).onclick = () => productPicker("Add a freebie", (pid, v) => { addToCart(pid, v, "freebies"); checkoutSheet(); }, () => checkoutSheet(), {noKits: true});
      $("#x-cons", co).onclick = () => consignSaleSheet("", () => checkoutSheet());
      $("#co-done", co).onclick = completeSale;
      $("#co-show", co).onclick = () => customerView();
    };
    // refresh just the numbers while typing (a full redraw would swallow the tap on the Complete button)
    const upd = () => {
      const D = PJ.derive(); const c = U.cart; const t = cartTotals(D); const due = r2(t.total - t.dep);
      $("#co-total", co).textContent = peso(due); $("#co-done", co).textContent = doneLabel(t);
      const ch = $("#co-change", co); if (ch) { const change = r2(num(c.tendered) - due); ch.className = "change " + (c.tendered === "" ? "" : change < 0 ? "bad" : "good");
        ch.innerHTML = c.tendered === "" ? "Tap what the customer handed you" : change < 0 ? `Short by ${peso(-change)}` : `Change: <b class="num">${peso(change)}</b>`; }
      const sn = $("#co-spn", co); if (sn && c.split) { const a2 = Math.min(r2(num(c.split.a2)), due); const L = m => m === "Bank transfer" ? "Bank" : m; sn.innerHTML = `${esc(L(c.method))} pays <b class="num">${peso(r2(due - a2))}</b> · ${esc(L(c.split.m2))} pays <b class="num">${peso(a2)}</b>`; }
      const ow = $("#co-owe", co); if (ow) ow.innerHTML = t.owe > 0 ? `<b class="warn">${peso(t.owe)}</b> goes on ${esc(c.customer || "the customer")}'s utang${isOwner() ? "" : " — sent to the owner for approval"}.` : "";
    };
    draw();
  });
}
// full-screen view to turn the phone around to the customer: total + QR for the chosen app
function customerView() {
  const D = PJ.derive(); const c = U.cart; const t = cartTotals(D); const due = r2(t.total - t.dep - (c.credit ? 0 : 0));
  const qrs = [["GCash", D.settings.gcashQR], ["Maya", D.settings.mayaQR]].filter(x => x[1]);
  const pick = qrs.find(x => x[0] === c.method) || qrs[0];
  const el = document.createElement("div"); el.className = "custview"; el.setAttribute("role", "dialog");
  const draw = q => { el.innerHTML = `<div class="cv-brand"><span class="jar">${ic("jar")}</span><span>${esc(D.settings.shopName)}</span></div>
    <div class="cv-items">${c.items.map(i => `${i.qty} × ${esc(lineName(D, i))}`).join("<br>")}</div>
    <div class="eyebrow">Total to pay</div><div class="cv-total num">${peso(c.credit ? r2(t.total - t.dep) : due)}</div>
    ${q ? `<div class="cv-qr"><img src="${esc(q[1])}" alt="${esc(q[0])} QR code"></div><div class="cv-tabs">${qrs.map(x => `<button class="chip" data-cvq="${x[0]}" aria-pressed="${x[0] === q[0]}">Pay with ${x[0]}</button>`).join("")}</div>`
      : `<p class="note" style="text-align:center">${isOwner() ? "Add your GCash and Maya QR codes in Settings to show them here." : "Cash, GCash, Maya or bank transfer."}</p>`}
    <small>Sealed for better play · tap anywhere to close</small>`;
    $$("[data-cvq]", el).forEach(b => b.onclick = e => { e.stopPropagation(); draw(qrs.find(x => x[0] === b.dataset.cvq)); }); };
  draw(pick); el.onclick = () => el.remove(); document.body.appendChild(el);
}
function productPicker(title, cb, onCancel, opts = {}) {
  const D = PJ.derive();
  const rows = q => D.products.filter(p => (!opts.noKits || !D.isKit(p)) && (!opts.onlyFreebies || p.freebie || p.category === "Accessories" || p.category === "Apparel") && (!q || pname(p).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (b.freebie ? 2 : b.category === "Accessories" ? 1 : 0) - (a.freebie ? 2 : a.category === "Accessories" ? 1 : 0))
    .map(p => `<button class="li" data-pick="${p.id}">${thumb(p)}<span class="grow"><span class="t ell" style="display:block">${esc(pname(p))}</span><span class="s">${esc(p.freebie ? "Freebie item" : p.category || "")}</span></span><span class="badge">${D.stockOf(p.id)} left</span></button>`).join("") || `<div class="empty">No match</div>`;
  openSheet(title, `<div class="search" style="margin-bottom:8px">${ic("search")}<input id="pk-q" placeholder="Search" autocomplete="off"></div><div class="list" id="pk-l">${rows("")}</div>`, b => {
    const wire = () => $$("[data-pick]", b).forEach(x => x.onclick = () => { const p = D.P.get(x.dataset.pick); closeSheet(true);
      if ((p.variants || []).length) pickVariant(p, v => cb(p.id, v)); else cb(p.id, ""); });
    $("#pk-q", b).oninput = e => { $("#pk-l", b).innerHTML = rows(e.target.value); wire(); };
    $("[data-x]", b.parentElement).onclick = () => { closeSheet(true); if (onCancel) onCancel(); };
    wire();
  });
}
// someone else's item sold for them: just a name and a price, it is never in stock. The shop's cut is fixed (PJ.CONSIGN_CUT).
function consignSaleSheet(name, after) {
  const own = isOwner(), names = PJ.derive().consignors.map(c => c.name).filter(Boolean).sort((a, b) => a.localeCompare(b));
  let who = names.length === 1 ? names[0] : null, adding = own && !names.length; // only one consignor: already picked
  openSheet("Consigned item", `<p class="note">Someone else's item we sell for them. It doesn't need to be in stock.</p>
    <div class="field"><label for="cs-n">Item name</label><input class="in-text" id="cs-n" value="${esc(name || "")}" autocomplete="off" placeholder="e.g. Used JOOLA paddle"></div>
    <div class="two"><div class="field"><label for="cs-p">Price each</label><input class="in-text num" id="cs-p" inputmode="decimal" placeholder="0"></div>
      <div class="field"><label for="cs-q">How many</label><input class="in-text num" id="cs-q" inputmode="numeric" value="1"></div></div>
    <div class="field"><span class="lbl">Who owns it</span><div class="seg" id="cs-os"></div></div>
    ${own ? `<div class="field" id="cs-nw" hidden><label for="cs-o">New consignor's name</label><input class="in-text" id="cs-o" autocomplete="off"></div>` : ""}
    ${own ? `<p class="note" id="cs-m"></p>` : ""}
    <div class="err" id="cs-e"></div><button class="btn primary block" id="cs-ok">Add to sale</button>`, b => {
    const price = () => r2(num($("#cs-p", b).value)), qty = () => Math.round(num($("#cs-q", b).value));
    const show = () => { if (own) $("#cs-m", b).innerHTML = consignSplit(price() * Math.max(1, qty())); };
    const drawWho = () => { $("#cs-os", b).innerHTML = names.map((n, k) => `<button class="chip" data-who="${k}" aria-pressed="${!adding && who === n}">${esc(n)}</button>`).join("")
        + (own ? `<button class="chip" data-whonew aria-pressed="${adding}">${ic("plus")} New person</button>` : `<button class="chip" data-whono aria-pressed="${who === ""}">Not sure</button>`);
      if (own) $("#cs-nw", b).hidden = !adding;
      $$("[data-who]", b).forEach(x => x.onclick = () => { who = names[+x.dataset.who]; adding = false; drawWho(); });
      if ($("[data-whonew]", b)) $("[data-whonew]", b).onclick = () => { adding = true; drawWho(); $("#cs-o", b).focus(); };
      if ($("[data-whono]", b)) $("[data-whono]", b).onclick = () => { who = ""; drawWho(); }; };
    drawWho(); show(); $("#cs-p", b).oninput = show; $("#cs-q", b).oninput = show;
    $("#cs-ok", b).onclick = async () => { const nm = $("#cs-n", b).value.trim(), err = $("#cs-e", b);
      if (!nm) return err.textContent = "Type the item's name.";
      if (price() <= 0) return err.textContent = "Type the price.";
      if (qty() < 1) return err.textContent = "How many are they buying?";
      if (adding) who = $("#cs-o", b).value.trim();
      if (who == null || (own && !who)) return err.textContent = adding ? "Type the new consignor's name." : "Tap who owns it.";
      const item = {pid: "c:" + PJ.uuid().slice(0, 13), v: "", name: nm, qty: qty(), price: price(), consign: true, consignor: who};
      if (adding) await saveConsignor(who);
      U.cart.items.push(item);
      saveCart(); buzz(); closeSheet(true); U.sellQ = ""; render(); if (after) after(); };
    if (after) $("[data-x]", b.parentElement).onclick = () => { closeSheet(true); after(); };
    setTimeout(() => $(name ? "#cs-p" : "#cs-n", b)?.focus(), 250);
  });
}
// the owner's list of consignors: "setting" records, which staff devices can read but only the owner can write
const saveConsignor = async name => PJ.put("setting", {type: "consignor", name, at: new Date().toISOString()}, await PJ.uuidFrom("consignor:" + PJ.custKey(name)));
function newConsignorSheet() {
  openSheet("Add consignor", `<p class="note">They show up as a choice when you or staff sell a consigned item.</p>
    <div class="field"><label for="nc-n">Name</label><input class="in-text" id="nc-n" autocomplete="off"></div>
    <div class="err" id="nc-e"></div><button class="btn primary block" id="nc-ok">Add consignor</button>`, b => {
    $("#nc-ok", b).onclick = async () => { const n = $("#nc-n", b).value.trim(); if (!n) return $("#nc-e", b).textContent = "Type their name.";
      if (PJ.derive().consignors.some(c => c.rec && c.key === PJ.custKey(n))) return $("#nc-e", b).textContent = "They're already on the list.";
      await saveConsignor(n); closeSheet(true); toast(`${n} added`); render(); };
    setTimeout(() => $("#nc-n", b)?.focus(), 250);
  });
}
const consignSplit = total => `Shop profit ${PJ.CONSIGN_CUT}%: <b class="gold">${peso(r2(total - PJ.consignShare(total)))}</b> · owner gets <b>${peso(PJ.consignShare(total))}</b>`;
const conName = c => c.name || "Owner not written";
let saving = false;
async function completeSale() {
  if (saving) return;
  const D = PJ.derive(); const c = U.cart; const t = cartTotals(D); const err = $("#co-err");
  if (!c.items.length) return;
  if (t.owe > 0 && !c.customer.trim()) { err.textContent = "Add the customer's name so we know who owes the balance."; const f = $("#co-cust"); if (f) f.focus(); return; }
  if (!c.credit && c.method === "Cash" && c.tendered !== "" && num(c.tendered) < r2(t.total - t.dep)) { err.textContent = "The cash received is less than the total."; return; }
  if (c.items.some(i => num(i.price) <= 0)) { err.textContent = "Every item needs a price."; return; }
  const due0 = r2(t.total - t.dep), a2 = !c.credit && c.split ? r2(num(c.split.a2)) : 0;
  if (!c.credit && c.split && (a2 <= 0 || a2 >= due0)) { err.textContent = `Type how much is paid by ${c.split.m2 === "Bank transfer" ? "Bank" : c.split.m2} (less than ${peso(due0)}), or tap Split again to turn it off.`; const f = $("#co-sp2"); if (f) f.focus(); return; }
  // stock check: how many of each product/variant this sale takes vs what's on hand
  const need = new Map(); const want = (pid, v, q) => { const p = D.P.get(pid); const k = pid + "|" + ((p?.variants || []).length ? v || "" : "*"); need.set(k, (need.get(k) || 0) + q); };
  for (const i of [...c.items, ...c.freebies]) { if (i.consign) continue; const p = D.P.get(i.pid); if (D.isKit(p)) for (const x of p.bundle) want(x.pid, x.v, i.qty * x.qty); else want(i.pid, i.v, i.qty); }
  const short = [...need].map(([k, q]) => { const [pid, v] = k.split("|"); const have = v === "*" ? D.stockOf(pid) : D.stockOf(pid, v); return {p: D.P.get(pid), v: v === "*" ? "" : v, q, have}; }).filter(x => x.q > x.have);
  if (short.length) {
    const what = short.map(x => `${pname(x.p, x.v)} (${Math.max(0, x.have)} in stock)`).join(", ");
    if (!isOwner()) { err.textContent = `Not enough stock: ${what}. Ask the owner to count it in first.`; return; }
    if (!c._override) { c._override = true; err.textContent = `Not enough stock: ${what}. Tap again to sell anyway (stock will go below zero).`; return; }
  }
  saving = true;
  try {
    const d = new Date(); const no = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const data = {
      no, date: today(), at: d.toISOString(), customer: c.customer.trim(),
      items: c.items.map(i => { if (i.consign) return {pid: i.pid, v: "", name: i.name, qty: i.qty, price: r2(num(i.price)), consign: true, consignor: i.consignor || ""};
        const p = D.P.get(i.pid); return {pid: i.pid, v: i.v || "", name: pname(p), qty: i.qty, price: r2(num(i.price)), cost: r2(+p?.cost || 0), ...(D.isKit(p) ? {parts: p.bundle.map(x => ({pid: x.pid, v: x.v || "", qty: x.qty}))} : {})}; }),
      freebies: c.freebies.map(i => { const p = D.P.get(i.pid); return {pid: i.pid, v: i.v || "", name: pname(p), qty: i.qty, cost: r2(+p?.cost || 0)}; }),
      disc: t.disc, total: t.total, cogs: t.cogs, freebieCost: t.fc, method: t.paid - t.dep > 0 ? c.method : "", paid: t.paid, notes: c.notes.trim(),
      ...(t.dep ? {deposit: t.dep, depMethod: c.depMethod || "Cash"} : {}), ...(c.preorder ? {preorder: c.preorder} : {}),
      ...(c.depMethod === PJ.EXCHANGE && +c.deposit > t.total ? {changeBack: r2(+c.deposit - t.total)} : {}),
      ...(a2 > 0 ? {split: [{method: c.method, amount: r2(due0 - a2)}, {method: c.split.m2, amount: a2}]} : {}),
      ...(!c.credit && !a2 && c.method === "Cash" && c.tendered !== "" ? {tendered: r2(num(c.tendered)), change: r2(num(c.tendered) - (t.total - t.dep))} : {}),
      ...(t.owe > 0 && !isOwner() ? {utangApproval: "pending"} : {}),
      ...(() => { if (isOwner()) return {}; const ch = c.items.map(i => { const p = D.P.get(i.pid); return p && !c.preorder && r2(num(i.price)) !== r2(+p.price || 0) ? {name: pname(p, i.v), from: r2(+p.price || 0), to: r2(num(i.price))} : null; }).filter(Boolean);
        return ch.length ? {priceChanged: ch} : {}; })(),
      by: S.member.name || S.member.email || "", byId: S.user.id, voided: false
    };
    const rec = await PJ.put("sale", data);
    if (data.customer) { const k = D.customers.find(x => x.key === PJ.custKey(data.customer)); const ph = (c.phone || "").trim();
      if (!k?.rec) await PJ.put("customer", {name: data.customer, phone: ph, at: new Date().toISOString(), by: S.member.name || S.member.email}, await PJ.uuidFrom("customer:" + PJ.custKey(data.customer)));
      else if (ph && !k.rec.phone) await PJ.put("customer", {...PJ.get(k.rec.id).data, phone: ph}, k.rec.id); }
    if (c.preorder) { const pr = PJ.get(c.preorder); if (pr) await PJ.put("preorder", {...pr.data, status: "done", saleId: rec.id, doneAt: today()}, c.preorder); }
    U.cart = newCart(); saveCart(); closeSheet(true); buzz([20, 40, 20]);
    render(); autoPrintReceipt({id: rec.id, ...data}); await sealed(data.total, t.owe > 0); receiptSheet({id: rec.id, ...data}, true);
  } finally { saving = false; }
}
function receiptText(s) {
  const D = PJ.derive(); const L = []; const left = D.saleLeft.get(s.id) ?? r2(s.total - s.paid);
  L.push(D.settings.shopName.toUpperCase(), `Receipt #${s.no}`, new Date(s.at || s.date).toLocaleString("en-PH", {dateStyle: "medium", timeStyle: s.no?.startsWith("OLD") ? undefined : "short"}));
  if (s.customer) L.push(`Customer: ${s.customer}`);
  L.push("------------------------------");
  for (const i of s.items) L.push(`${i.qty} × ${i.name}${i.v ? " (" + i.v + ")" : ""}`, `    ${peso(i.price)}${i.qty > 1 ? " each = " + peso(i.qty * i.price) : ""}`);
  for (const i of s.freebies || []) L.push(`FREE: ${i.qty} × ${i.name}${i.v ? " (" + i.v + ")" : ""}`);
  L.push("------------------------------");
  if (s.disc) L.push(`Discount: −${peso(s.disc)}`);
  L.push(`TOTAL: ${peso(s.total)}`);
  if (s.deposit) L.push(`${s.depMethod === PJ.EXCHANGE ? "Exchange credit" : "Deposit (pre-order)"}: ${peso(s.deposit)}`);
  if ((s.split || []).length) for (const x of s.split) L.push(`Paid (${x.method}): ${peso(x.amount)}`);
  else if (s.paid - (s.deposit || 0) > 0) L.push(`Paid${s.method ? " (" + s.method + ")" : ""}: ${peso(s.paid - (s.deposit || 0))}`);
  if (s.tendered) L.push(`Cash received: ${peso(s.tendered)}`, `Change: ${peso(s.change || 0)}`);
  for (const rt of D.retBySale.get(s.id) || []) { L.push("------------------------------", `RETURNED ${fdate(rt.date)}:`); for (const i of rt.items) L.push(`  ${i.qty} × ${i.name}${i.v ? " (" + i.v + ")" : ""}`);
    if (rt.toUtang) L.push(`  Off balance: ${peso(rt.toUtang)}`); if (rt.refund) L.push(`  ${rt.method === PJ.EXCHANGE ? "Exchange credit" : "Refunded (" + rt.method + ")"}: ${peso(rt.refund)}`); }
  if (left > 0) L.push(`Balance due: ${peso(left)}`);
  const ft = cleanFooter(D.settings.receiptFooter);
  if (ft) L.push("", ft);
  if (!/sealed for better play/i.test(ft)) L.push("— Sealed for better play —");
  return L.join("\n");
}
async function shareText(text, title) {
  try { if (navigator.share) { await navigator.share({title, text}); return; } } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Receipt copied — paste it in Messenger"); } catch { toast("Couldn't share on this device", true); }
}
function receiptSheet(s, fresh) {
  const D = PJ.derive(); const own = isOwner(); const left = D.saleLeft.get(s.id) ?? r2(s.total - s.paid);
  const canVoid = !s.voided && (own || (s.byId === S.user.id && s.date === today()));
  openSheet(fresh ? "Sale saved" : `Sale #${s.no}`, `
    ${s.voided ? `<div class="badge out" style="margin-bottom:10px">Voided${s.voidReason ? " — " + esc(s.voidReason) : ""}</div>` : ""}
    <div class="receipt branded"><div class="rc-head"><span class="jar">${ic("jar")}</span><b>${esc(D.settings.shopName)}</b></div>${esc(receiptText(s).split("\n").slice(1).filter(l => !/^— Sealed for better play —$/.test(l)).join("\n").trimEnd())}<div class="rc-foot">Sealed for better play</div></div>
    ${s.utangApproval ? `<div class="badge ${s.utangApproval === "approved" ? "ok" : s.utangApproval === "declined" ? "out" : "low"}" style="margin-top:8px">Utang ${s.utangApproval === "pending" ? "waiting for owner approval" : s.utangApproval}</div>` : ""}
    <p class="note" style="margin:8px 0 0">Rung up by ${esc(s.by || "—")}${PJ.S.recs.get(s.id)?._dirty ? " · waiting to sync" : ""}</p>
    ${fresh ? `<button class="btn primary block" data-x style="margin-top:14px;min-height:56px;font-size:17px">${ic("cart")} New sale</button>` : ""}
    <div class="btns" style="margin-top:${fresh ? 10 : 14}px"><button class="btn" id="rc-share">${ic("share")} Send</button><button class="btn" id="rc-print">${ic("printer")} ${fresh && prnCfg().rcAuto ? "Print again" : "Print receipt"}</button>${!fresh && left > 0 && !s.voided && canTakePayments() ? `<button class="btn primary" id="rc-pay">Record payment</button>` : ""}</div>
    ${!s.voided && !fresh ? (own || s.date >= today(new Date(Date.now() - 6 * 864e5)) ? `<button class="btn block" id="rc-ret" style="margin-top:10px">Return or exchange</button>` : `<p class="note" style="text-align:center;margin-top:10px">Returns after 7 days need the owner.</p>`) : ""}
    ${own && (D.retBySale.get(s.id) || []).length ? `<div class="section-h" style="margin-top:14px"><h2 style="font-size:15px">Returns</h2></div><div class="list">${D.retBySale.get(s.id).map(rt => `<div class="li" style="padding:8px 2px"><span class="grow"><span class="t" style="font-size:14px">${esc(rt.items.map(i => i.qty + "× " + i.name).join(", "))}</span><span class="s" style="display:block">${fdate(rt.date)} · ${rt.method === PJ.EXCHANGE ? "exchange credit" : esc(rt.method)} ${peso(rt.refund)}${rt.toUtang ? " · " + peso(rt.toUtang) + " off utang" : ""}</span></span><button class="btn danger" data-delret="${rt.id}" style="min-height:44px;padding:6px 10px">Delete</button></div>`).join("")}</div>` : ""}
    ${canVoid && !fresh && !(D.retBySale.get(s.id) || []).length ? `<button class="btn danger block" id="rc-void" style="margin-top:10px">Void this sale</button>` : ""}
    ${own && !fresh ? `<button class="link" id="rc-del" style="display:block;margin:12px auto 0;color:var(--bad)">${ic("x")} Delete this sale completely</button>` : ""}`, b => {
    $$("[data-delret]", b).forEach(x => x.onclick = () => confirmSheet("Delete this return?", "The return disappears: the items count as sold again and any refund or utang credit is undone.", "Delete return", async () => { await PJ.remove(x.dataset.delret); toast("Return deleted"); }, true));
    if ($("#rc-del", b)) $("#rc-del", b).onclick = () => confirmSheet("Delete sale completely?", `Sale #${esc(s.no)} is removed as if it never happened: items go back into stock, and it leaves reports, cash and utang${(D.retBySale.get(s.id) || []).length ? ", together with its returns" : ""}. Use this for test or duplicate sales. For a real sale that went wrong, Void keeps a record.`, "Delete sale", async () => {
      for (const rt of D.retBySale.get(s.id) || []) await PJ.remove(rt.id);
      if (s.preorder && PJ.get(s.preorder)) await PJ.put("preorder", {...PJ.get(s.preorder).data, status: "arrived", saleId: ""}, s.preorder);
      await PJ.remove(s.id); toast("Sale deleted"); }, true);
    if ($("#rc-ret", b)) $("#rc-ret", b).onclick = () => returnSheet(s);
    $("#rc-share", b).onclick = () => shareText(receiptText(s), "Receipt " + s.no);
    $("#rc-print", b).onclick = () => printReceiptNow(s);
    if ($("#rc-pay", b)) $("#rc-pay", b).onclick = () => { const c = D.customers.find(x => x.key === PJ.custKey(s.customer)); if (c) paymentSheet(c); };
    if ($("#rc-void", b)) $("#rc-void", b).onclick = () => openSheet("Void sale?", `<p class="note" style="font-size:14px;color:var(--ink)">The items go back into stock and the sale stops counting in reports${left > 0 ? " and utang" : ""}. ${s.paid ? `Return the ${peso(s.paid)} the customer paid if needed.` : ""}</p>
      <div class="field"><label for="vd-r">Reason</label><input class="in-text" id="vd-r" placeholder="e.g. wrong item, customer returned"></div>
      <div class="btns"><button class="btn" data-x>Keep sale</button><button class="btn danger" id="vd-ok">Void sale</button></div>`, b2 => {
      $("#vd-ok", b2).onclick = async () => { if (!own && !$("#vd-r", b2).value.trim()) { $("#vd-r", b2).focus(); return toast("Add the reason — the owner sees it", true); } const rec = PJ.get(s.id); await PJ.put("sale", {...rec.data, voided: true, voidReason: $("#vd-r", b2).value.trim(), voidedBy: S.member.name || S.member.email, voidedAt: new Date().toISOString()}, s.id); closeSheet(); toast("Sale voided — stock returned"); };
    });
  });
}

function returnSheet(s) {
  const D = PJ.derive(); const EX = PJ.EXCHANGE;
  const prevVal = (D.retBySale.get(s.id) || []).reduce((t, rt) => t + (+rt.value || 0), 0);
  const lines = (s.items || []).map(i => ({...i, left: i.qty - D.returnedQty(s.id, i.pid, i.v), q: 0})).filter(i => i.left > 0);
  if (!lines.length) return toast("Everything on this sale was already returned", true);
  const st = {restock: true, method: s.method && PJ.ACCTS.includes(s.method) ? s.method : "Cash", reason: ""};
  openSheet("Return or exchange", `<div id="rt"></div>`, b => {
    const box = $("#rt", b);
    const calc = () => { const value = r2(Math.min(lines.reduce((t, i) => t + i.q * i.price * PJ.paidRatio(s, i), 0), (+s.total || 0) - prevVal)); const owe = D.saleLeft.get(s.id) || 0;
      const toUtang = r2(Math.min(owe, value)); return {value, toUtang, refund: r2(value - toUtang)}; };
    const draw = () => keepFocus(() => { const t = calc();
      box.innerHTML = `<p class="note" style="margin-top:-6px">Sale #${esc(s.no)}${s.customer ? " · " + esc(s.customer) : ""} · ${fdate(s.date)}</p>
        <div class="list">${lines.map((i, k) => `<div class="li"><span class="grow"><span class="t" style="font-size:14px">${esc(i.name)}${i.v ? " (" + esc(i.v) + ")" : ""}</span><span class="s" style="display:block">${peso(i.price)} each · ${i.left} can come back</span></span>
          <div class="stepper"><button data-rd="${k}" aria-label="Less">−</button><span>${i.q}</span><button data-ri="${k}" aria-label="More">+</button></div></div>`).join("")}</div>
        <div class="sep"></div>
        <div class="seg" style="margin-bottom:10px"><button class="chip" data-rs="1" aria-pressed="${st.restock}">Back on the shelf</button><button class="chip" data-rs="0" aria-pressed="${!st.restock}">Damaged — don't restock</button></div>
        <div class="lbl" style="margin-bottom:6px">Give the money back as</div>
        <div class="seg" style="margin-bottom:12px">${PJ.ACCTS.map(a => `<button class="chip" data-rm="${a}" aria-pressed="${st.method === a}">${a === "Bank transfer" ? "Bank" : a}</button>`).join("")}<button class="chip" data-rm="${EX}" aria-pressed="${st.method === EX}">Exchange for another item</button></div>
        <div class="field"><label for="rt-r">Reason</label><input class="in-text" id="rt-r" value="${esc(st.reason)}" placeholder="e.g. wrong size, defective"></div>
        <div class="card" style="background:var(--surface-2)"><div class="totals"><span class="muted">Value returned</span><span class="amt">${peso(t.value)}</span>
          ${t.toUtang ? `<span class="muted">Taken off their utang</span><span class="amt warn">${peso(t.toUtang)}</span>` : ""}
          <span class="grand">${st.method === EX ? "Credit toward new item" : "Refund"}</span><span class="amt grand">${peso(t.refund)}</span></div></div>
        <div class="err" id="rt-err" style="margin:8px 0"></div>
        <button class="btn primary block" id="rt-ok">${st.method === EX ? "Save return, then pick the new item" : "Save return"}</button>`;
      $$("[data-ri]", box).forEach(x => x.onclick = () => { const i = lines[+x.dataset.ri]; if (i.q < i.left) i.q++; draw(); });
      $$("[data-rd]", box).forEach(x => x.onclick = () => { const i = lines[+x.dataset.rd]; if (i.q > 0) i.q--; draw(); });
      $$("[data-rs]", box).forEach(x => x.onclick = () => { st.restock = x.dataset.rs === "1"; draw(); });
      $$("[data-rm]", box).forEach(x => x.onclick = () => { st.method = x.dataset.rm; draw(); });
      $("#rt-r", box).oninput = e => { st.reason = e.target.value; };
      $("#rt-ok", box).onclick = async () => { const t = calc(); const items = lines.filter(i => i.q > 0);
        if (!items.length) return $("#rt-err", box).textContent = "Tap + on what's coming back.";
        await PJ.put("return", {saleId: s.id, saleNo: s.no, customer: s.customer || "", date: today(), at: new Date().toISOString(), restock: st.restock,
          items: items.map(i => ({pid: i.pid, v: i.v || "", name: i.name, qty: i.q, price: i.price})), value: t.value, toUtang: t.toUtang, refund: t.refund, method: st.method,
          reason: st.reason.trim(), by: S.member.name || S.member.email, byId: S.user.id});
        closeSheet(true);
        if (st.method === EX) { U.cart = newCart(); U.cart.customer = s.customer || ""; U.cart.deposit = t.refund; U.cart.depMethod = EX; U.cart.notes = "Exchange from #" + s.no; saveCart();
          U.tab = "sell"; U.sub = null; pref.set("tab", "sell"); render(); toast(`${peso(t.refund)} credit — add the new item`); }
        else toast(t.refund ? `Return saved — give back ${peso(t.refund)} (${st.method === "Bank transfer" ? "Bank" : st.method})` : "Return saved"); };
    });
    draw();
  });
}

/* ================= stock ================= */
function stockScreen(D) {
  const own = isOwner(); const cats = categories(D);
  return `<div class="row" style="align-items:baseline"><h2 class="grow pt">${D.inv.units} in stock</h2>
      ${own ? `<div class="right"><span class="eyebrow">At cost</span> <span class="num" style="font-size:20px">${peso(Math.round(D.inv.valueCost))}</span></div>` : ""}</div>
    ${D.inv.fUnits ? `<p class="note" style="margin:-4px 0 0">Not counted above: ${D.inv.fUnits} freebie item${D.inv.fUnits === 1 ? "" : "s"}${own ? ` (${peso(Math.round(D.inv.fCost))} cost)` : ""}</p>` : ""}
    <div class="row"><div class="search grow">${ic("search")}<input id="stock-q" type="search" placeholder="Search stock" value="${esc(U.stockQ)}" autocomplete="off"></div><button class="btn primary" data-act="add-stock" style="padding-inline:14px">${ic("plus")} Add</button></div>
    <div class="chips">${[["all", "All"], ["low", "Low"], ["out", "Out"], ...(D.products.some(p => p.freebie) ? [["free", "Freebies"]] : [])].map(([k, l]) => `<button class="chip" data-stockf="${k}" aria-pressed="${U.stockF === k}">${l}</button>`).join("")}${cats.map(c => `<button class="chip" data-stockf="c:${esc(c)}" aria-pressed="${U.stockF === "c:" + c}">${esc(c)}</button>`).join("")}</div>
    <div id="stock-res">${stockResults(D)}</div>`;
}
function stockResults(D) {
  const own = isOwner(); const q = U.stockQ.trim().toLowerCase(); const f = U.stockF;
  const items = D.products.filter(p => {
    const s = D.stockOf(p.id);
    if (f === "low" && !(s <= (+p.low || 0))) return false;
    if (f === "out" && s > 0) return false;
    if (f.startsWith("c:") && (p.category !== f.slice(2) || p.freebie)) return false;
    if (f === "free" && !p.freebie) return false;
    if (f === "low" && p.freebie) return false;
    return !q || [p.name, p.brand, p.model, p.sku, p.category].join(" ").toLowerCase().includes(q);
  });
  if (!items.length) return `<div class="empty">${D.products.length ? "Nothing here." : "No products yet."}</div>`;
  return `<div class="card stockcards" style="padding:4px 12px"><div class="list">${items.map(p => { const s = D.stockOf(p.id);
    return `<button class="li" data-product="${p.id}">${thumb(p)}<span class="grow"><span class="t ell" style="display:block">${esc(pname(p))}</span>
      <span class="s">${(p.variants || []).length ? p.variants.map(v => `<span class="vchip"><i style="background:${esc(v.color || "var(--muted)")}"></i>${esc(v.name)} ${D.stockOf(p.id, v.name)}</span>`).join("") : esc([p.freebie ? "Freebie" : "", p.brand, p.category].filter(Boolean).join(" · "))}</span>
      <span class="sc-p"><span class="num">${peso(p.price)}</span>${own ? ` <span class="muted">cost <span class="num">${peso(Math.round(p.cost || 0))}</span></span>` : ""}</span></span>
      <span class="right sc-n"><span class="badge ${s <= 0 ? "out" : s <= (+p.low || 0) ? "low" : "ok"}">${s}</span><small>left</small></span></button>`; }).join("")}</div></div>`;
}
function productSheet(pid) {
  const D = PJ.derive(); const p = D.P.get(pid); if (!p) return;
  const own = isOwner(); const s = D.stockOf(p.id); const m = p.price ? (p.price - (p.cost || 0)) / p.price * 100 : 0;
  const mv = (D.moves.get(p.id) || []).slice(0, 40);
  openSheet(pname(p), `
    <div class="row" style="align-items:flex-start;gap:14px">
      ${own ? `<label class="thumb ps-photo${p.photo ? " has" : ""}" style="border-radius:16px;font-size:12px;cursor:pointer;flex-direction:column;gap:2px;flex:none" aria-label="${p.photo ? "Change photo" : "Take a photo"}">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : `${ic("camera")}<span>Add photo</span>`}<input type="file" accept="image/*" capture="environment" id="ps-cam" hidden></label>`
        : `<span class="thumb ps-photo${p.photo ? " has" : ""}" style="border-radius:16px;font-size:26px">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(initials(p.brand || p.name))}</span>`}
      <div class="grow">${p.freebie ? `<span class="badge">Freebie item</span> ` : ""}<div class="muted" style="font-size:13px">${esc([p.brand, p.category, p.sku].filter(Boolean).join(" · "))}</div>
        <div class="num" style="font-size:24px;font-weight:600;margin-top:4px">${peso(p.price)}</div>
        ${own ? `<div class="note">${(D.lots.get(p.id) || []).some(l => l.left > 0) ? "Cost (avg of shelf)" : "Cost"} ${peso(p.cost || 0)} · <span class="${m < D.settings.minMargin ? "warn" : "gold"}">${m.toFixed(1)}% margin</span> · ${peso((p.price || 0) - (p.cost || 0))} per sale</div>` : ""}
      </div></div>
    <div class="card" style="background:var(--surface-2);margin-top:14px"><div class="row"><span class="grow"><span class="eyebrow">On hand</span><div class="num" style="font-size:22px;font-weight:600">${s}</div></span>
      ${own ? `<span class="right"><span class="eyebrow">Value</span><div class="num" style="font-weight:600">${peso(r2(Math.max(0, s) * (p.cost || 0)))}</div></span>` : ""}</div>
      ${(p.variants || []).length ? `<div class="seg" style="margin-top:10px">${p.variants.map(v => `<span class="chip"><span class="dot" style="background:${esc(v.color || "var(--muted)")}"></span>${esc(v.name)}: <b class="num">${D.stockOf(p.id, v.name)}</b></span>`).join("")}${D.stockOf(p.id, "") ? `<span class="chip">Unassigned: <b class="num">${D.stockOf(p.id, "")}</b></span>` : ""}</div>` : ""}
    </div>
    ${D.isKit(p) ? `<div class="note" style="margin-top:8px">Kit: ${p.bundle.map(x => `${x.qty} × ${esc(pname(D.P.get(x.pid), x.v))} (${D.stockOf(x.pid, (D.P.get(x.pid)?.variants || []).length ? x.v : undefined)} left)`).join(" · ")}</div>` : ""}
    ${own && (D.lots.get(p.id) || []).some(l => l.left > 0) ? `<div class="section-h" style="margin-top:14px"><h2 style="font-size:15px">Batches on the shelf</h2><span class="note">oldest sells first</span></div>
      <div class="list">${D.lots.get(p.id).filter(l => l.left > 0).map((l, i) => `<div class="li" style="padding:7px 2px"><span class="grow"><span class="t" style="font-size:14px">${l.left} left${l.v ? ` · ${esc(l.v)}` : ""}${i === 0 ? ` <span class="badge ok">next</span>` : ""}</span><span class="s" style="display:block">${fdate(l.date)} · ${esc(l.supplier || l.src || "")}${l.left !== l.qty ? ` · ${l.qty} came in` : ""}</span></span><span class="amt">${peso(l.cost)}</span></div>`).join("")}</div>` : ""}
    ${p.notes ? `<p class="note">${esc(p.notes)}</p>` : ""}
    <div class="btns" style="margin-top:14px"><button class="btn primary" id="ps-sell">${ic("cart")} Sell</button>${!D.isKit(p) ? `<button class="btn" id="ps-in">${ic("plus")} Stock in</button>` : ""}</div>
    <div class="btns" style="margin-top:8px">${sellable(p) ? `<button class="btn" id="ps-tag">${ic("tag")} Tag</button>` : ""}${own && !D.isKit(p) ? `<button class="btn" id="ps-adj">Adjust</button>` : ""}${own ? `<button class="btn" id="ps-edit">${ic("edit")} Edit</button>` : ""}</div>
    <div class="section-h" style="margin-top:18px"><h2 style="font-size:15px">History</h2></div>
    ${mv.length ? `<div class="list">${mv.map(x => `<div class="li" style="padding:8px 2px" ${x.kind === "sale" || x.kind === "return" ? `data-mvsale="${esc(x.kind === "sale" ? x.ref : (D.returns.find(r => r.id === x.ref)?.saleId || ""))}" role="button"` : ""}><span class="grow"><span class="t" style="font-weight:600;font-size:14px">${esc(x.what)}${x.v ? ` <span class="muted">(${esc(x.v)})</span>` : ""}</span><span class="s" style="display:block">${fdate(x.date)}${x.sub ? " · " + esc(x.sub) : ""}</span></span><span class="amt ${x.qty > 0 ? "good" : ""}">${x.qty > 0 ? "+" : ""}${x.qty}</span>${own && x.kind === "adjust" ? `<button class="x" data-deladj="${x.ref}" aria-label="Delete this adjustment" style="margin-left:6px">${ic("x")}</button>` : ""}</div>`).join("")}</div>` : `<div class="note">No stock movements yet.</div>`}`, b => {
    $$("[data-deladj]", b).forEach(x => x.onclick = () => confirmSheet("Delete this stock change?", "The count or adjustment is removed and the stock number goes back to what it was before it.", "Delete", async () => { await PJ.remove(x.dataset.deladj); toast("Stock change deleted"); productSheet(p.id); }, true));
    $$("[data-mvsale]", b).forEach(x => x.onclick = () => { const sl = PJ.derive().allSales.find(y => y.id === x.dataset.mvsale); if (sl) receiptSheet(sl); });
    $("#ps-sell", b).onclick = () => { closeSheet(true); const go = v => { addToCart(p.id, v); U.tab = "sell"; U.sub = null; pref.set("tab", "sell"); render(); toast("Added to sale"); };
      if ((p.variants || []).length) pickVariant(p, go); else go(""); };
    if ($("#ps-adj", b)) $("#ps-adj", b).onclick = () => adjustSheet(p);
    if ($("#ps-in", b)) $("#ps-in", b).onclick = () => stockInSheet({pid: p.id});
    if ($("#ps-tag", b)) $("#ps-tag", b).onclick = () => { closeSheet(true); const t = tagSel(); t[p.id] = {...(t[p.id] || {}), q: Math.max(1, t[p.id]?.q || 0)}; saveTagSel(t); setTimeout(() => { U.sub = "tags"; history.pushState({sub: 1}, ""); render(); }, 0); };
    if ($("#ps-cam", b)) $("#ps-cam", b).onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try { const photo = await compressPhoto(f); await PJ.put("product", {...prodData(p), photo}, p.id); toast("Photo saved"); productSheet(p.id); } catch (ex) { toast(ex.message, true); } };
    if ($("#ps-edit", b)) $("#ps-edit", b).onclick = () => productForm(p);
  });
}
function adjustSheet(p) {
  const D = PJ.derive(); const vs = p.variants || []; let mode = "set";
  const REASONS = ["Count correction", "Damaged", "Returned by customer", "Demo / personal use", "Other"];
  openSheet("Adjust stock", `<p class="note" style="margin-top:-6px">${esc(pname(p))}</p>
    ${vs.length ? `<div class="field"><label for="aj-v">Which variant</label><select class="in-text" id="aj-v">${vs.map(v => `<option value="${esc(v.name)}">${esc(v.name)} (${D.stockOf(p.id, v.name)})</option>`).join("")}${D.stockOf(p.id, "") ? `<option value="">Unassigned (${D.stockOf(p.id, "")})</option>` : ""}</select></div>` : ""}
    <div class="seg" style="margin-bottom:12px">${[["set", "Set count to"], ["add", "Add"], ["remove", "Remove"]].map(([k, l]) => `<button class="chip" data-mode="${k}" aria-pressed="${k === mode}">${l}</button>`).join("")}</div>
    <div class="field"><label for="aj-q" id="aj-ql">Actual count on the shelf</label><input class="in-text in-money" id="aj-q" inputmode="numeric" placeholder="0"></div>
    <div class="lbl" style="margin-bottom:6px">Reason</div><div class="seg" style="margin-bottom:12px">${REASONS.map((r, i) => `<button class="chip" data-reason="${r}" aria-pressed="${i === 0}">${r}</button>`).join("")}</div>
    <div class="field"><label for="aj-n">Note</label><input class="in-text" id="aj-n" placeholder="Optional"></div>
    <div class="err" id="aj-err"></div><button class="btn primary block" id="aj-ok">Save</button>`, b => {
    let reason = REASONS[0];
    $$("[data-mode]", b).forEach(x => x.onclick = () => { mode = x.dataset.mode; $$("[data-mode]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); $("#aj-ql", b).textContent = mode === "set" ? "Actual count on the shelf" : mode === "add" ? "How many to add" : "How many to remove"; });
    $$("[data-reason]", b).forEach(x => x.onclick = () => { reason = x.dataset.reason; $$("[data-reason]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    $("#aj-ok", b).onclick = async () => {
      const v = vs.length ? $("#aj-v", b).value : ""; const n = Math.round(num($("#aj-q", b).value));
      const cur = vs.length ? D.stockOf(p.id, v) : D.stockOf(p.id, "");
      const qty = mode === "set" ? n - cur : mode === "add" ? n : -n;
      if ($("#aj-q", b).value.trim() === "" || (mode !== "set" && n <= 0)) return $("#aj-err", b).textContent = "Enter a number.";
      if (!qty) { closeSheet(); return toast("Count already matches"); }
      await PJ.put("adjust", {pid: p.id, v, qty, reason, notes: $("#aj-n", b).value.trim(), date: today(), by: S.member.name || S.member.email});
      closeSheet(); toast(`Stock ${qty > 0 ? "+" : ""}${qty}`);
    };
  });
}
// upload a photo to file storage when online; offline (or if storage isn't set up) it stays inside the record, and moves later
let photoStoreOff = false;
async function storePhoto(data) {
  if (photoStoreOff || PJ.isStore() || !navigator.onLine || !S.api?.uploadPhoto || !String(data).startsWith("data:")) return data;
  try { const blob = await (await fetch(data)).blob(); return await PJ.limited(20000, () => S.api.uploadPhoto(blob)); }
  catch (e) { if (/bucket|not found|policy|permission|403|404/i.test(e?.message || "")) photoStoreOff = true; return data; }
}
// owner phone: move photos still saved inside product records out to file storage, a few at a time
let movingPhotos = false;
async function movePhotos() {
  if (movingPhotos || photoStoreOff || !isOwner() || !navigator.onLine) return; movingPhotos = true;
  try { for (const r of PJ.list("product").filter(r => String(r.data.photo || "").startsWith("data:")).slice(0, 5)) {
      const url = await storePhoto(r.data.photo); if (url.startsWith("data:")) break;
      const cur = PJ.get(r.id); if (cur && cur.data.photo === r.data.photo) await PJ.put("product", {...cur.data, photo: url}, r.id); } }
  finally { movingPhotos = false; }
}
function compressPhoto(file, max = 480, quality = .72) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const data = c.toDataURL("image/jpeg", quality); storePhoto(data).then(res, () => res(data)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Couldn't read that photo")); }; img.src = url;
  });
}
// a product's record holds no cost; the cost goes in an owner-only "pcost" record staff phones never receive
const prodData = p => { const {id, cost, lastUnit, _new, ...rest} = p; return rest; };
async function saveProduct(id, data, cost, lastUnit) {
  const items = [{kind: "product", id, data: prodData(data)}];
  if (cost !== undefined) items.push({kind: "pcost", id: await PJ.uuidFrom("pcost:" + id), data: {pid: id, cost: r2(cost), ...(lastUnit !== undefined ? {lastUnit} : {})}});
  await PJ.putMany(items);
}
function productForm(p) {
  const D = PJ.derive(); const isNew = !p || !!p._new; p = p ? {...p, variants: [...(p.variants || []).map(v => ({...v}))], bundle: [...(p.bundle || []).map(x => ({...x}))]} : {name: "", brand: "", category: "", model: "", sku: "", price: "", cost: "", low: 2, notes: "", photo: "", variants: [], bundle: []};
  const cats = [...new Set([...D.settings.categories, ...categories(D)])];
  let ptype = p.ptype || (p.bundle.length ? "kit" : p.freebie ? "freebie" : "own");
  openSheet(isNew ? "New product" : "Edit product", `
    <div class="row" style="gap:14px;margin-bottom:8px;align-items:center"><label class="thumb" style="width:96px;height:96px;border-radius:18px;cursor:pointer;flex:none" id="pf-ph" aria-label="Take a photo">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : ic("camera")}<input type="file" accept="image/*" capture="environment" id="pf-cam" hidden></label>
      <div class="grow" style="display:grid;gap:8px">
        <label class="btn primary" style="cursor:pointer">${ic("camera")} ${p.photo ? "Retake photo" : "Take photo"}<input type="file" accept="image/*" capture="environment" id="pf-cam2" hidden></label>
        <div class="row" style="gap:8px"><label class="btn grow" style="cursor:pointer">${ic("upload")} From gallery<input type="file" accept="image/*" id="pf-file" hidden></label><button class="btn" id="pf-rmph" ${p.photo ? "" : "hidden"} aria-label="Remove photo">${ic("x")}</button></div></div></div>
    <div class="field"><label for="pf-name">Name</label><input class="in-text" id="pf-name" value="${esc(p.name)}" placeholder="e.g. JOOLA Gen 5"></div>
    <div class="two"><div class="field"><label for="pf-brand">Brand</label><input class="in-text" id="pf-brand" value="${esc(p.brand)}"></div>
      <div class="field"><label for="pf-model">Model / edition</label><input class="in-text" id="pf-model" value="${esc(p.model)}" placeholder="optional"></div></div>
    ${catField("pf-cat", cats, p.category)}
    <div class="two"><div class="field" id="pf-cf"><label for="pf-cost">Cost (landed)</label><input class="in-text num" id="pf-cost" inputmode="decimal" value="${esc(p.cost)}"></div>
      <div class="field"><label for="pf-price">Selling price</label><input class="in-text num" id="pf-price" inputmode="decimal" value="${esc(p.price)}"></div></div>
    <div class="row" style="margin:-4px 0 12px;gap:8px"><span class="note grow" id="pf-m"></span><span class="note">Price for</span><input class="in-text num" id="pf-mg" inputmode="decimal" style="width:64px;min-height:44px;padding:6px 8px" placeholder="${D.settings.minMargin}"><span class="note">% margin</span><button class="btn" id="pf-mgo" style="min-height:44px;padding:6px 10px">Set</button></div>
    ${isNew ? `<div class="two" id="pf-qw"><div class="field"><label for="pf-qty">How many on hand now</label><input class="in-text num" id="pf-qty" inputmode="numeric" placeholder="0"></div>
      <div class="field"><label for="pf-sup">Supplier</label><input class="in-text" id="pf-sup" list="pf-sups" placeholder="optional"><datalist id="pf-sups">${[...new Set(D.purchases.map(x => x.supplier).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join("")}</datalist></div></div>
      <p class="note" id="pf-qn" style="margin:-6px 0 12px" hidden>Has colours: after saving, use Stock in to add how many of each colour.</p>` : ""}
    <details class="more" id="pf-more" ${!isNew && (p.sku || p.notes || ptype !== "own" || (p.variants || []).length) ? "open" : ""}><summary><span style="white-space:nowrap">More details</span> <span class="note ell">colours, type, SKU, alerts</span></summary>
    <div class="field"><label for="pf-sku">SKU / code</label><input class="in-text" id="pf-sku" value="${esc(p.sku)}" placeholder="optional"></div>
    <div class="field"><label for="pf-low">Warn me when stock is at or below</label><input class="in-text num" id="pf-low" inputmode="numeric" value="${esc(p.low)}"></div>
    <div class="lbl" style="margin-bottom:6px">Type</div>
    <div class="seg" style="margin-bottom:8px">${[["own", "Shop stock"], ["freebie", "Freebie item"], ["kit", "Starter kit"]].map(([k, l]) => `<button class="chip" data-pt="${k}" aria-pressed="${ptype === k}">${l}</button>`).join("")}</div>
    <p class="note" id="pf-tn" style="margin:0 0 10px"></p>
    <div id="pf-kit" ${ptype === "kit" ? "" : "hidden"}><div class="section-h" style="margin:4px 0 6px"><h2 style="font-size:15px">What's in the kit</h2><button class="link" id="pf-ka">+ Add item</button></div><div class="list" id="pf-kl"></div><p class="note" id="pf-kc"></p></div>
    <div id="pf-vw" ${ptype === "kit" ? "hidden" : ""}><div class="lbl" style="margin-bottom:6px">Variants (colors / designs)</div>
    <div class="seg" id="pf-vs" style="margin-bottom:8px"></div>
    <div class="row" style="margin-bottom:12px"><input class="in-text grow" id="pf-vn" placeholder="e.g. Cherry Blossom"><button class="btn" id="pf-va">Add</button></div></div>
    <div class="field"><label for="pf-notes">Notes</label><input class="in-text" id="pf-notes" value="${esc(p.notes)}"></div></details>
    <div class="err" id="pf-err"></div>
    <button class="btn primary block" id="pf-save">${isNew ? "Add product" : "Save changes"}</button>
    ${!isNew ? `<button class="btn danger block" id="pf-del" style="margin-top:10px">Delete product</button>` : ""}`, b => {
    const drawV = () => { $("#pf-vs", b).innerHTML = p.variants.map((v, i) => `<span class="chip"><span class="dot" style="background:${esc(v.color)}"></span>${esc(v.name)} <button data-vx="${i}" aria-label="Remove ${esc(v.name)}" style="border:0;background:none;padding:0 0 0 6px;color:var(--muted)">✕</button></span>`).join("") || `<span class="note">None — leave empty if there's only one design.</span>`;
      $$("[data-vx]", b).forEach(x => x.onclick = () => { const v = p.variants[+x.dataset.vx]; if (!isNew && PJ.derive().stockOf(p.id, v.name)) return toast(`Can't remove ${v.name}: it still has stock`, true); p.variants.splice(+x.dataset.vx, 1); drawV(); drawT(); }); };
    const kitCost = () => r2(p.bundle.reduce((t, x) => t + x.qty * (+PJ.derive().P.get(x.pid)?.cost || 0), 0));
    const drawK = () => { $("#pf-kl", b).innerHTML = p.bundle.map((x, i) => { const q = PJ.derive().P.get(x.pid);
        return `<div class="li" style="padding:6px 2px">${thumb(q)}<span class="grow t" style="font-size:14px">${esc(pname(q, x.v))}</span><div class="stepper"><button data-kd="${i}" aria-label="Less">−</button><span>${x.qty}</span><button data-ki="${i}" aria-label="More">+</button></div></div>`; }).join("") || `<div class="note">Add the paddle, balls, grip… that go in this kit.</div>`;
      $("#pf-kc", b).textContent = p.bundle.length ? `Kit cost ${peso(kitCost())} · selling each piece separately would be ${peso(p.bundle.reduce((t, x) => t + x.qty * (+PJ.derive().P.get(x.pid)?.price || 0), 0))}` : "";
      $$("[data-ki]", b).forEach(x => x.onclick = () => { p.bundle[+x.dataset.ki].qty++; drawK(); drawM(); });
      $$("[data-kd]", b).forEach(x => x.onclick = () => { const k = +x.dataset.kd; if (--p.bundle[k].qty <= 0) p.bundle.splice(k, 1); drawK(); drawM(); }); };
    const drawM = () => { const c = ptype === "kit" ? kitCost() : num($("#pf-cost", b).value), pr = num($("#pf-price", b).value); $("#pf-m", b).innerHTML = pr ? `Margin <b class="${(pr - c) / pr * 100 < D.settings.minMargin ? "warn" : "gold"}">${((pr - c) / pr * 100).toFixed(1)}%</b>` : ""; };
    const drawT = () => {
      $$("[data-pt]", b).forEach(y => y.setAttribute("aria-pressed", y.dataset.pt === ptype));
      if ($("#pf-qw", b)) { const hide = ptype === "kit" || p.variants.length > 0; $("#pf-qw", b).hidden = hide; $("#pf-qn", b).hidden = !(ptype !== "kit" && p.variants.length > 0); }
      $("#pf-kit", b).hidden = ptype !== "kit"; $("#pf-vw", b).hidden = ptype === "kit"; $("#pf-cf", b).style.visibility = ptype === "kit" ? "hidden" : "";
      $("#pf-tn", b).textContent = ptype === "freebie" ? "For giveaways (lanyards, stickers, a free shirt…), kept apart from selling stock. Sell it on its own too? Add a selling price and it shows in the Sell tab; leave the price at 0 if you only give it away. Enter what each one really costs you, so giving one away shows up in your profit."
        : ptype === "kit" ? "One price for a set of items. Selling a kit takes each piece out of stock. Its stock is how many full kits you can make." : "";
      drawM();
    };
    $$("[data-pt]", b).forEach(x => x.onclick = () => { ptype = x.dataset.pt; drawT(); });
    const readF = () => Object.assign(p, {name: $("#pf-name", b).value, brand: $("#pf-brand", b).value, model: $("#pf-model", b).value, category: $("#pf-cat", b).value, sku: $("#pf-sku", b).value,
      cost: $("#pf-cost", b).value, price: $("#pf-price", b).value, low: $("#pf-low", b).value, notes: $("#pf-notes", b).value, ptype, _new: isNew});
    $("#pf-ka", b).onclick = () => { readF(); const snap = p; productPicker("Add to kit", (pid, v) => { const ex = snap.bundle.find(x => x.pid === pid && (x.v || "") === (v || "")); if (ex) ex.qty++; else snap.bundle.push({pid, v: v || "", qty: 1}); productForm(snap); }, () => productForm(snap), {noKits: true, noFreebies: false}); };
    wireCat(b, "pf-cat"); drawV(); drawK(); drawM(); drawT();
    $("#pf-cost", b).oninput = drawM; $("#pf-price", b).oninput = drawM;
    $("#pf-mgo", b).onclick = () => { const mg = num($("#pf-mg", b).value || D.settings.minMargin); const c = num($("#pf-cost", b).value); if (!c || mg >= 100) return; $("#pf-price", b).value = Math.ceil(c / (1 - mg / 100) / 10) * 10; drawM(); };
    $("#pf-va", b).onclick = () => { const n = $("#pf-vn", b).value.trim(); if (!n || p.variants.some(v => v.name.toLowerCase() === n.toLowerCase())) return; p.variants.push({name: n, color: VCOLORS[p.variants.length % VCOLORS.length]}); $("#pf-vn", b).value = ""; drawV(); drawT(); };
    $("#pf-vn", b).onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#pf-va", b).click(); } };
    const showPh = () => { const box = $("#pf-ph", b); const inp = $("#pf-cam", b); box.innerHTML = p.photo ? `<img src="${esc(p.photo)}" alt="">` : ic("camera"); box.appendChild(inp); $("#pf-rmph", b).hidden = !p.photo; };
    const onPhoto = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { p.photo = await compressPhoto(f); showPh(); toast("Photo added"); } catch (ex) { toast(ex.message, true); } };
    ["#pf-cam", "#pf-cam2", "#pf-file"].forEach(id => $(id, b).onchange = onPhoto);
    $("#pf-rmph", b).onclick = () => { p.photo = ""; showPh(); };
    $("#pf-save", b).onclick = async () => {
      const kit = ptype === "kit";
      const data = {name: $("#pf-name", b).value.trim(), brand: $("#pf-brand", b).value.trim(), model: $("#pf-model", b).value.trim(), category: $("#pf-cat", b).value.trim() || (kit ? "Kits" : ""), sku: $("#pf-sku", b).value.trim(),
        price: r2(num($("#pf-price", b).value)), low: Math.round(num($("#pf-low", b).value)), notes: $("#pf-notes", b).value.trim(), photo: p.photo || "", variants: kit ? [] : p.variants, bundle: kit ? p.bundle : [],
        freebie: ptype === "freebie"};
      const cost = r2(num($("#pf-cost", b).value));
      if (!data.name) return $("#pf-err", b).textContent = "Give the product a name.";
      if (!data.price && !data.freebie) return $("#pf-err", b).textContent = "Add a selling price.";
      if (kit && !data.bundle.length) return $("#pf-err", b).textContent = "Add the items that go in the kit.";
      if (data.freebie && !cost && !$("#pf-save", b).dataset.sure) { $("#pf-save", b).dataset.sure = 1; return $("#pf-err", b).textContent = "No cost entered. If it really cost you nothing, tap save again."; }
      if (!isNew && !kit && PJ.derive().stockOf(p.id) && (p.bundle || []).length) { /* switching a kit to a normal item is fine */ }
      const id = isNew ? PJ.uuid() : p.id; const qty = isNew && !kit && !data.variants.length ? Math.max(0, Math.round(num($("#pf-qty", b)?.value))) : 0;
      await saveProduct(id, data, kit ? undefined : cost, qty ? cost : undefined);
      if (qty) { const sup = ($("#pf-sup", b)?.value || "").trim(); // opening stock = its first FIFO batch
        await PJ.put("purchase", {ref: `IN-${today().replace(/-/g, "").slice(2)}${sup ? " " + sup : ""}`, supplier: sup, date: today(), shipping: 0, other: 0, alloc: "value", paidFrom: "", notes: "Added with the new product", status: "received", receivedAt: new Date().toISOString(),
          items: [{pid: id, v: "", qty, unit: r2(cost), landed: r2(cost)}]}); }
      closeSheet(); toast(isNew ? (qty ? `Product added with ${qty} in stock` : "Product added") : "Saved");
    };
    if ($("#pf-del", b)) $("#pf-del", b).onclick = () => { const st = PJ.derive().stockOf(p.id);
      confirmSheet("Delete product?", `${esc(pname(p))} will disappear from Sell and Stock.${st ? ` It still shows <b>${st}</b> in stock.` : ""} Past sales keep their records.`, "Delete", async () => { await PJ.remove(p.id); toast("Product deleted"); }, true); };
  });
}

/* ================= utang ================= */
function utangScreen(D) {
  const q = U.utQ.trim().toLowerCase();
  const owing = D.customers.filter(c => c.owed > 0.004).sort((a, b) => b.owed - a.owed);
  const settled = D.customers.filter(c => c.owed <= 0.004);
  const f = arr => arr.filter(c => !q || c.name.toLowerCase().includes(q));
  return `<section class="hero"><div class="eyebrow">Owed to the shop</div><div class="big warn">${peso(D.utang)}</div>
      <div class="muted" style="font-size:13px">${owing.length} customer${owing.length === 1 ? "" : "s"} with a balance</div></section>
    <div class="row"><div class="search grow">${ic("search")}<input id="ut-q" type="search" placeholder="Search customer" value="${esc(U.utQ)}" autocomplete="off"></div><button class="btn primary" data-act="new-cust" aria-label="Add customer">${ic("plus")}</button></div>
    <div id="ut-res">${utResults(f(owing), f(settled))}</div>`;
}
function utResults(owing, settled) {
  const row = c => `<button class="li" data-cust="${esc(c.key)}"><span class="thumb" style="font-size:13px">${esc(initials(c.name))}</span><span class="grow"><span class="t ell" style="display:block">${esc(c.name)}</span>
    <span class="s">${c.open.length ? `${c.open.length} unpaid sale${c.open.length > 1 ? "s" : ""} · since ${fdate(c.open[0].sale.date)}` : c.sales.length ? `${c.sales.length} purchase${c.sales.length > 1 ? "s" : ""}` : "No purchases yet"}${c.phone ? " · " + esc(c.phone) : ""}</span></span><span class="amt ${c.owed > 0 ? "warn" : "good"}">${c.owed > 0 ? peso(c.owed) : "Paid up"}</span></button>`;
  return `${owing.length ? `<div class="card" style="padding:4px 12px"><div class="list cols">${owing.map(row).join("")}</div></div>` : `<div class="empty">No one owes the shop anything.</div>`}
    ${settled.length ? `<button class="link" id="ut-paid" style="margin-top:4px">${U.utPaid ? "Hide" : "Show"} customers with no balance (${settled.length})</button>${U.utPaid ? `<div class="card" style="padding:4px 12px;margin-top:8px"><div class="list cols">${settled.map(row).join("")}</div></div>` : ""}` : ""}`;
}
function customerSheet(key) {
  const D = PJ.derive(); const c = D.customers.find(x => x.key === key); if (!c) return;
  const hist = [...c.sales.map(s => ({d: s.at || s.date, date: s.date, t: "sale", s})), ...c.payments.map(p => ({d: p.date + "T23:59", date: p.date, t: "pay", p}))].sort((a, b) => b.d.localeCompare(a.d));
  openSheet(c.name, `
    <div class="card" style="background:var(--surface-2)"><div class="eyebrow">Balance</div><div class="num ${c.owed > 0 ? "warn" : "good"}" style="font-size:30px;font-weight:600">${c.owed > 0 ? peso(c.owed) : c.owed < 0 ? peso(-c.owed) + " credit" : "Paid up"}</div>
      <div class="note">${peso(c.charged)} on utang · ${peso(c.paid)} paid back</div></div>
    <div class="row" style="margin-top:10px"><span class="grow note" style="font-size:14px">${c.phone ? `${ic("hand")} <a style="display:inline-flex;align-items:center;min-height:44px" href="tel:${esc(c.phone.replace(/[^0-9+]/g, ""))}">${esc(c.phone)}</a>` : "No phone number yet"}</span><button class="link" id="cs-edit">${ic("edit")} ${c.phone ? "Edit" : "Add phone"}</button></div>
    <div class="btns" style="margin-top:12px">${canTakePayments() ? (c.owed > 0 ? `<button class="btn primary" id="cs-pay">Record payment</button>` : `<button class="btn" id="cs-pay">Record payment</button>`) : ""}${c.owed > 0 ? `<button class="btn" id="cs-remind">${ic("share")} ${c.phone ? "Text reminder" : "Remind"}</button>` : ""}</div>
    ${!canTakePayments() && c.owed > 0 ? `<p class="note">Payments on utang are taken by the owner.</p>` : ""}
    ${isOwner() ? `<button class="link" id="cs-ren" style="margin-top:6px">${ic("edit")} Rename or merge customer</button>` : ""}
    ${c.open.length ? `<div class="section-h" style="margin-top:16px"><h2 style="font-size:15px">Unpaid sales</h2></div><div class="list">${c.open.map(o => `<button class="li" data-sale="${o.sale.id}"><span class="grow"><span class="t" style="font-size:14px">#${esc(o.sale.no)}</span><span class="s" style="display:block">${fdate(o.sale.date)} · ${esc(o.sale.items.map(i => i.name).join(", "))}</span></span><span class="right"><span class="amt warn" style="display:block">${peso(o.left)}</span><span class="s">of ${peso(o.due)}</span></span></button>`).join("")}</div>` : ""}
    <div class="section-h" style="margin-top:16px"><h2 style="font-size:15px">History</h2></div>
    <div class="list">${hist.map(h => h.t === "sale" ? `<button class="li" data-sale="${h.s.id}"><span class="grow"><span class="t" style="font-size:14px">Bought · #${esc(h.s.no)}</span><span class="s" style="display:block">${fdate(h.date)} · paid ${peso(h.s.paid)}${(h.s.split || []).length ? " split" : h.s.method ? " " + esc(h.s.method) : ""}</span></span><span class="amt">${peso(h.s.total)}</span></button>`
      : `<button class="li" data-pay="${h.p.id}"><span class="grow"><span class="t good" style="font-size:14px">Paid ${esc(h.p.method || "")}</span><span class="s" style="display:block">${fdate(h.date)}${h.p.notes ? " · " + esc(h.p.notes) : ""}${h.p.by ? " · by " + esc(h.p.by) : ""}</span></span><span class="amt good">−${peso(h.p.amount)}</span></button>`).join("")}</div>`, b => {
    if ($("#cs-pay", b)) $("#cs-pay", b).onclick = () => paymentSheet(c);
    if ($("#cs-ren", b)) $("#cs-ren", b).onclick = () => openSheet("Rename customer", `<p class="note" style="margin-top:-6px">Changes the name on all ${c.sales.length + c.payments.length} of their sales and payments. Use an existing name to merge two customers.</p>
      <div class="field"><label for="rn-n">Name</label><input class="in-text" id="rn-n" value="${esc(c.name)}" list="rn-l"><datalist id="rn-l">${D.customers.map(x => `<option value="${esc(x.name)}">`).join("")}</datalist></div><button class="btn primary block" id="rn-ok">Save name</button>`, b2 => {
      $("#rn-ok", b2).onclick = async () => { const n = $("#rn-n", b2).value.trim(); if (!n) return;
        const items = [...c.sales.map(x => ({kind: "sale", id: x.id, data: {...PJ.get(x.id).data, customer: n}})), ...c.payments.map(x => ({kind: "payment", id: x.id, data: {...PJ.get(x.id).data, customer: n}}))];
        if (c.rec && !D.customers.find(x => x.key === PJ.custKey(n) && x.rec && x.key !== c.key)) items.push({kind: "customer", id: c.rec.id, data: {...PJ.get(c.rec.id).data, name: n}});
        await PJ.putMany(items); closeSheet(true); toast("Renamed"); customerSheet(PJ.custKey(n)); };
    });
    $("#cs-edit", b).onclick = () => customerEditSheet(c);
    if ($("#cs-remind", b)) $("#cs-remind", b).onclick = () => { const msg = `Hi ${c.name}! Friendly reminder from ${D.settings.shopName}: your balance is ${peso(c.owed)}.\n${c.open.map(o => `• #${o.sale.no} (${fdate(o.sale.date)}): ${peso(o.left)}`).join("\n")}\nGCash / bank transfer / cash is fine. Thank you!`;
      if (c.phone) location.href = `sms:${c.phone.replace(/[^0-9+]/g, "")}?body=${encodeURIComponent(msg)}`; else shareText(msg, "Balance reminder"); };
    $$("[data-sale]", b).forEach(x => x.onclick = () => { const s = D.allSales.find(y => y.id === x.dataset.sale); if (s) receiptSheet(s); });
    $$("[data-pay]", b).forEach(x => x.onclick = () => { const p = D.payments.find(y => y.id === x.dataset.pay); if (!p) return;
      if (!isOwner() && !(p.byId === S.user.id && p.date === today())) return toast("Only the owner can change this payment", true); paymentSheet(c, p); });
  });
}
function customerEditSheet(c) {
  const isNew = !c;
  openSheet(isNew ? "New customer" : "Customer details", `
    ${isNew ? `<div class="field"><label for="ce-nm">Name</label><input class="in-text" id="ce-nm" autocomplete="off"></div>` : `<p class="note" style="margin-top:-6px">${esc(c.name)}</p>`}
    <div class="field"><label for="ce-ph">Phone</label><input class="in-text" id="ce-ph" type="tel" inputmode="tel" value="${esc(c?.phone || "")}" placeholder="09xx xxx xxxx"></div>
    <div class="field"><label for="ce-no">Note</label><input class="in-text" id="ce-no" value="${esc(c?.rec?.notes || "")}" placeholder="e.g. plays Tue/Thu at OG, prefers GCash"></div>
    <div class="err" id="ce-er"></div><button class="btn primary block" id="ce-sv">Save</button>
    ${!isNew && isOwner() && c.rec && !c.sales.length && !c.payments.length ? `<button class="btn danger block" id="ce-dl" style="margin-top:10px">Delete customer</button>` : ""}`, b => {
    if ($("#ce-dl", b)) $("#ce-dl", b).onclick = async () => { await PJ.remove(c.rec.id); closeSheet(true); toast("Customer deleted"); render(); };
    $("#ce-sv", b).onclick = async () => {
      const name = isNew ? $("#ce-nm", b).value.trim() : c.name; if (!name) return $("#ce-er", b).textContent = "Enter a name.";
      const D = PJ.derive(); const ex = D.customers.find(x => x.key === PJ.custKey(name));
      if (isNew && ex?.rec) return $("#ce-er", b).textContent = "That customer is already on the list.";
      const id = ex?.rec?.id || await PJ.uuidFrom("customer:" + PJ.custKey(name));
      await PJ.put("customer", {...(ex?.rec ? PJ.get(ex.rec.id).data : {at: new Date().toISOString(), by: S.member.name || S.member.email}), name, phone: $("#ce-ph", b).value.trim(), notes: $("#ce-no", b).value.trim()}, id);
      closeSheet(true); toast("Saved"); customerSheet(PJ.custKey(name)); };
  });
}
function paymentSheet(c, edit) {
  let method = edit?.method || "Cash";
  openSheet(edit ? "Edit payment" : "Payment from " + c.name, `
    <div class="field"><label for="py-a">Amount received</label><input class="in-text in-money" id="py-a" inputmode="decimal" value="${edit ? edit.amount : c.owed > 0 ? c.owed : ""}"></div>
    <div class="lbl" style="margin-bottom:6px">Paid by</div><div class="seg" style="margin-bottom:12px">${METHODS.map(m => `<button class="chip" data-m="${m}" aria-pressed="${m === method}">${m}</button>`).join("")}</div>
    <div class="two"><div class="field"><label for="py-d">Date</label><input class="in-text" type="date" id="py-d" value="${edit?.date || today()}"></div>
      <div class="field"><label for="py-n">Note</label><input class="in-text" id="py-n" value="${esc(edit?.notes || "")}" placeholder="Ref no. etc."></div></div>
    <div class="err" id="py-err"></div><button class="btn primary block" id="py-ok">${edit ? "Save" : "Save payment"}</button>
    ${edit ? `<button class="btn danger block" id="py-del" style="margin-top:10px">Delete payment</button>` : ""}`, b => {
    $$("[data-m]", b).forEach(x => x.onclick = () => { method = x.dataset.m; $$("[data-m]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    $("#py-ok", b).onclick = async () => {
      const amount = r2(num($("#py-a", b).value)); if (amount <= 0) return $("#py-err", b).textContent = "Enter the amount.";
      const owedNow = c.owed + (edit ? +edit.amount : 0);
      if (amount > owedNow + 0.004 && !$("#py-ok", b).dataset.sure) { $("#py-err", b).textContent = `That's more than the ${peso(owedNow)} owed. Tap save again to record it anyway.`; $("#py-ok", b).dataset.sure = 1; return; }
      await PJ.put("payment", {customer: c.name, amount, method, date: $("#py-d", b).value || today(), notes: $("#py-n", b).value.trim(), by: edit?.by || S.member.name || S.member.email, byId: edit?.byId || S.user.id, at: edit?.at || new Date().toISOString()}, edit?.id);
      closeSheet(true); toast(`${peso(amount)} received`); customerSheet(c.key);
    };
    if ($("#py-del", b)) $("#py-del", b).onclick = async () => { await PJ.remove(edit.id); closeSheet(true); toast("Payment deleted"); customerSheet(c.key); };
  });
}

/* ================= more ================= */
function moreScreen(D) {
  const own = isOwner(); const n = PJ.pendingCount();
  const item = (go, icon, t, s) => `<button class="li" data-go="${go}"><span class="thumb">${ic(icon)}</span><span class="grow"><span class="t" style="display:block">${t}</span><span class="s">${s}</span></span>${ic("chev")}</button>`;
  const act = (a, icon, t, s) => `<button class="li" data-act="${a}"><span class="thumb">${ic(icon)}</span><span class="grow"><span class="t" style="display:block">${t}</span><span class="s">${s}</span></span>${ic("chev")}</button>`;
  const mExp = D.expenses.filter(e => e.date.startsWith(today().slice(0, 7))).reduce((t, e) => t + +e.amount, 0);
  const group = (h, rows) => { rows = rows.filter(Boolean); return rows.length ? `<section><h2 class="group-h">${h}</h2><div class="card"><div class="list">${rows.join("")}</div></div></section>` : ""; };
  const pendC = D.counts.filter(c => c.status === "pending").length;
  return `<div class="menu stack">${group("Selling", [item("sales", "receipt", "Sales history", `${D.allSales.length} sales · returns, receipts`), item("preorders", "gift", "Pre-orders", D.openPre.length ? `${D.openPre.length} open · ${peso(D.deposits)} deposits held` : "Shoes and other order-in items")])}
    ${group("Stock", [`<button class="li" data-act="add-stock"><span class="thumb">${ic("plus")}</span><span class="grow"><span class="t" style="display:block">Add stock</span><span class="s">${own ? "Receive more of an item, or add a new one" : "A delivery or a new item — counts right away"}</span></span>${ic("chev")}</button>`, item("tags", "tag", "Price tags", "50 × 30 mm stickers for the shelves"), item("count", "box", "Count stock", own ? (pendC ? `${pendC} staff stock update${pendC > 1 ? "s" : ""} to approve` : "Count shelves, approve staff counts") : "Count what's on the shelves"),
      own && item("purchases", "truck", "Stock in history", `${D.purchases.filter(p => p.status === "received").length} deliveries · cost per batch (FIFO)`),
      own && item("consign", "hand", "Consignment", D.consignors.length ? `${peso(D.consignDue)} owed for other people's items` : "Other people's items you sell")])}
    ${own ? group("Money", [item("cash", "wallet", "Money", `${peso(D.cashTotal)} on hand · ${peso(mExp)} spent this month`), item("accounts", "receipt", "Accounting report", "Balance sheet, income statement, cash flow, PDF"), item("profit", "receipt", "Profit report", "Cost, profit and commission every 15 days"), act("collect", "hand", "Collect cash", "Take cash from the drawer, leave some for change"), act("count-cash", "receipt", "Count cash", "Check the drawer against the app")])
      : group("Money", [act("count-cash", "wallet", "Count cash", "Type what's in the drawer; the owner sees it"), mySlips().length && item("mypay", "receipt", "My pay", "Days, commission and pay slip")])}
    ${own ? group("Shop", [item("team", "users", "Team", "Approve staff, remove access"), item("staffcomm", "receipt", "Staff pay", "Daily salary and commission every 15 days"), item("attendance", "home", "Attendance", "Days and hours every 15 days"), item("settings", "gear", "Settings", "Name, staff permissions, receipt"),
      `<button class="li" data-act="devices"><span class="thumb">${ic("sync")}</span><span class="grow"><span class="t" style="display:block">Store devices</span><span class="s">${storeDevices().filter(r => r.data.store).map(r => esc(r.data.name)).join(", ") || "Pick a device that works on weak wifi"}</span></span>${ic("chev")}</button>`,
      `<button class="li" data-act="backup"><span class="thumb">${ic("download")}</span><span class="grow"><span class="t" style="display:block">Download a backup</span><span class="s">A copy of all shop data as a file</span></span></button>`]) : ""}</div>
    <div class="card"><div class="row"><span class="grow"><span class="t" style="font-weight:700;display:block">${esc(S.member.name || "No name")}</span><span class="s muted" style="font-size:13px">${esc(S.member.email || S.user.email || "")} · ${S.member.role}</span></span><button class="btn" id="m-out">${ic("out")} Sign out</button></div>
      <div class="sep"></div>
      <div class="note">${n ? `<b class="warn">${unsent().text} waiting to send.</b> ${PJ.isStore() ? "Tap Send now at closing, on good wifi or a hotspot." : "They'll go up automatically when there's internet."}` : "Everything on this device is saved to the shop database."}
      ${S.sync.last ? ` Last ${PJ.isStore() ? "sent" : "synced"} ${when(S.sync.last)}.` : ""}${S.sync.state === "err" ? `<br><span class="bad">${esc(S.sync.error)}</span>` : ""}</div>
      <button class="btn block" data-act="sync" style="margin-top:10px">${ic("sync")} ${PJ.isStore() ? "Send now" : "Sync now"}</button>
      ${needChrome() ? `<a class="btn block" href="${chromeLink()}" style="margin-top:10px;border-color:var(--warn)">Printing needs Chrome · Open in Chrome</a>` : ""}
      <button class="btn block" id="m-printers" style="margin-top:10px">${ic("printer")} Printers on this device</button>
      <div class="lbl" style="margin:14px 0 6px">Look on this device</div>
      <div class="seg"><button class="chip" data-theme-set="dark" aria-pressed="${pref.get("theme", "dark") !== "light"}">Dark (shop)</button><button class="chip" data-theme-set="light" aria-pressed="${pref.get("theme", "dark") === "light"}">Light (daylight)</button></div>
      <p class="note" style="text-align:center;margin:12px 0 0">Pickle Jar app v${VERSION} · works offline<br>Device code <b class="num">${showCode(deviceCode())}</b> · Store device ${PJ.isStore() ? "on" : "off"}</p></div>`;
}

/* ---- sales history ---- */
function salesScreen(D) {
  const ym = U.histMonth; const q = U.histQ.trim().toLowerCase();
  const rows = D.allSales.filter(s => (q ? true : (s.date || "").startsWith(ym)) && (!q || [s.customer, s.no, ...(s.items || []).map(i => i.name)].join(" ").toLowerCase().includes(q)));
  const days = new Map(); for (const s of rows) { if (!days.has(s.date)) days.set(s.date, []); days.get(s.date).push(s); }
  const tot = rows.filter(s => !s.voided).reduce((t, s) => t + s.total, 0);
  return `${subHead("Sales history")}
    <div class="search">${ic("search")}<input id="hist-q" type="search" placeholder="Search customer, item, receipt #" value="${esc(U.histQ)}" autocomplete="off"></div>
    ${q ? "" : `<div class="row"><button class="x" data-hm="-1" aria-label="Previous month">${ic("back")}</button><div class="grow" style="text-align:center"><b>${monthLabel(ym)}</b><div class="num muted" style="font-size:13px">${peso(tot)} · ${rows.filter(s => !s.voided).length} sales</div></div><button class="x" data-hm="1" aria-label="Next month" ${ym >= today().slice(0, 7) ? "disabled" : ""}>${ic("chev")}</button></div>`}
    <div id="hist-res">${rows.length ? [...days].map(([d, ss]) => `<div class="section-h" style="margin:8px 0 4px"><span class="eyebrow">${fdate(d)}</span><span class="amt muted" style="font-size:13px">${peso(ss.filter(s => !s.voided).reduce((t, s) => t + s.total, 0))}</span></div><div class="card" style="padding:2px 12px"><div class="list">${ss.map(saleRow).join("")}</div></div>`).join("") : `<div class="empty">No sales ${q ? "match" : "this month"}.</div>`}</div>`;
}

/* ---- expenses ---- */
const EXP_CATS = ["Rent", "Utilities", "Salaries", "Shipping & delivery", "Marketing", "Supplies", "Repairs", "Fees & permits", "Other"];
function expensesScreen(D) {
  const ym = U.expMonth; const rows = D.expenses.filter(e => (e.date || "").startsWith(ym));
  const tot = rows.reduce((t, e) => t + +e.amount, 0);
  const by = {}; for (const e of rows) by[e.category || "Other"] = (by[e.category || "Other"] || 0) + +e.amount;
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]);
  return `${subHead("Money", `<button class="btn primary" data-act="new-exp">${ic("plus")} Expense</button>`)}${moneyTabs("expenses")}
    <div class="row"><button class="x" data-em="-1" aria-label="Previous month">${ic("back")}</button><div class="grow" style="text-align:center"><b>${monthLabel(ym)}</b><div class="num" style="font-size:22px;font-weight:600">${peso(tot)}</div></div><button class="x" data-em="1" aria-label="Next month" ${ym >= today().slice(0, 7) ? "disabled" : ""}>${ic("chev")}</button></div>
    ${cats.length ? `<div class="card">${cats.map(([c, a]) => `<div style="margin-bottom:10px"><div class="row" style="font-size:13.5px"><span class="grow">${esc(c)}</span><span class="amt">${peso(a)}</span></div><div class="bar" style="margin-top:4px"><i style="width:${(a / tot * 100).toFixed(1)}%"></i></div></div>`).join("")}</div>` : ""}
    ${rows.length ? `<div class="card" style="padding:2px 12px"><div class="list">${rows.map(e => `<button class="li" data-exp="${e.id}"><span class="grow"><span class="t" style="display:block">${esc(e.notes || e.category)}</span><span class="s">${fdate(e.date)} · ${esc(e.category)} · ${esc(e.method || "")}</span></span><span class="amt">${peso(e.amount)}</span></button>`).join("")}</div></div>`
      : `<div class="empty">No expenses this month. Rent, salaries, ads, delivery — anything that isn't stock goes here.</div>`}`;
}
function expenseSheet(e) {
  let cat = e?.category || "Rent", method = e?.method || "Cash";
  openSheet(e ? "Edit expense" : "New expense", `
    <div class="field"><label for="ex-a">Amount</label><input class="in-text in-money" id="ex-a" inputmode="decimal" value="${e ? e.amount : ""}"></div>
    <div class="lbl" style="margin-bottom:6px">Category</div><div class="seg" style="margin-bottom:12px">${EXP_CATS.map(c => `<button class="chip" data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join("")}</div>
    <p class="note" id="ex-pay" style="margin:0 0 12px" hidden><b class="warn">Paying your staff?</b> Use More › Staff pay › Record as paid instead. Staff pay is already counted there, so typing it here counts it twice.</p>
    <div class="field"><label for="ex-n">What for</label><input class="in-text" id="ex-n" value="${esc(e?.notes || "")}" placeholder="e.g. November rent"></div>
    <div class="lbl" style="margin-bottom:6px">Paid with</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(m => `<button class="chip" data-m="${m}" aria-pressed="${m === method}">${ACCT_SHORT(m)}</button>`).join("")}</div>
    <div class="field"><label for="ex-d">Date</label><input class="in-text" type="date" id="ex-d" value="${e?.date || today()}"></div>
    <div class="err" id="ex-err"></div><button class="btn primary block" id="ex-ok">Save</button>
    ${e ? `<button class="btn danger block" id="ex-del" style="margin-top:10px">Delete</button>` : ""}`, b => {
    const payHint = () => { $("#ex-pay", b).hidden = cat !== "Salaries" || !!e?.payFor; }; payHint();
    $$("[data-c]", b).forEach(x => x.onclick = () => { cat = x.dataset.c; $$("[data-c]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); payHint(); });
    $$("[data-m]", b).forEach(x => x.onclick = () => { method = x.dataset.m; $$("[data-m]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    $("#ex-ok", b).onclick = async () => { const amount = r2(num($("#ex-a", b).value)); if (amount <= 0) return $("#ex-err", b).textContent = "Enter the amount.";
      await PJ.put("expense", {amount, category: cat, method, notes: $("#ex-n", b).value.trim(), date: $("#ex-d", b).value || today(), at: e?.at || new Date().toISOString(), ...(e?.payFor ? {payFor: e.payFor} : {})}, e?.id); closeSheet(); toast("Expense saved"); };
    if ($("#ex-del", b)) $("#ex-del", b).onclick = async () => { await PJ.remove(e.id); closeSheet(); toast("Deleted"); };
  });
}

/* ---- restock / purchases ---- */
function purchasesScreen(D) {
  const list = D.purchases.filter(pu => pu.status === "received" || pu.status === "draft");
  return `${subHead("Stock in history", `<button class="btn primary" data-act="new-po">${ic("plus")} Stock in</button>`)}
    <p class="note" style="margin:0">Every delivery keeps its own cost per piece. The oldest pieces sell first (FIFO), so profit uses what each piece really cost.</p>
    ${list.length ? `<div class="card" style="padding:2px 12px"><div class="list">${list.map(pu => { const L = PJ.landed(pu); const tot = L.reduce((t, i) => t + i.qty * i.landed, 0); const u = L.reduce((t, i) => t + +i.qty, 0);
      return `<button class="li" data-po="${pu.id}"><span class="thumb">${ic("truck")}</span><span class="grow"><span class="t" style="display:block">${esc(pu.ref || "Restock")} · ${esc(pu.supplier || "")}</span><span class="s">${pu.date ? fdate(pu.date) + " · " : ""}${u} units</span></span><span class="right"><span class="amt" style="display:block">${peso(Math.round(tot))}</span><span class="badge ${pu.status === "received" ? "ok" : "low"}">${pu.status === "received" ? "In stock" : "Draft"}</span></span></button>`; }).join("")}</div></div>`
      : `<div class="empty">No restocks yet.</div>`}`;
}
const poTotals = (L, pu) => { const base = L.reduce((t, i) => t + i.qty * i.unit, 0), tot = L.reduce((t, i) => t + i.qty * i.landed, 0);
  return `<span class="muted">Products</span><span class="amt">${peso(base)}</span><span class="muted">Shipping + other</span><span class="amt">${peso(num(pu.shipping) + num(pu.other))}</span><span class="grand">Landed total</span><span class="amt grand">${peso(tot)}</span>`; };
function purchaseSheet(existing, working) {
  const D = PJ.derive();
  const pu = working || (existing ? JSON.parse(JSON.stringify(existing)) : {ref: "BATCH-" + String(D.purchases.length + 1).padStart(3, "0"), supplier: "", date: today(), shipping: "", other: "", alloc: "value", notes: "", status: "draft", items: []});
  const locked = pu.status === "received";
  openSheet(locked ? pu.ref : existing ? "Edit restock" : "New restock", `<div id="po"></div>`, b => {
    const po = $("#po", b);
    const draw = () => keepFocus(() => {
      const D = PJ.derive(); const L = PJ.landed(pu); const base = L.reduce((t, i) => t + i.qty * i.unit, 0); const tot = L.reduce((t, i) => t + i.qty * i.landed, 0);
      po.innerHTML = locked ? `
        <p class="note" style="margin-top:-6px">${esc(pu.supplier)} · ${fdate(pu.date)} · received into stock${pu.paidFrom ? " · paid from " + esc(ACCT_SHORT(pu.paidFrom)) : ""}</p>
        <div class="list">${L.map(i => { const p = D.P.get(i.pid); return `<div class="li"><span class="grow"><span class="t" style="font-size:14px">${esc(pname(p, i.v))}</span><span class="s" style="display:block">${i.qty} × ${peso(i.unit)} + ${peso(i.extraPer)} shipping/other</span></span><span class="right"><span class="amt" style="display:block">${peso(i.landed)}</span><span class="s">landed each</span></span></div>`; }).join("")}</div>
        <div class="card" style="background:var(--surface-2);margin-top:10px"><div class="totals"><span class="muted">Products</span><span class="amt">${peso(base)}</span><span class="muted">Shipping + other</span><span class="amt">${peso((+pu.shipping || 0) + (+pu.other || 0))}</span><span class="grand">Landed total</span><span class="amt grand">${peso(tot)}</span></div></div>
        ${pu.notes ? `<p class="note">${esc(pu.notes)}</p>` : ""}
        <button class="btn danger block" id="po-undo" style="margin-top:12px">Undo this restock</button>` : `
        <div class="two"><div class="field"><label for="po-ref">Batch name</label><input class="in-text" id="po-ref" value="${esc(pu.ref)}"></div><div class="field"><label for="po-date">Date</label><input class="in-text" type="date" id="po-date" value="${esc(pu.date)}"></div></div>
        <div class="field"><label for="po-sup">Supplier</label><input class="in-text" id="po-sup" list="po-sups" value="${esc(pu.supplier)}"><datalist id="po-sups">${[...new Set(D.purchases.map(x => x.supplier).filter(Boolean))].map(s => `<option value="${esc(s)}">`).join("")}</datalist></div>
        <div class="section-h" style="margin:4px 0 6px"><h2 style="font-size:15px">Items</h2><button class="link" id="po-add">+ Add item</button></div>
        ${pu.items.length ? `<div class="list">${L.map((i, k) => { const p = D.P.get(i.pid); return `<div class="li" style="align-items:flex-start"><div class="grow"><div class="t" style="font-size:14px">${esc(pname(p, i.v))}</div>
          <div class="row" style="margin-top:6px;gap:6px"><input class="in-text num" style="width:64px;min-height:44px;padding:6px 8px" id="q-${k}" data-q="${k}" inputmode="numeric" value="${i.qty}" aria-label="Quantity"><span class="muted">×</span>
          <input class="in-text num" style="width:110px;min-height:44px;padding:6px 8px" id="u-${k}" data-u="${k}" inputmode="decimal" value="${i.unit}" aria-label="Unit cost" placeholder="unit cost"></div>
          <div class="s" style="margin-top:4px">Landed: <b class="num" style="color:var(--ink)" id="ld-${k}">${peso(i.landed)}</b> each${p && p.price ? ` · sells ${peso(p.price)} (${((p.price - i.landed) / p.price * 100).toFixed(0)}%)` : ""}</div></div>
          <button class="x" data-rm="${k}" aria-label="Remove">${ic("x")}</button></div>`; }).join("")}</div>` : `<div class="note">Add the products in this delivery.</div>`}
        <div class="sep"></div>
        <div class="two"><div class="field"><label for="po-ship">Shipping (all)</label><input class="in-text num" id="po-ship" inputmode="decimal" value="${esc(pu.shipping)}" placeholder="0"></div><div class="field"><label for="po-oth">Other charges</label><input class="in-text num" id="po-oth" inputmode="decimal" value="${esc(pu.other)}" placeholder="customs, fees"></div></div>
        <div class="lbl" style="margin-bottom:6px">Spread charges by</div><div class="seg" style="margin-bottom:12px"><button class="chip" data-al="value" aria-pressed="${pu.alloc !== "qty"}">Item value</button><button class="chip" data-al="qty" aria-pressed="${pu.alloc === "qty"}">Number of items</button></div>
        <div class="lbl" style="margin-bottom:6px">Paid from</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(a => `<button class="chip" data-pf="${a}" aria-pressed="${pu.paidFrom === a}">${ACCT_SHORT(a)}</button>`).join("")}<button class="chip" data-pf="" aria-pressed="${!pu.paidFrom}">Not yet / elsewhere</button></div>
        <div class="field"><label for="po-notes">Notes</label><input class="in-text" id="po-notes" value="${esc(pu.notes)}" placeholder="e.g. VND rate used"></div>
        <div class="card" style="background:var(--surface-2)"><div class="totals" id="po-tot">${poTotals(L, pu)}</div></div>
        <div class="err" id="po-err" style="margin:8px 0"></div>
        <div class="btns"><button class="btn" id="po-draft">Save draft</button><button class="btn primary" id="po-recv" style="flex:1.6">Receive into stock</button></div>
        ${existing ? `<button class="btn danger block" id="po-del" style="margin-top:10px">Delete draft</button>` : ""}`;
      wire();
    });
    const read = () => { if (locked) return; pu.ref = $("#po-ref", po).value.trim(); pu.date = $("#po-date", po).value; pu.supplier = $("#po-sup", po).value.trim(); pu.shipping = num($("#po-ship", po).value) || ""; pu.other = num($("#po-oth", po).value) || ""; pu.notes = $("#po-notes", po).value.trim(); };
    const wire = () => {
      if (locked) {
        $("#po-undo", po).onclick = () => confirmSheet("Undo restock?", `These items come back out of stock. Product costs that were averaged in stay as they are — fix them by hand if needed.`, "Undo restock", async () => { await PJ.remove(existing.id); toast("Restock removed"); }, true);
        return;
      }
      $$("input", po).forEach(x => { if (!x.dataset.q && !x.dataset.u) x.oninput = () => { read(); upd(); }; });
      $$("[data-q]", po).forEach(x => x.oninput = () => { pu.items[+x.dataset.q].qty = Math.max(0, Math.round(num(x.value))); upd(); });
      $$("[data-u]", po).forEach(x => x.oninput = () => { pu.items[+x.dataset.u].unit = r2(num(x.value)); upd(); });
      $$("[data-rm]", po).forEach(x => x.onclick = () => { pu.items.splice(+x.dataset.rm, 1); read(); draw(); });
      $$("[data-al]", po).forEach(x => x.onclick = () => { pu.alloc = x.dataset.al; read(); draw(); });
      $$("[data-pf]", po).forEach(x => x.onclick = () => { pu.paidFrom = x.dataset.pf; read(); draw(); });
      $("#po-add", po).onclick = () => { read(); const snap = pu; productPicker("Add to restock", (pid, v) => { const p = PJ.derive().P.get(pid); const prev = snap.items.find(i => i.pid === pid && i.v === v);
          if (prev) prev.qty++; else snap.items.push({pid, v, qty: 1, unit: r2(p?.lastUnit || p?.cost || 0)}); reopen(snap); }, () => reopen(snap), {noKits: true}); };
      $("#po-draft", po).onclick = async () => { read(); await save("draft"); };
      $("#po-recv", po).onclick = () => { read(); if (!pu.items.length || pu.items.some(i => !i.qty)) return $("#po-err", po).textContent = "Add items with a quantity first.";
        if (pu.items.some(i => !i.unit)) return $("#po-err", po).textContent = "Every item needs its unit cost.";
        confirmSheet("Receive into stock?", `${pu.items.reduce((t, i) => t + i.qty, 0)} units go into stock and each product's cost is updated to the average landed cost.`, "Receive", () => save("received")); };
      if ($("#po-del", po)) $("#po-del", po).onclick = async () => { await PJ.remove(existing.id); closeSheet(); toast("Draft deleted"); };
    };
    const upd = () => { const L = PJ.landed(pu); L.forEach((i, k) => { const el = $("#ld-" + k, po); if (el) el.textContent = peso(i.landed); }); const t = $("#po-tot", po); if (t) t.innerHTML = poTotals(L, pu); };
    const save = async status => {
      const D = PJ.derive(); const L = PJ.landed(pu);
      const data = {...pu, shipping: num(pu.shipping), other: num(pu.other), status, items: L.map(i => ({pid: i.pid, v: i.v || "", qty: +i.qty, unit: r2(i.unit), landed: i.landed}))};
      if (status === "received") {
        data.receivedAt = new Date().toISOString();
        const byP = new Map(); for (const i of data.items) { const e = byP.get(i.pid) || {q: 0, v: 0, unit: 0}; e.q += i.qty; e.v += i.qty * i.landed; e.unit = i.unit; byP.set(i.pid, e); }
        const ups = [];
        for (const [pid, e] of byP) { const p = D.P.get(pid); if (!p) continue; const q0 = Math.max(0, D.stockOf(pid)); const c0 = +p.cost || 0;
          const cost = r2((q0 * c0 + e.v) / (q0 + e.q)); ups.push({kind: "pcost", id: await PJ.uuidFrom("pcost:" + pid), data: {pid, cost, lastUnit: e.unit}}); }
        await PJ.putMany([{kind: "purchase", id: existing?.id || PJ.uuid(), data}, ...ups]);
      } else await PJ.put("purchase", data, existing?.id);
      closeSheet(); toast(status === "received" ? "Received — stock and costs updated" : "Draft saved");
    };
    draw();
  });
  function reopen(snap) { purchaseSheet(existing, snap); }
}

/* ---- consignment ---- */
function consignScreen(D) {
  const sales = D.consignors.reduce((t, c) => t + c.sales, 0), earned = D.consignors.reduce((t, c) => t + c.earned, 0);
  return `${subHead("Consignment", `<button class="btn" data-act="new-consignor">${ic("plus")} Add</button>`)}
    <p class="note">Other people's items you sell for them. In <b>Sell</b>, tap <b>Consigned</b> and type the name and price. The shop's profit is always ${PJ.CONSIGN_CUT}% of the price; the rest is owed to the item's owner.</p>
    <section class="hero"><div class="eyebrow">You owe consignors</div><div class="big warn">${peso(D.consignDue)}</div>
      <div class="muted">Sold ${peso(r2(sales))} so far · your profit ${peso(r2(sales - earned))}</div></section>
    ${D.consignors.length ? `<div class="card"><div class="list">${D.consignors.map(c => `<button class="li" data-con="${esc(c.key)}"><span class="thumb">${esc(c.name ? initials(c.name) : "?")}</span>
      <span class="grow"><span class="t ell" style="display:block">${esc(conName(c))}</span><span class="s">${c.sold} sold · paid out ${peso(c.paid)}</span></span>
      <span class="amt ${c.due > 0 ? "warn" : "good"}">${c.due > 0 ? peso(c.due) : "✓"}</span></button>`).join("")}</div></div>`
      : `<div class="empty">No consignors yet. Tap Add to put in the first one.</div>`}`;
}
function consignorSheet(key) {
  const D = PJ.derive(); const c = D.consignors.find(x => x.key === key); if (!c) return;
  const hist = [...c.lines.map((l, k) => ({d: l.date, h: `<button class="li" data-cline="${k}"><span class="grow"><span class="t">Sold ${l.qty} × ${esc(l.name)}</span><span class="s" style="display:block">${fdate(l.date)} · #${esc(l.no)} · sold at ${peso(l.price)}</span></span><span class="amt warn">+${peso(l.owe)}</span></button>`})),
    ...c.payouts.map(p => ({d: p.date, h: `<button class="li" data-pout="${p.id}"><span class="grow"><span class="t good">Paid out · ${esc(p.method || "")}</span><span class="s" style="display:block">${fdate(p.date)}${p.notes ? " · " + esc(p.notes) : ""}</span></span><span class="amt good">−${peso(p.amount)}</span></button>`}))].sort((a, b) => (b.d || "").localeCompare(a.d || ""));
  openSheet(conName(c), `
    <section class="hero"><div class="eyebrow">You owe</div><div class="big ${c.due > 0 ? "warn" : "good"}">${c.due > 0 ? peso(c.due) : "Nothing"}</div>
      <div class="note">${c.sold} sold for ${peso(c.sales)} · their share ${peso(c.earned)} · paid out ${peso(c.paid)} · your ${PJ.CONSIGN_CUT}% ${peso(r2(c.sales - c.earned))}</div></section>
    <div class="btns"><button class="btn primary" id="cn-pay">Record payout</button><button class="btn" id="cn-share">${ic("share")} Send statement</button></div>
    <div class="section-h" style="margin-top:16px"><h2 style="font-size:15px">History</h2><span class="note">tap a sold item to change its owner</span></div>
    <div class="list">${hist.map(h => h.h).join("") || `<div class="note">Nothing sold yet.</div>`}</div>
    ${c.rec && !hist.length ? `<button class="btn danger block" id="cn-x">Remove from the list</button>` : ""}`, b => {
    if ($("#cn-x", b)) $("#cn-x", b).onclick = async () => { await PJ.remove(c.rec); closeSheet(true); toast("Removed"); render(); };
    $("#cn-pay", b).onclick = () => payoutSheet(c);
    $("#cn-share", b).onclick = () => shareText(`${D.settings.shopName} — consignment statement for ${conName(c)}\n${today()}\n\nSold:\n${c.lines.map(l => `• ${fdate(l.date)}: ${l.qty} × ${l.name} at ${peso(l.price)} — your share ${peso(l.owe)}`).join("\n") || "• nothing yet"}\n\nYour share: ${peso(c.earned)}\nPaid to you: ${peso(c.paid)}\nBalance due to you: ${peso(Math.max(0, c.due))}`, "Consignment statement");
    $$("[data-cline]", b).forEach(x => x.onclick = () => consignOwnerSheet(c, c.lines[+x.dataset.cline]));
    $$("[data-pout]", b).forEach(x => x.onclick = () => payoutSheet(c, c.payouts.find(p => p.id === x.dataset.pout)));
  });
}
// the owner's name can be left out at the counter; it is filled in or corrected here
function consignOwnerSheet(c, l) {
  openSheet("Who owns it?", `<p class="note">${l.qty} × ${esc(l.name)} · ${fdate(l.date)} · they get ${peso(l.owe)}</p>
    <div class="field"><label for="co-own">Owner's name</label><input class="in-text" id="co-own" list="co-owns" value="${esc(c.name)}" autocomplete="off"><datalist id="co-owns">${PJ.derive().consignors.filter(x => x.name).map(x => `<option value="${esc(x.name)}">`).join("")}</datalist></div>
    <button class="btn primary block" id="co-owk">Save</button>`, b => {
    $("#co-owk", b).onclick = async () => { const name = $("#co-own", b).value.trim(); const rec = PJ.get(l.sale); if (!rec) return closeSheet();
      await PJ.put("sale", {...rec.data, items: rec.data.items.map(i => i.pid === l.pid ? {...i, consignor: name} : i)}, l.sale);
      closeSheet(true); toast("Saved"); render(); consignorSheet(PJ.custKey(name) || "-"); };
  });
}
function payoutSheet(c, edit) {
  let method = edit?.method || "Cash";
  openSheet(edit ? "Edit payout" : "Pay " + conName(c), `
    <div class="field"><label for="po-a">Amount paid to them</label><input class="in-text in-money" id="po-a" inputmode="decimal" value="${edit ? edit.amount : c.due > 0 ? c.due : ""}"></div>
    <div class="lbl" style="margin-bottom:6px">Paid with</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(m => `<button class="chip" data-m="${m}" aria-pressed="${m === method}">${ACCT_SHORT(m)}</button>`).join("")}</div>
    <div class="two"><div class="field"><label for="po-d">Date</label><input class="in-text" type="date" id="po-d" value="${edit?.date || today()}"></div>
      <div class="field"><label for="po-n">Note</label><input class="in-text" id="po-n" value="${esc(edit?.notes || "")}" placeholder="Ref no. etc."></div></div>
    <div class="err" id="po-err"></div><button class="btn primary block" id="po-ok">Save payout</button>
    ${edit ? `<button class="btn danger block" id="po-x" style="margin-top:10px">Delete payout</button>` : ""}`, b => {
    $$("[data-m]", b).forEach(x => x.onclick = () => { method = x.dataset.m; $$("[data-m]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    $("#po-ok", b).onclick = async () => { const amount = r2(num($("#po-a", b).value)); if (amount <= 0) return $("#po-err", b).textContent = "Enter the amount.";
      await PJ.put("payout", {consignor: c.name, amount, method, date: $("#po-d", b).value || today(), notes: $("#po-n", b).value.trim(), by: S.member.name || S.member.email, at: edit?.at || new Date().toISOString()}, edit?.id);
      closeSheet(true); toast(`${peso(amount)} paid out`); consignorSheet(c.key); };
    if ($("#po-x", b)) $("#po-x", b).onclick = async () => { await PJ.remove(edit.id); closeSheet(true); toast("Payout deleted"); consignorSheet(c.key); };
  });
}

/* ---- pre-orders ---- */
const PRE_ST = {open: ["Waiting", "low"], arrived: ["Arrived", "ok"], done: ["Picked up", ""], cancelled: ["Cancelled", "out"]};
function preordersScreen(D) {
  const shown = U.preAll ? D.preorders : D.openPre;
  return `${subHead("Pre-orders", `<button class="btn primary" data-act="new-pre">${ic("plus")} New</button>`)}
    <p class="note" style="margin:0">For things you don't keep in stock, like shoes in a customer's size. Take a deposit, order it, then ring it up when it arrives. The deposit comes off what they pay.</p>
    <section class="hero"><div class="eyebrow">Deposits held</div><div class="big">${peso(D.deposits)}</div><div class="muted" style="font-size:13px">${D.openPre.length} open pre-order${D.openPre.length === 1 ? "" : "s"}</div></section>
    ${shown.length ? `<div class="card" style="padding:2px 12px"><div class="list">${shown.map(p => `<button class="li" data-pre="${p.id}"><span class="thumb" style="font-size:13px">${esc(initials(p.customer))}</span>
      <span class="grow"><span class="t ell" style="display:block">${esc(p.customer)} · ${esc(p.item)}</span><span class="s">${fdate(p.date)}${p.qty > 1 ? ` · ${p.qty} pcs` : ""}${p.details ? " · " + esc(p.details) : ""}</span></span>
      <span class="right"><span class="amt" style="display:block">${peso(p.price * (p.qty || 1))}</span><span class="badge ${PRE_ST[p.status]?.[1] || ""}">${PRE_ST[p.status]?.[0] || p.status}</span></span></button>`).join("")}</div></div>`
      : `<div class="empty">No ${U.preAll ? "" : "open "}pre-orders.</div>`}
    ${D.preorders.length > D.openPre.length ? `<button class="link" id="pre-all">${U.preAll ? "Show open only" : "Show finished ones too"}</button>` : ""}`;
}
function preorderSheet(e) {
  const D = PJ.derive(); const isNew = !e || !!e._new; if (e && e._new) e = null;
  const p = e ? {...e} : {customer: "", item: "", pid: "", v: "", details: "", qty: 1, price: "", deposit: "", depMethod: "Cash", date: today(), notes: "", status: "open"};
  const custs = D.customers.map(x => x.name); const lockDep = !isNew && !isOwner();
  const body = () => isNew || p.status === "open" || p.status === "arrived" ? `
    <div class="field"><label for="pr-c">Customer</label><input class="in-text" id="pr-c" list="pr-cl" value="${esc(p.customer)}" autocomplete="off"><datalist id="pr-cl">${custs.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
    <div class="field"><label for="pr-i">Item</label><div class="row"><input class="in-text grow" id="pr-i" value="${esc(p.item)}" placeholder="e.g. Asics Gel-Resolution, white"><button class="btn" id="pr-pick" style="white-space:nowrap">${p.pid ? "Change" : "From stock list"}</button></div>
      ${p.pid ? `<div class="s" style="margin-top:4px">Linked to <b>${esc(pname(D.P.get(p.pid), p.v))}</b></div>` : ""}</div>
    <div class="two"><div class="field"><label for="pr-d2">Size / color / details</label><input class="in-text" id="pr-d2" value="${esc(p.details)}" placeholder="e.g. US 9"></div>
      <div class="field"><label for="pr-q">Quantity</label><input class="in-text num" id="pr-q" inputmode="numeric" value="${esc(p.qty)}"></div></div>
    <div class="two"><div class="field"><label for="pr-p">Price each</label><input class="in-text num" id="pr-p" inputmode="decimal" value="${esc(p.price)}"></div>
      <div class="field"><label for="pr-dp">Deposit paid</label><input class="in-text num" id="pr-dp" inputmode="decimal" value="${esc(p.deposit)}" placeholder="0"${lockDep ? " readonly" : ""}></div></div>${lockDep ? `<p class="note" style="margin-top:-6px">Only the owner can change the deposit or cancel a pre-order.</p>` : ""}
    <div class="lbl" style="margin-bottom:6px">Deposit paid by</div><div class="seg" style="margin-bottom:12px">${METHODS.map(m => `<button class="chip" data-m="${m}" aria-pressed="${m === p.depMethod}"${lockDep ? " disabled" : ""}>${m}</button>`).join("")}</div>
    <div class="field"><label for="pr-n">Note</label><input class="in-text" id="pr-n" value="${esc(p.notes)}" placeholder="e.g. ordered from supplier Dec 9, ETA 2 weeks"></div>
    <div class="err" id="pr-err"></div>
    <button class="btn primary block" id="pr-save">${isNew ? "Save pre-order" : "Save changes"}</button>
    ${!isNew ? `<div class="btns" style="margin-top:10px">${p.status === "open" ? `<button class="btn" id="pr-arr">Mark arrived</button>` : ""}<button class="btn primary" id="pr-ring">${ic("cart")} Ring up pickup</button></div>
      ${isOwner() ? `<button class="btn danger block" id="pr-can" style="margin-top:10px">Cancel pre-order</button>` : ""}` : ""}${!isNew && isOwner() ? `<button class="link" id="pr-del" style="display:block;margin:12px auto 0;color:var(--bad)">${ic("x")} Delete pre-order completely</button>` : ""}`
    : `<div class="card" style="background:var(--surface-2)"><div class="t">${esc(p.item)}${p.details ? " · " + esc(p.details) : ""}</div><div class="note">${esc(p.customer)} · ${fdate(p.date)} · ${PRE_ST[p.status]?.[0]}${p.cancelNote ? " · " + esc(p.cancelNote) : ""}</div></div>
       ${p.status === "cancelled" ? `<button class="btn block" id="pr-reopen" style="margin-top:10px">Reopen</button>` : ""}${isOwner() ? `<button class="link" id="pr-del" style="display:block;margin:12px auto 0;color:var(--bad)">${ic("x")} Delete pre-order completely</button>` : ""}`;
  openSheet(isNew ? "New pre-order" : "Pre-order", body(), b => {
    const read = () => { if (!$("#pr-c", b)) return; p.customer = $("#pr-c", b).value.trim(); p.item = $("#pr-i", b).value.trim(); p.details = $("#pr-d2", b).value.trim();
      p.qty = Math.max(1, Math.round(num($("#pr-q", b).value) || 1)); p.price = r2(num($("#pr-p", b).value)); if (!lockDep) p.deposit = r2(num($("#pr-dp", b).value)); p.notes = $("#pr-n", b).value.trim(); };
    const save = async (extra = {}) => { const {id, _new, ...data} = {at: new Date().toISOString(), ...p, ...extra}; await PJ.put("preorder", data, e?.id); };
    $$("[data-m]", b).forEach(x => x.onclick = () => { p.depMethod = x.dataset.m; $$("[data-m]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    if ($("#pr-pick", b)) $("#pr-pick", b).onclick = () => { read(); const snap = {...p}; productPicker("Link an item", (pid, v) => { const pr = PJ.derive().P.get(pid);
      Object.assign(snap, {pid, v, item: snap.item || pname(pr), price: snap.price || +pr?.price || ""}); preorderSheet(isNew ? {...snap, _new: true} : {...snap, id: e.id}); }, () => preorderSheet(isNew ? {...snap, _new: true} : e)); };
    if ($("#pr-save", b)) $("#pr-save", b).onclick = async () => { read();
      if (!p.customer) return $("#pr-err", b).textContent = "Whose order is it?";
      if (!p.item) return $("#pr-err", b).textContent = "What did they order?";
      if (!p.price) return $("#pr-err", b).textContent = "Add the price.";
      if (p.deposit > p.price * p.qty) return $("#pr-err", b).textContent = "The deposit is more than the price.";
      await save(); closeSheet(); toast(isNew ? "Pre-order saved" : "Saved"); };
    if ($("#pr-arr", b)) $("#pr-arr", b).onclick = async () => { read(); await save({status: "arrived", arrivedAt: today()}); closeSheet(); toast("Marked arrived — let the customer know"); };
    if ($("#pr-ring", b)) $("#pr-ring", b).onclick = () => { read(); const go = (pid, v) => { const pr = PJ.derive().P.get(pid);
        U.cart = newCart(); U.cart.items.push({pid, v: v || "", qty: p.qty, price: p.price || +pr?.price || 0}); U.cart.customer = p.customer;
        U.cart.deposit = p.deposit || 0; U.cart.depMethod = p.depMethod; U.cart.preorder = e.id; U.cart.notes = "Pre-order: " + p.item + (p.details ? " " + p.details : "");
        saveCart(); closeSheet(true); U.tab = "sell"; U.sub = null; pref.set("tab", "sell"); render(); checkoutSheet(); };
      if (p.pid && PJ.derive().P.get(p.pid)) go(p.pid, p.v);
      else { const snap = {...p}; closeSheet(true); toast("Add the item to stock first if it isn't listed yet"); productPicker("Which item arrived?", (pid, v) => { p.pid = pid; p.v = v; go(pid, v); }, () => preorderSheet({...e, ...snap})); } };
    if ($("#pr-can", b)) $("#pr-can", b).onclick = () => confirmSheet("Cancel pre-order?", `${p.deposit ? `Give back the ${peso(p.deposit)} deposit if you're refunding it. ` : ""}This drops it from your open pre-orders.`, "Cancel pre-order", async () => { await save({status: "cancelled", cancelledAt: today()}); toast("Pre-order cancelled"); }, true);
    if ($("#pr-reopen", b)) $("#pr-reopen", b).onclick = async () => { await save({status: "open"}); closeSheet(); toast("Reopened"); };
    if ($("#pr-del", b)) $("#pr-del", b).onclick = () => confirmSheet("Delete pre-order?", "It's removed completely, including its deposit from the cash balances. Use this for test entries; use Cancel for real ones.", "Delete", async () => { await PJ.remove(e.id); toast("Pre-order deleted"); }, true);
  });
}

/* ---- count stock (fast physical count) ---- */
/* ---- new items found during a count (staff give name, price, quantity; the owner adds the cost) ---- */
const countTotal = () => Object.keys(U.counts).length + U.newItems.length;
// category picker: tap a chip, or tap New to type one (phones don't show datalist suggestions reliably)
function catField(id, cats, val) {
  val = val || ""; const list = [...new Set([...cats, ...(val ? [val] : [])])].filter(Boolean);
  return `<div class="field"><div class="lbl" style="margin-bottom:6px">Category</div>
    <div class="seg" data-catfor="${id}">${list.map(c => `<button type="button" class="chip" data-catv="${esc(c)}" aria-pressed="${c === val}">${cic(c)}${esc(c)}</button>`).join("")}<button type="button" class="chip" data-catnew aria-pressed="false">${ic("plus")} New</button></div>
    <input class="in-text" id="${id}" value="${esc(val)}" placeholder="Type the new category" autocomplete="off" style="margin-top:8px" hidden></div>`;
}
function wireCat(b, id) {
  const box = b.querySelector(`[data-catfor="${id}"]`); const inp = $("#" + id, b); if (!box || !inp) return;
  const chips = () => [...box.querySelectorAll("[data-catv]")];
  chips().forEach(x => x.onclick = () => { const on = x.getAttribute("aria-pressed") === "true";
    chips().forEach(y => y.setAttribute("aria-pressed", "false")); box.querySelector("[data-catnew]").setAttribute("aria-pressed", "false");
    if (!on) x.setAttribute("aria-pressed", "true"); inp.value = on ? "" : x.dataset.catv; inp.hidden = true; buzz(6); });
  box.querySelector("[data-catnew]").onclick = e => { chips().forEach(y => y.setAttribute("aria-pressed", "false")); e.currentTarget.setAttribute("aria-pressed", "true");
    inp.value = ""; inp.hidden = false; inp.focus(); };
}
function newItemSheet(idx, mode) {
  const dl = mode === "delivery";
  const D = PJ.derive(); const own = isOwner(); const it = idx != null ? {...U.newItems[idx]} : {name: "", brand: "", category: "", price: "", cost: "", qty: "", photo: ""};
  const cats = [...new Set([...D.settings.categories, ...categories(D)])];
  openSheet(idx != null ? "Edit new item" : "New item", `<p class="note" style="margin-top:-6px">${own ? "Not in the app yet? Add it here with its count." : (dl ? "Not in the app yet? Add it here. You can sell it right away; the owner adds the cost." : "Not in the app yet? Add it here. The owner adds the cost when approving.")}</p>
    <div class="row" style="gap:12px;margin-bottom:10px"><label class="thumb" style="width:84px;height:84px;border-radius:16px;cursor:pointer;flex:none" id="ni-ph">${it.photo ? `<img src="${esc(it.photo)}" alt="">` : ic("camera")}<input type="file" accept="image/*" capture="environment" id="ni-cam" hidden></label>
      <label class="btn grow" style="cursor:pointer">${ic("camera")} ${it.photo ? "Retake photo" : "Take photo"}<input type="file" accept="image/*" capture="environment" id="ni-cam2" hidden></label></div>
    <div class="field"><label for="ni-n">Name</label><input class="in-text" id="ni-n" value="${esc(it.name)}" placeholder="e.g. Selkirk Pro S1 balls (3-pack)"></div>
    <div class="field"><label for="ni-b">Brand</label><input class="in-text" id="ni-b" value="${esc(it.brand)}"></div>
    ${catField("ni-c", cats, it.category)}
    <div class="two"><div class="field"><label for="ni-p">Selling price</label><input class="in-text num" id="ni-p" inputmode="decimal" value="${esc(it.price)}"></div>
      <div class="field"><label for="ni-q">${dl ? "How many came in" : "How many on the shelf"}</label><input class="in-text num" id="ni-q" inputmode="numeric" value="${esc(it.qty)}"></div></div>
    ${own ? `<div class="field"><label for="ni-k">Cost each (landed)</label><input class="in-text num" id="ni-k" inputmode="decimal" value="${esc(it.cost)}"></div>` : ""}
    <div class="err" id="ni-err"></div>
    <button class="btn primary block" id="ni-ok">${idx != null ? "Save" : dl ? "Add to stock" : "Add to count"}</button>
    ${idx != null ? `<button class="btn danger block" id="ni-del" style="margin-top:10px">Remove</button>` : ""}`, b => {
    const onPhoto = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { it.photo = await compressPhoto(f); const box = $("#ni-ph", b); const inp = $("#ni-cam", b); box.innerHTML = `<img src="${esc(it.photo)}" alt="">`; box.appendChild(inp); } catch (ex) { toast(ex.message, true); } };
    $("#ni-cam", b).onchange = onPhoto; $("#ni-cam2", b).onchange = onPhoto; wireCat(b, "ni-c");
    $("#ni-ok", b).onclick = () => {
      const v = {...it, name: $("#ni-n", b).value.trim(), brand: $("#ni-b", b).value.trim(), category: $("#ni-c", b).value.trim(), price: r2(num($("#ni-p", b).value)), qty: Math.max(0, Math.round(num($("#ni-q", b).value))), ...(own ? {cost: r2(num($("#ni-k", b).value))} : {})};
      if (!v.name) return $("#ni-err", b).textContent = "Give it a name.";
      if (D.products.some(p => p.name.trim().toLowerCase() === v.name.toLowerCase())) return $("#ni-err", b).textContent = dl ? "That item is already in the app — go back and pick \"More of something we sell\"." : "That item is already in the app — count it in the list instead.";
      if (!v.price) return $("#ni-err", b).textContent = "Add the selling price.";
      if (!v.qty) return $("#ni-err", b).textContent = "How many are there?";
      if (dl) { const {cost, ...n} = v; $("#ni-ok", b).disabled = true; const by = S.member.name || S.member.email, pid = PJ.uuid(), cid = PJ.uuid();
        return PJ.putMany([
          {kind: "product", id: pid, data: {name: n.name, brand: n.brand || "", category: n.category || "", model: "", sku: "", price: r2(n.price), low: 2, notes: `Added by ${by}`, photo: n.photo || "", variants: [], bundle: [], freebie: false}},
          {kind: "adjust", id: PJ.uuid(), data: {pid, v: "", qty: n.qty, reason: "Stock in", notes: `New item, ${n.qty} came in · added by ${by}`, date: today(), by, count: cid}},
          {kind: "count", id: cid, data: {type: "delivery", live: true, date: today(), at: new Date().toISOString(), lines: [], newItems: [{...n, pid}], status: "pending", by, byId: S.user.id}}])
          .then(() => { closeSheet(true); toast("Added — you can sell it now. The owner will check it."); buzz([20, 40, 20]); render(); }); }
      if (idx != null) U.newItems[idx] = v; else U.newItems.push(v);
      pref.set("newItems", U.newItems); closeSheet(true); render(); };
    if ($("#ni-del", b)) $("#ni-del", b).onclick = () => { U.newItems.splice(idx, 1); pref.set("newItems", U.newItems); closeSheet(true); render(); };
  });
}
// ONE stock-in screen for owner and staff: several items, quantities, supplier; the owner also types the cost per piece.
// Owner: saved as a received batch (FIFO cost). Staff: counts right away, the owner checks it and adds the cost.
function addStockSheet(opts) { stockInSheet(opts); }
function stockInSheet(opts = {}) {
  const own = isOwner(); const D0 = PJ.derive();
  const st = opts.working || (opts.draft ? {...JSON.parse(JSON.stringify(opts.draft)), lines: (opts.draft.items || []).map(i => ({pid: i.pid, v: i.v || "", qty: String(i.qty), unit: i.unit ? String(i.unit) : ""}))}
    : {supplier: "", date: today(), shipping: "", other: "", alloc: "value", paidFrom: "", notes: "", lines: []});
  if (opts.pid && !st.lines.length) { const p = D0.P.get(opts.pid); if (p) st.lines.push({pid: p.id, v: (p.variants || []).length ? null : "", qty: "1", unit: ""}); }
  let q = "", nu = null, extras = !!(num(st.shipping) || num(st.other) || st.paidFrom);
  const lastCost = p => p ? (+p.lastUnit || +p.nextCost || +p.cost || 0) : 0;
  openSheet("Stock in", `<div id="si"></div>`, b => {
    const box = $("#si", b);
    const pOf = l => l.nu ? {name: l.nu.name, category: l.nu.category, price: l.nu.price, variants: []} : PJ.derive().P.get(l.pid);
    const pieces = () => st.lines.reduce((t, l) => t + Math.max(0, Math.round(num(l.qty))), 0);
    const landedL = () => PJ.landed({items: st.lines.map(l => ({qty: Math.max(0, Math.round(num(l.qty))), unit: num(l.unit)})), shipping: num(st.shipping), other: num(st.other), alloc: st.alloc});
    const results = () => { const D = PJ.derive(); const t = q.trim().toLowerCase(); if (!t) return "";
      const hits = D.products.filter(p => !D.isKit(p) && [p.name, p.brand, p.model, p.sku, p.category].join(" ").toLowerCase().includes(t)).slice(0, 6);
      return `<div class="list si-res">${hits.map(p => `<button class="li" data-sip="${p.id}">${thumb(p)}<span class="grow"><span class="t ell" style="display:block">${esc(pname(p))}</span><span class="s">${D.stockOf(p.id)} on hand${own && lastCost(p) ? ` · last cost ${peso(lastCost(p))}` : ""}</span></span>${ic("plus")}</button>`).join("")}
        <button class="li" data-sinew>${`<span class="thumb">${ic("plus")}</span>`}<span class="grow"><span class="t" style="display:block">New item “${esc(q.trim())}”</span><span class="s">Not in the app yet</span></span></button></div>`; };
    const newForm = () => !nu ? "" : `<div class="card si-new" style="background:var(--surface-2)"><div class="section-h" style="margin:0 0 8px"><h2 style="font-size:15px">New item</h2><button class="link" id="sin-x" style="color:var(--muted)">Cancel</button></div>
      <div class="field"><label for="sin-n">Name</label><input class="in-text" id="sin-n" value="${esc(nu.name)}"></div>
      ${catField("sin-c", [...new Set([...D0.settings.categories, ...categories(D0)])], nu.category)}
      <div class="two"><div class="field"><label for="sin-p">Selling price</label><input class="in-text num" id="sin-p" inputmode="decimal" value="${esc(nu.price)}"></div>
        <div class="field"><label for="sin-b">Brand</label><input class="in-text" id="sin-b" value="${esc(nu.brand)}" placeholder="optional"></div></div>
      <div class="err" id="sin-err"></div><button class="btn primary block" id="sin-ok">${ic("plus")} Add to this stock in</button></div>`;
    const lineH = (l, k) => { const D = PJ.derive(); const p = pOf(l); const vs = p?.variants || [];
      const had = l.nu ? 0 : D.stockOf(l.pid, vs.length ? (l.v ?? "") : undefined); const lc = l.nu ? 0 : lastCost(p);
      return `<div class="li si-line" style="align-items:flex-start"><div class="grow">
        <div class="t" style="font-size:14.5px">${esc(l.nu ? l.nu.name : pname(p))}${l.nu ? ` <span class="badge ok">New</span>` : ""}</div>
        ${vs.length ? `<div class="seg" style="margin-top:6px">${vs.map(v => `<button class="chip" data-siv="${k}:${esc(v.name)}" aria-pressed="${l.v === v.name}" style="min-height:44px;padding:4px 10px">${esc(v.name)}</button>`).join("")}</div>` : ""}
        <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
          <div class="stepper big"><button data-sim="${k}" aria-label="Less">−</button><input class="cnt" id="siq-${k}" data-siq="${k}" inputmode="numeric" value="${esc(l.qty)}" aria-label="How many came in"><button data-sip1="${k}" aria-label="More">+</button></div>
          ${own ? `<label class="si-cost"><span class="note">Cost each ₱</span><input class="in-text num" id="siu-${k}" data-siu="${k}" inputmode="decimal" value="${esc(l.unit)}" placeholder="${lc ? lc : "0"}"></label>` : ""}</div>
        <div class="s" style="margin-top:4px">${l.nu ? "New item" : `Had ${had}${vs.length ? (l.v == null ? " · pick the colour" : " · tap another colour to add it too") : ""}`}${own && num(l.unit) && p?.price ? ` · sells ${peso(p.price)} (${((p.price - num(l.unit)) / p.price * 100).toFixed(0)}% margin)` : ""}</div></div>
        <button class="x" data-six="${k}" aria-label="Remove">${ic("x")}</button></div>`; };
    const totals = () => { const L = landedL(); const base = L.reduce((t, i) => t + i.qty * i.unit, 0), tot = L.reduce((t, i) => t + i.qty * i.landed, 0);
      return own && base ? `<div class="totals"><span class="muted">Items</span><span class="amt">${peso(base)}</span>${num(st.shipping) + num(st.other) ? `<span class="muted">Shipping + other</span><span class="amt">${peso(num(st.shipping) + num(st.other))}</span>` : ""}<span class="grand">Total cost</span><span class="amt grand">${peso(tot)}</span></div>` : ""; };
    const draw = () => keepFocus(() => { const D = PJ.derive(); const n = pieces();
      box.innerHTML = `<p class="note" style="margin-top:-6px">${own ? "Add everything that came in. Each delivery keeps its own cost, and the oldest pieces sell first (FIFO)." : "Add everything that came in. It counts right away; the owner checks it and adds the cost."}</p>
        <div class="two"><div class="field"><label for="si-sup">Supplier</label><input class="in-text" id="si-sup" list="si-sups" value="${esc(st.supplier)}" placeholder="optional"><datalist id="si-sups">${[...new Set(D.purchases.map(x => x.supplier).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>
          ${own ? `<div class="field"><label for="si-date">Date</label><input class="in-text" type="date" id="si-date" value="${esc(st.date)}"></div>` : `<div class="field"><label for="si-note">Receipt no. / note</label><input class="in-text" id="si-note" value="${esc(st.notes)}" placeholder="optional"></div>`}</div>
        <div class="search">${ic("search")}<input id="si-q" type="search" placeholder="Type an item to add" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></div>
        <div id="si-r">${results()}</div>${newForm()}
        <div class="list" style="margin-top:6px">${st.lines.map(lineH).join("") || `<div class="empty" style="padding:16px 8px">Search above to add items. Not in the app yet? Type its name and tap “New item”.</div>`}</div>
        ${own ? `${extras ? `<div class="sep"></div><div class="two"><div class="field"><label for="si-ship">Shipping (all)</label><input class="in-text num" id="si-ship" inputmode="decimal" value="${esc(st.shipping)}" placeholder="0"></div><div class="field"><label for="si-oth">Other charges</label><input class="in-text num" id="si-oth" inputmode="decimal" value="${esc(st.other)}" placeholder="0"></div></div>
          <div class="lbl" style="margin-bottom:6px">Spread charges by</div><div class="seg" style="margin-bottom:12px"><button class="chip" data-sial="value" aria-pressed="${st.alloc !== "qty"}">Item value</button><button class="chip" data-sial="qty" aria-pressed="${st.alloc === "qty"}">Number of items</button></div>
          <div class="lbl" style="margin-bottom:6px">Paid from</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(a => `<button class="chip" data-sipf="${a}" aria-pressed="${st.paidFrom === a}">${ACCT_SHORT(a)}</button>`).join("")}<button class="chip" data-sipf="" aria-pressed="${!st.paidFrom}">Not yet / elsewhere</button></div>`
          : `<button class="link" id="si-more" style="margin:6px 0">${ic("plus")} Shipping, other charges, paid from</button>`}
          <div id="si-tot">${totals()}</div>` : ""}
        <div class="err" id="si-err" style="margin:8px 0"></div>
        <button class="btn primary block" id="si-save" ${n ? "" : "disabled"} style="min-height:52px;font-size:16px">${n ? `Add ${n} piece${n === 1 ? "" : "s"} to stock` : "Add items first"}</button>
        ${own ? `<button class="link" id="si-draft" style="display:block;margin:10px auto 0">Save as draft (not arrived yet)</button>${opts.draft ? `<button class="link" id="si-del" style="display:block;margin:6px auto 0;color:var(--bad)">Delete draft</button>` : ""}` : ""}`;
      wire(); });
    const rd = () => { const g = id => $("#" + id, box); if (g("si-sup")) st.supplier = g("si-sup").value; if (g("si-date")) st.date = g("si-date").value || today(); if (g("si-note")) st.notes = g("si-note").value;
      if (g("si-ship")) st.shipping = g("si-ship").value; if (g("si-oth")) st.other = g("si-oth").value; };
    const upd = () => { const n = pieces(); const sv = $("#si-save", box); sv.disabled = !n; sv.textContent = n ? `Add ${n} piece${n === 1 ? "" : "s"} to stock` : "Add items first"; const t = $("#si-tot", box); if (t) t.innerHTML = totals(); };
    const addLine = pid => { const p = PJ.derive().P.get(pid); const ex = st.lines.find(l => l.pid === pid && !(p.variants || []).length);
      if (ex) ex.qty = String(Math.round(num(ex.qty)) + 1); else st.lines.push({pid, v: (p.variants || []).length ? null : "", qty: "1", unit: ""});
      q = ""; draw(); const k = st.lines.indexOf(ex || st.lines[st.lines.length - 1]); const f = $("#siq-" + k, box); if (f) { f.focus(); f.select(); } buzz(8); };
    const wire = () => {
      ["si-sup", "si-date", "si-note", "si-ship", "si-oth"].forEach(id => { const el = $("#" + id, box); if (el) el.oninput = () => { rd(); upd(); }; });
      $("#si-q", box).oninput = e => { q = e.target.value; $("#si-r", box).innerHTML = results(); wireRes(); };
      wireRes();
      if ($("#si-more", box)) $("#si-more", box).onclick = () => { rd(); extras = true; draw(); };
      $$("[data-sial]", box).forEach(x => x.onclick = () => { rd(); st.alloc = x.dataset.sial; draw(); });
      $$("[data-sipf]", box).forEach(x => x.onclick = () => { rd(); st.paidFrom = x.dataset.sipf; draw(); });
      $$("[data-siq]", box).forEach(x => x.oninput = () => { st.lines[+x.dataset.siq].qty = x.value; upd(); });
      $$("[data-siu]", box).forEach(x => x.oninput = () => { st.lines[+x.dataset.siu].unit = x.value; upd(); });
      $$("[data-sip1]", box).forEach(x => x.onclick = () => { const l = st.lines[+x.dataset.sip1]; l.qty = String(Math.max(0, Math.round(num(l.qty))) + 1); rd(); draw(); buzz(6); });
      $$("[data-sim]", box).forEach(x => x.onclick = () => { const l = st.lines[+x.dataset.sim]; l.qty = String(Math.max(1, Math.round(num(l.qty)) - 1)); rd(); draw(); });
      $$("[data-six]", box).forEach(x => x.onclick = () => { st.lines.splice(+x.dataset.six, 1); rd(); draw(); });
      $$("[data-siv]", box).forEach(x => x.onclick = () => { const [k, ...v] = x.dataset.siv.split(":"); const l = st.lines[+k]; const name = v.join(":");
        if (l.v == null || l.v === name) l.v = name;
        else { const ex = st.lines.find(o => o.pid === l.pid && o.v === name); if (ex) ex.qty = String(Math.round(num(ex.qty)) + 1); else st.lines.splice(+k + 1, 0, {pid: l.pid, v: name, qty: "1", unit: l.unit}); } // another colour gets its own line
        rd(); draw(); });
      if (nu) { wireCat(box, "sin-c"); $("#sin-x", box).onclick = () => { nu = null; draw(); };
        $("#sin-ok", box).onclick = () => { const it = {name: $("#sin-n", box).value.trim(), category: $("#sin-c", box).value.trim(), price: r2(num($("#sin-p", box).value)), brand: $("#sin-b", box).value.trim()};
          const err = $("#sin-err", box);
          if (!it.name) return err.textContent = "Give it a name.";
          if (PJ.derive().products.some(p => p.name.trim().toLowerCase() === it.name.toLowerCase()) || st.lines.some(l => l.nu && l.nu.name.toLowerCase() === it.name.toLowerCase())) return err.textContent = "That item is already in the app. Search for it instead.";
          if (!it.price) return err.textContent = "Add the selling price.";
          rd(); st.lines.push({nu: it, pid: "", v: "", qty: "1", unit: ""}); nu = null; q = ""; draw(); const f = $("#siq-" + (st.lines.length - 1), box); if (f) { f.focus(); f.select(); } }; }
      $("#si-save", box).onclick = () => { rd(); save("received"); };
      if ($("#si-draft", box)) $("#si-draft", box).onclick = () => { rd(); save("draft"); };
      if ($("#si-del", box)) $("#si-del", box).onclick = async () => { await PJ.remove(opts.draft.id); closeSheet(); toast("Draft deleted"); };
    };
    const wireRes = () => {
      $$("[data-sip]", box).forEach(x => x.onclick = () => { rd(); addLine(x.dataset.sip); });
      $$("[data-sinew]", box).forEach(x => x.onclick = () => { rd(); nu = {name: q.trim(), category: "", price: "", brand: ""}; q = ""; draw(); const f = $("#sin-p", box); if (f) f.focus(); });
    };
    const save = async status => {
      const err = $("#si-err", box); const D = PJ.derive();
      const lines = st.lines.map(l => ({...l, qty: Math.max(0, Math.round(num(l.qty)))})).filter(l => l.qty > 0);
      if (!lines.length) return err.textContent = "Add at least one item with a quantity.";
      if (lines.some(l => !l.nu && (D.P.get(l.pid)?.variants || []).length && l.v == null)) return err.textContent = "Pick the colour for each item that has colours.";
      const by = S.member.name || S.member.email; const items = []; const ids = new Map();
      for (const l of lines) if (l.nu && !ids.has(l.nu)) { const pid = PJ.uuid(); ids.set(l.nu, pid);
        items.push({kind: "product", id: pid, data: {name: l.nu.name, brand: l.nu.brand || "", category: l.nu.category || "", model: "", sku: "", price: r2(l.nu.price), low: 2, notes: own ? "" : `Added by ${by}`, photo: "", variants: [], bundle: [], freebie: false}}); }
      const pidOf = l => l.nu ? ids.get(l.nu) : l.pid;
      if (own) {
        const noCost = lines.filter(l => !num(l.unit) && !lastCost(D.P.get(l.pid)));
        if (status === "received" && noCost.length && !$("#si-save", box).dataset.sure) { $("#si-save", box).dataset.sure = 1;
          return err.textContent = `No cost yet for ${noCost.map(l => l.nu ? l.nu.name : pname(D.P.get(l.pid))).join(", ")}. Tap again to add at ₱0 (you can fix it later), or type the cost.`; }
        const its = lines.map(l => ({pid: pidOf(l), v: l.v || "", qty: l.qty, unit: r2(num(l.unit) || lastCost(D.P.get(l.pid)))}));
        const pu = {ref: st.ref || `IN-${(st.date || today()).replace(/-/g, "").slice(2)}${st.supplier ? " " + st.supplier : ""}`, supplier: st.supplier.trim(), date: st.date || today(), shipping: num(st.shipping), other: num(st.other), alloc: st.alloc, paidFrom: st.paidFrom || "", notes: (st.notes || "").trim(), status, items: []};
        pu.items = PJ.landed({...pu, items: its}).map(i => ({pid: i.pid, v: i.v, qty: i.qty, unit: i.unit, landed: i.landed}));
        if (status === "received") { pu.receivedAt = new Date().toISOString();
          const last = new Map(); for (const i of pu.items) last.set(i.pid, i);
          // pcost.cost stays the cost of stock that came in before FIFO; only new items take this batch's cost. lastUnit pre-fills the next stock in.
          for (const [pid, i] of last) { const prev = PJ.list("pcost").find(r => r.data.pid === pid); if (!i.unit && prev) continue;
            items.push({kind: "pcost", id: await PJ.uuidFrom("pcost:" + pid), data: {...(prev?.data || {}), pid, cost: prev ? +prev.data.cost || 0 : r2(i.landed), lastUnit: r2(i.unit)}}); } }
        items.push({kind: "purchase", id: opts.draft?.id || PJ.uuid(), data: pu});
      } else {
        const cid = PJ.uuid(); const at = new Date().toISOString(); const note = [st.supplier.trim(), (st.notes || "").trim()].filter(Boolean).join(" · ");
        for (const l of lines) items.push({kind: "adjust", id: PJ.uuid(), data: {pid: pidOf(l), v: l.v || "", qty: l.qty, reason: "Stock in", notes: `${l.nu ? "New item, " : "Received "}${l.qty} by ${by}${note ? " · " + note : ""}`, date: today(), at, by, count: cid, ...(st.supplier.trim() ? {supplier: st.supplier.trim()} : {})}});
        items.push({kind: "count", id: cid, data: {type: "delivery", live: true, date: today(), at, by, byId: S.user.id, status: "pending", ...(note ? {note} : {}), ...(st.supplier.trim() ? {supplier: st.supplier.trim()} : {}),
          lines: lines.filter(l => !l.nu).map(l => { const p = D.P.get(l.pid); const cur = D.stockOf(l.pid, (p?.variants || []).length ? l.v : ""); return {pid: l.pid, v: l.v || "", expected: cur, counted: cur + l.qty}; }),
          newItems: lines.filter(l => l.nu).map(l => ({name: l.nu.name, brand: l.nu.brand || "", category: l.nu.category || "", price: r2(l.nu.price), qty: l.qty, photo: "", pid: pidOf(l)}))}});
      }
      $("#si-save", box).disabled = true; await PJ.putMany(items); closeSheet(true); buzz([20, 40, 20]);
      const n = lines.reduce((t, l) => t + l.qty, 0);
      toast(status === "draft" ? "Draft saved" : own ? `${n} piece${n === 1 ? "" : "s"} added to stock` : `${n} piece${n === 1 ? "" : "s"} added — the owner will check it`); render();
    };
    draw();
    if (!st.lines.length) setTimeout(() => $("#si-q", box)?.focus(), 250);
  });
}

// turn approved new items into real products with their cost and opening stock
async function createNewItems(items, by, date) {
  const out = [];
  for (const n of items) {
    const id = PJ.uuid();
    out.push({kind: "product", id, data: {name: n.name, brand: n.brand || "", category: n.category || "", model: "", sku: "", price: r2(n.price), low: 2, notes: "", photo: n.photo || "", variants: [], bundle: [], freebie: false}});
    out.push({kind: "pcost", id: await PJ.uuidFrom("pcost:" + id), data: {pid: id, cost: r2(n.cost || 0)}});
    out.push({kind: "adjust", id: PJ.uuid(), data: {pid: id, v: "", qty: n.qty, reason: "Stock count (new item)", notes: `Counted ${n.qty}${by ? " by " + by : ""}`, date: date || today(), by: S.member.name || S.member.email}});
  }
  return out;
}

function countScreen(D) {
  const own = isOwner(); const q = U.cntQ.trim().toLowerCase();
  const rows = [];
  for (const p of D.products) {
    if (D.isKit(p)) continue;
    if (q && ![p.name, p.brand, p.model, p.category].join(" ").toLowerCase().includes(q)) continue;
    const vs = p.variants || [];
    if (vs.length) { for (const v of vs) rows.push({p, v: v.name, color: v.color}); if (D.stockOf(p.id, "")) rows.push({p, v: "", un: true}); }
    else rows.push({p, v: ""});
  }
  const groups = new Map(); for (const r of rows) { const g = r.p.freebie ? "Freebie items" : r.p.category || "Other"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
  const changed = countTotal(); const pend = D.counts.filter(c => c.status === "pending").length;
  return `${subHead("Count stock")}
    ${own && pend ? `<button class="quick" data-act="review-counts" style="border-color:var(--warn)"><span><b>${pend} staff stock update${pend > 1 ? "s" : ""} to approve</b><span class="note" style="display:block">Check the differences, then approve or reject</span></span>${ic("chev")}</button>` : ""}
    <p class="note" style="margin:0">${own ? "Type or tap what's actually on the shelf. Only items you touch are saved." : "Count each shelf and tap + or type the number. Skip anything you didn't count. Your count goes to the owner to approve."}</p>
    <div class="search">${ic("search")}<input id="cnt-q" type="search" placeholder="Search" value="${esc(U.cntQ)}" autocomplete="off"></div>
    <div class="card" style="padding:6px 12px"><div class="section-h" style="margin:6px 0"><h2 style="font-size:15px">New items</h2><button class="link" data-act="new-item">${ic("plus")} Add new item</button></div>
      ${U.newItems.length ? `<div class="list">${U.newItems.map((n, i) => `<button class="li" data-ni="${i}" style="padding:8px 2px">${n.photo ? `<span class="thumb"><img src="${esc(n.photo)}" alt=""></span>` : `<span class="thumb">${esc(initials(n.name))}</span>`}<span class="grow"><span class="t ell" style="display:block;font-size:14.5px">${esc(n.name)}</span><span class="s">${peso(n.price)}${own && n.cost ? ` · cost ${peso(n.cost)}` : ""}${n.category ? " · " + esc(n.category) : ""}</span></span><span class="badge ok">${n.qty}</span></button>`).join("")}</div>`
        : `<p class="note" style="margin:0 0 8px">Found something on the shelf that isn't in the app? Add it here with its price and count.</p>`}</div>
    ${rows.length ? [...groups].map(([g, rs]) => `<div class="group-h" style="margin-bottom:-8px">${esc(g)}</div><div class="card" style="padding:2px 12px"><div class="list cols">${rs.map(r => { const k = r.p.id + "|" + r.v; const cur = D.stockOf(r.p.id, (r.p.variants || []).length ? r.v : ""); const val = U.counts[k] ?? "";
      return `<div class="li" style="padding:8px 2px">${r.color ? `<span class="thumb" style="background:${esc(r.color)};color:#111">${esc(initials(r.v))}</span>` : thumb(r.p)}<span class="grow"><span class="t ell" style="display:block;font-size:14.5px">${esc(pname(r.p))}</span><span class="s">${r.v ? esc(r.v) : r.un ? "Unassigned" : esc(r.p.brand || "")}${own ? `${r.v || r.un || r.p.brand ? " · " : ""}app says ${cur}` : ""}</span></span>
        <div class="stepper big"><button data-cm1="${esc(k)}" aria-label="Less">−</button><input class="cnt" data-cnt="${esc(k)}" id="cnt-${esc(k.replace(/[^a-z0-9]/gi, ""))}" inputmode="numeric" placeholder="" value="${esc(val)}" aria-label="Count for ${esc(pname(r.p, r.v))}" style="border:0;background:none;color:inherit"><button data-cp1="${esc(k)}" aria-label="More">+</button></div></div>`; }).join("")}</div></div>`).join("")
      : `<div class="empty">${D.products.length ? "Nothing matches." : "Add your products first, then count them here."}</div>`}
    <div style="height:80px"></div>
    <button class="cartbar" id="cnt-save" ${changed ? "" : "disabled"} style="${changed ? "" : "opacity:.5"}">${ic("box")}<span class="grow" style="text-align:left">${changed ? `${own ? "Save" : "Send"} ${changed} count${changed === 1 ? "" : "s"}` : "Count items to save"}</span></button>`;
}
async function saveCounts() {
  const D = PJ.derive(); const own = isOwner(); const lines = [];
  for (const [k, val] of Object.entries(U.counts)) {
    if (String(val).trim() === "") continue;
    const i = k.indexOf("|"); const pid = k.slice(0, i), v = k.slice(i + 1); const p = D.P.get(pid); if (!p) continue;
    lines.push({pid, v, expected: D.stockOf(pid, (p.variants || []).length ? v : ""), counted: Math.max(0, Math.round(num(val)))});
  }
  const fresh = U.newItems.map(n => ({...n})); U.counts = {}; pref.set("counts", {}); U.newItems = []; pref.set("newItems", []);
  if (!lines.length && !fresh.length) return render();
  if (own) {
    const items = lines.filter(l => l.counted !== l.expected).map(l => ({kind: "adjust", id: PJ.uuid(), data: {pid: l.pid, v: l.v, qty: l.counted - l.expected, reason: "Stock count", notes: `Counted ${l.counted}`, date: today(), by: S.member.name || S.member.email}}));
    items.push(...await createNewItems(fresh, "", today()));
    if (items.length) await PJ.putMany(items);
    toast(items.length ? `Stock updated${fresh.length ? ` · ${fresh.length} new item${fresh.length === 1 ? "" : "s"} added` : ""}` : "All counts matched");
  } else {
    await PJ.put("count", {date: today(), at: new Date().toISOString(), lines, newItems: fresh.map(({cost, ...n}) => n), status: "pending", by: S.member.name || S.member.email, byId: S.user.id});
    toast("Count sent to the owner");
  }
  buzz([20, 40, 20]); U.sub = null; render();
}

/* ---- cash & money ---- */
const ACCT_SHORT = a => a === "Bank transfer" ? "Bank" : a === PJ.OWNER_CASH ? "With you" : a;
const sumOf = o => r2(Object.values(o || {}).reduce((t, v) => t + +v, 0));
const checkName = c => c.type === "collect" ? "Collection" : c.type === "count" ? "Cash count" : "Closing";
const checkResult = c => { const t = sumOf(c.diff); return t ? `<span class="amt ${t < 0 ? "bad" : "warn"}">${t < 0 ? "short" : "over"} ${peso(Math.abs(t))}</span>` : `<span class="amt good">matched</span>`; };
// cash and expenses are one Money screen with two tabs
const moneyTabs = on => `<div class="seg" role="tablist" style="margin:0 0 12px">${[["cash", "Cash & balances"], ["expenses", "Expenses"], ["accounts", "Report"]].map(([k, l]) => `<button class="chip" role="tab" data-money="${k}" aria-selected="${on === k}" aria-pressed="${on === k}">${l}</button>`).join("")}</div>`;
function cashScreen(D) {
  const ym = U.cashMonth; const rows = D.ledger.filter(m => (m.date || "").startsWith(ym));
  const inn = rows.filter(m => m.amt > 0 && m.group !== "transfer").reduce((t, m) => t + m.amt, 0), out = rows.filter(m => m.amt < 0 && m.group !== "transfer").reduce((t, m) => t + m.amt, 0);
  const days = new Map(); for (const m of rows) { if (!days.has(m.date)) days.set(m.date, []); days.get(m.date).push(m); }
  const k = D.capital;
  return `${subHead("Money", `<button class="btn primary" data-act="new-cash">${ic("plus")} Add</button>`)}${moneyTabs("cash")}
    ${!k.hasOpening ? `<div class="card" style="border:1.5px solid var(--warn)"><b>Set your starting balances first</b><p class="note" style="margin:6px 0 10px">Enter what's in the drawer, GCash, Maya and bank right now (the drawer float too). Without this, the end-of-day count will show the float as "over".</p><button class="btn primary block" data-act="opening">Set starting balances</button></div>` : ""}
    <section class="hero"><div class="eyebrow">Cash on hand · all accounts</div><div class="big ${D.cashTotal < 0 ? "bad" : ""}">${peso(D.cashTotal)}</div>
      <div class="kpis">${PJ.MONEY.filter(a => a !== PJ.OWNER_CASH || D.balances[a]).map(a => `<div><div class="eyebrow">${a === "Cash" ? "Drawer" : ACCT_SHORT(a)}</div><div class="v ${D.balances[a] < 0 ? "bad" : ""}">${peso(D.balances[a])}</div></div>`).join("")}</div></section>
    <button class="btn primary block" data-act="collect">${ic("hand")} Collect cash</button>
    <div class="btns"><button class="btn" data-act="count-cash">${ic("wallet")} Count cash</button><button class="btn" data-act="close-day">${ic("receipt")} Close the day</button></div>
    ${D.checks.length ? `<section class="card"><div class="section-h"><h2>Counts and collections</h2></div><div class="list">${D.checks.slice(0, U.allChecks ? 60 : 5).map(c => `<button class="li" ${c.type === "collect" ? `data-cashe="${c.id}"` : `data-closing="${c.id}"`} style="padding:8px 2px"><span class="grow"><span class="t" style="display:block;font-size:14px">${c.type === "collect" ? `Collected ${peso(c.amount)} · left ${peso(c.left)}` : `${checkName(c)} · ${peso(c.counted?.Cash)}`}</span><span class="s">${fdate(c.date)} ${ftime(c.at)} · ${esc(c.by || "")}</span></span>${checkResult(c)}</button>`).join("")}</div>
      ${D.checks.length > 5 ? `<button class="link" data-act="all-checks">${U.allChecks ? "Show fewer" : "Show more"}</button>` : ""}</section>` : ""}
    <section class="card"><div class="section-h"><h2>Where the money went (all time)</h2></div><div class="totals">
      <span class="muted">Capital you put in</span><span class="amt good">${peso(k.in)}</span>
      <span class="muted">Stock purchases paid</span><span class="amt">${peso(k.stock)}</span>
      <span class="muted">Build-out / equipment</span><span class="amt">${peso(k.buildout)}</span>
      <span class="muted">Owner draws</span><span class="amt">${peso(k.draws)}</span>
      ${k.overshort ? `<span class="muted">Cash over / short</span><span class="amt ${k.overshort < 0 ? "bad" : ""}">${peso(k.overshort, true)}</span>` : ""}
      <span class="muted">Stock on shelves (at cost)</span><span class="amt gold">${peso(Math.round(D.inv.valueCost))}</span></div></section>
    <div class="row"><button class="x" data-cm="-1" aria-label="Previous month">${ic("back")}</button><div class="grow" style="text-align:center"><b>${monthLabel(ym)}</b><div class="num muted" style="font-size:13px"><span class="good">+${peso(inn)}</span> · <span>${peso(out)}</span></div></div><button class="x" data-cm="1" aria-label="Next month" ${ym >= today().slice(0, 7) ? "disabled" : ""}>${ic("chev")}</button></div>
    ${rows.length ? [...days].map(([d, ms]) => `<div class="section-h" style="margin:8px 0 4px"><span class="eyebrow">${fdate(d)}</span></div><div class="card" style="padding:2px 12px"><div class="list">${ms.map(m => `<button class="li" ${m.kind === "cash" ? `data-cashe="${m.ref}"` : m.kind === "closing" ? `data-closing="${m.ref}"` : m.kind === "sale" ? `data-sale="${m.ref}"` : ""} style="padding:8px 2px"><span class="grow"><span class="t ell" style="display:block;font-size:14px">${esc(m.what)}</span><span class="s">${esc(ACCT_SHORT(m.acct))}${m.sub ? " · " + esc(m.sub) : ""}</span></span><span class="amt ${m.amt > 0 ? "good" : ""}">${peso(m.amt, true)}</span></button>`).join("")}</div></div>`).join("")
      : `<div class="empty">No money movements this month.</div>`}`;
}
function cashEntrySheet(e, preset) {
  const isNew = !e; const c = e ? {...e} : {type: preset || "capital", amount: "", acct: "Cash", to: "Bank transfer", date: today(), notes: ""};
  const types = Object.entries(PJ.CASH_TYPES).filter(([k]) => k !== "opening" || !isNew || preset === "opening");
  openSheet(isNew ? "Money in or out" : "Edit entry", `<div id="ce"></div>`, b => {
    const box = $("#ce", b);
    const draw = () => keepFocus(() => {
      const t = PJ.CASH_TYPES[c.type];
      box.innerHTML = `<div class="seg" style="margin-bottom:6px">${types.map(([k, v]) => `<button class="chip" data-ct="${k}" aria-pressed="${c.type === k}">${v.label}</button>`).join("")}</div>
        <p class="note" style="margin:0 0 12px">${esc(t.hint)}</p>
        <div class="field"><label for="ce-a">Amount</label><input class="in-text in-money" id="ce-a" inputmode="decimal" value="${esc(c.amount)}"></div>
        <div class="lbl" style="margin-bottom:6px">${c.type === "transfer" ? "From" : t.sign > 0 ? "Into" : "Paid from"}</div>
        <div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(a => `<button class="chip" data-ca="${a}" aria-pressed="${c.acct === a}">${ACCT_SHORT(a)}</button>`).join("")}</div>
        ${c.type === "transfer" ? `<div class="lbl" style="margin-bottom:6px">To</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(a => `<button class="chip" data-cto="${a}" aria-pressed="${c.to === a}">${ACCT_SHORT(a)}</button>`).join("")}</div>` : ""}
        <div class="two"><div class="field"><label for="ce-d">Date</label><input class="in-text" type="date" id="ce-d" value="${esc(c.date)}"></div>
          <div class="field"><label for="ce-n">What for</label><input class="in-text" id="ce-n" value="${esc(c.notes)}" placeholder="${c.type === "buildout" ? "e.g. steel bar for clothes" : c.type === "draw" ? "optional" : "e.g. supplier, reference no."}"></div></div>
        <div class="err" id="ce-err"></div><button class="btn primary block" id="ce-ok">Save</button>
        ${!isNew ? `<button class="btn danger block" id="ce-del" style="margin-top:10px">Delete entry</button>` : ""}`;
      const rd = () => { c.amount = $("#ce-a", box).value; c.date = $("#ce-d", box).value; c.notes = $("#ce-n", box).value; };
      $$("[data-ct]", box).forEach(x => x.onclick = () => { rd(); c.type = x.dataset.ct; draw(); });
      $$("[data-ca]", box).forEach(x => x.onclick = () => { rd(); c.acct = x.dataset.ca; draw(); });
      $$("[data-cto]", box).forEach(x => x.onclick = () => { rd(); c.to = x.dataset.cto; draw(); });
      $("#ce-ok", box).onclick = async () => { rd(); const amount = r2(num(c.amount));
        if (amount <= 0) return $("#ce-err", box).textContent = "Enter the amount.";
        if (c.type === "transfer" && c.to === c.acct) return $("#ce-err", box).textContent = "Pick two different accounts.";
        const {id, ...data} = {...c, amount, notes: c.notes.trim(), date: c.date || today(), by: c.by || S.member.name || S.member.email, at: c.at || new Date().toISOString()};
        if (data.type !== "transfer") delete data.to;
        await PJ.put("cash", data, e?.id); closeSheet(); toast("Saved"); };
      if ($("#ce-del", box)) $("#ce-del", box).onclick = async () => { await PJ.remove(e.id); closeSheet(); toast("Deleted"); };
    });
    draw();
  });
}
function openingSheet() {
  // an account that was already counted has its balance; a starting amount on top would count that money twice
  const D = PJ.derive(); const counted = PJ.ACCTS.filter(a => D.checks.some(c => a in (c.counted || {}))), accts = PJ.ACCTS.filter(a => !counted.includes(a));
  openSheet("Starting balances", `<p class="note" style="margin-top:-6px">Count what's there right now. Leave an account empty if it has nothing for the shop.${counted.length ? ` ${counted.map(a => a === "Cash" ? "The cash drawer" : ACCT_SHORT(a)).join(", ")} ${counted.length > 1 ? "were" : "was"} already counted, so ${counted.length > 1 ? "they're" : "it's"} not asked here.` : ""}</p>
    ${accts.map(a => `<div class="field"><label for="ob-${ACCT_SHORT(a)}">${a === "Cash" ? "Cash drawer (include the float)" : ACCT_SHORT(a)}</label><input class="in-text num" id="ob-${ACCT_SHORT(a)}" inputmode="decimal" placeholder="0"></div>`).join("")}
    <div class="err" id="ob-err"></div><button class="btn primary block" id="ob-ok">Save starting balances</button>`, b => {
    $("#ob-ok", b).onclick = async () => {
      const items = accts.map(a => ({a, v: r2(num($("#ob-" + ACCT_SHORT(a), b).value))})).filter(x => x.v > 0)
        .map(x => ({kind: "cash", id: PJ.uuid(), data: {type: "opening", amount: x.v, acct: x.a, date: today(), at: new Date().toISOString(), notes: "", by: S.member.name || S.member.email}}));
      if (!items.length) return $("#ob-err", b).textContent = "Enter at least one amount.";
      await PJ.putMany(items); closeSheet(); toast("Starting balances saved"); };
  });
}
// the owner takes cash out and leaves some for change. Took + left is what was in the drawer, so it is a count too
function collectSheet(existing) {
  const D = PJ.derive(); const note = storeDevices().some(r => r.data.store) ? `<p class="note">If the store device hasn't sent all its sales yet, the result corrects itself once it does.</p>` : "";
  if (existing) { const c = D.checks.find(x => x.id === existing.id); if (!c) return;
    return openSheet(`Collection · ${fdate(c.date)}`, `<p class="note" style="margin-top:-6px">By ${esc(c.by || "")}${c.at ? " at " + ftime(c.at) : ""}</p>
      <div class="card" style="background:var(--surface-2)"><div class="totals">
        <span class="muted">You took</span><span class="amt">${peso(c.amount)}</span>
        <span class="muted">Left in the drawer</span><span class="amt">${peso(c.left)}</span>
        <span class="muted">Drawer had</span><span class="amt">${peso(+c.amount + +c.left)}</span>
        <span class="muted">App expected</span><span class="amt">${peso(c.expected.Cash + +c.amount)}</span>
        <span class="muted">Result</span>${checkResult(c)}</div></div>
      ${c.notes ? `<p class="note">${esc(c.notes)}</p>` : ""}${note}
      <button class="btn danger block" id="co-del" style="margin-top:10px">Delete this collection</button>`, b => {
      $("#co-del", b).onclick = () => confirmSheet("Delete collection?", "The cash goes back to the drawer balance in the app.", "Delete", async () => { await PJ.remove(c.id); toast("Collection deleted"); }, true);
    });
  }
  const exp = D.balances.Cash, last = D.checks.find(c => c.type === "collect");
  openSheet("Collect cash", `<p class="note" style="margin-top:-6px">App expects <b class="num">${peso(exp)}</b> in the drawer.${last ? ` Last time you left ${peso(last.left)}.` : ""}</p>
    <div class="field"><label for="co-took">Cash you're taking</label><input class="in-text in-money" id="co-took" inputmode="decimal" placeholder="0"></div>
    <div class="field"><label for="co-left">Cash you're leaving for change</label><input class="in-text in-money" id="co-left" inputmode="decimal" placeholder="0"></div>
    <p class="note" id="co-sum" role="status" style="min-height:20px"></p>
    <div class="field"><label for="co-n">Note</label><input class="in-text" id="co-n" placeholder="optional"></div>${note}
    <div class="err" id="co-err"></div><button class="btn primary block" id="co-ok">Save collection</button>`, b => {
    const took = $("#co-took", b), left = $("#co-left", b);
    const sum = () => { $("#co-err", b).textContent = ""; if (took.value.trim() === "" || left.value.trim() === "") return $("#co-sum", b).textContent = "";
      const had = r2(num(took.value) + num(left.value)), d = r2(had - exp);
      $("#co-sum", b).innerHTML = `Drawer had <b class="num">${peso(had)}</b> · ${d ? `<b class="${d < 0 ? "bad" : "warn"}">${d < 0 ? "short" : "over"} ${peso(Math.abs(d))}</b>` : `<b class="good">matches</b>`}`; };
    took.oninput = left.oninput = sum;
    $("#co-ok", b).onclick = async () => {
      const err = m => $("#co-err", b).textContent = m; const amount = r2(num(took.value)), l = r2(num(left.value));
      if (amount <= 0) return err("Enter the cash you're taking.");
      if (left.value.trim() === "" || l < 0) return err("Enter the cash you're leaving. Type 0 if you leave none.");
      $("#co-ok", b).disabled = true;
      await PJ.put("cash", {type: "collect", amount, left: l, acct: "Cash", date: today(), at: new Date().toISOString(), notes: $("#co-n", b).value.trim(), by: S.member.name || S.member.email, byId: S.user.id});
      closeSheet(); toast(`Collected ${peso(amount)} · ${peso(l)} left in the drawer`); };
  });
}
// a count during the day: only the drawer, as often as needed, and it doesn't close the day
function countCashSheet() {
  const own = isOwner(); const D = PJ.derive();
  openSheet("Count cash", `<p class="note" style="margin-top:-6px">Count all the cash in the drawer, with the change money. ${own ? `App expects <b class="num">${peso(D.balances.Cash)}</b>.` : "The owner sees the count."}</p>
    <div class="field"><label for="cc-a">Cash in drawer</label><input class="in-text in-money" id="cc-a" inputmode="decimal" placeholder="0"></div>
    <div class="field"><label for="cc-n">Note</label><input class="in-text" id="cc-n" placeholder="optional"></div>
    <div class="err" id="cc-err"></div><button class="btn primary block" id="cc-ok">Save count</button>`, b => {
    $("#cc-ok", b).onclick = async () => {
      const v = $("#cc-a", b).value.trim(), n = r2(num(v)); if (!/\d/.test(v) || n < 0) return $("#cc-err", b).textContent = "Enter the cash you counted. Type 0 if the drawer is empty.";
      $("#cc-ok", b).disabled = true;
      const rec = await PJ.put("closing", {type: "count", date: today(), at: new Date().toISOString(), counted: {Cash: n}, notes: $("#cc-n", b).value.trim(), by: S.member.name || S.member.email, byId: S.user.id});
      if (!own) { closeSheet(); return toast(`Count saved: ${peso(n)}`); }
      closeSheet(true); closingSheet(PJ.derive().closings.find(x => x.id === rec.id));
    };
  });
}
function closingSheet(existing) {
  const D = PJ.derive(); const own = isOwner();
  if (existing) {
    const cl = existing;
    return openSheet(`${checkName(cl)} · ${fdate(cl.date)}`, `<p class="note" style="margin-top:-6px">Counted by ${esc(cl.by || "")}${cl.at ? " at " + ftime(cl.at) : ""}</p>
      <div class="card" style="background:var(--surface-2)"><div class="totals">${Object.keys(cl.counted || {}).map(a => { const d = +(cl.diff || {})[a] || 0;
        return `<span class="muted">${ACCT_SHORT(a)}: counted ${peso(cl.counted[a])}${own ? ` vs ${peso((cl.expected || {})[a] || 0)} expected` : ""}</span>${own ? `<span class="amt ${d < 0 ? "bad" : d > 0 ? "warn" : "good"}">${d ? peso(d, true) : "✓"}</span>` : "<span></span>"}`; }).join("")}</div></div>
      ${cl.notes ? `<p class="note">${esc(cl.notes)}</p>` : ""}
      ${PJ.isStore() && PJ.pendingCount() ? `<button class="btn primary block" id="cl-send" style="margin-top:10px">${ic("sync")} Send now (${unsent().text})</button>` : ""}
      ${own ? `<button class="btn danger block" id="cl-del" style="margin-top:10px">Delete this ${cl.type === "count" ? "count" : "closing"}</button>` : ""}`, b => {
      if ($("#cl-send", b)) $("#cl-send", b).onclick = () => sendSheet();
      if ($("#cl-del", b)) $("#cl-del", b).onclick = () => confirmSheet(`Delete ${cl.type === "count" ? "count" : "closing"}?`, "Its over/short amounts come off the balances.", "Delete", async () => { await PJ.remove(cl.id); toast(cl.type === "count" ? "Count deleted" : "Closing deleted"); }, true);
    });
  }
  openSheet("Close the day", `<p class="note" style="margin-top:-6px">Count the drawer and check each app. Type what's actually there${own ? "" : " — the app compares it after you save"}.</p>
    ${PJ.ACCTS.map(a => `<div class="field"><label for="cl-${ACCT_SHORT(a)}">${a === "Cash" ? "Cash in drawer" : ACCT_SHORT(a) + " balance"}${own ? ` <span class="muted">(app expects ${peso(D.balances[a])})</span>` : ""}</label><input class="in-text num" id="cl-${ACCT_SHORT(a)}" inputmode="decimal" placeholder="${a === "Cash" ? "Required" : "Skip if not checked"}"></div>`).join("")}
    <div class="field"><label for="cl-n">Note</label><input class="in-text" id="cl-n" placeholder="e.g. gave ₱200 change from own pocket"></div>
    <div class="err" id="cl-err"></div><button class="btn primary block" id="cl-ok">Save closing</button>`, b => {
    $("#cl-ok", b).onclick = async () => {
      const counted = {};
      for (const a of PJ.ACCTS) { const v = $("#cl-" + ACCT_SHORT(a), b).value.trim(); if (v === "") continue; counted[a] = r2(num(v)); }
      if (!("Cash" in counted)) return $("#cl-err", b).textContent = "Count the cash drawer first.";
      const rec = await PJ.put("closing", {date: today(), at: new Date().toISOString(), counted, notes: $("#cl-n", b).value.trim(), by: S.member.name || S.member.email, byId: S.user.id});
      closeSheet(true);
      if (!own) { toast("Closing saved — the owner will see the result"); if (PJ.isStore()) sendSheet("Closing saved. Send today's sales"); return; }
      const cl = PJ.derive().closings.find(x => x.id === rec.id); const t = Object.values(cl?.diff || {}).reduce((x, y) => x + y, 0);
      toast(t ? `${t < 0 ? "Short" : "Over"} by ${peso(Math.abs(t))}` : "Everything matches ✓", t < 0);
      closingSheet(cl);
    };
  });
}

/* ---- profit report (owner) ---- */
const dm = d => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}`;
const halfLabel = h => `${dm(h.from)} – ${h.from.slice(0, 7) === h.to.slice(0, 7) ? +h.to.slice(8) : dm(h.to)}`;
const allPeriods = () => { const n = PJ.period(today()).n; return Array.from({length: Math.min(n, 24)}, (_, k) => ({...PJ.period(today(), k), k})); };
const halfNav = (h, k, attr) => `<div class="row"><button class="x" data-${attr}="1" aria-label="Previous 15 days" ${h.n <= 1 ? "disabled" : ""}>${ic("back")}</button><div class="grow" style="text-align:center"><b>${halfLabel(h)}, ${h.to.slice(0, 4)}</b><div class="muted" style="font-size:13px">${k ? "Complete" : "So far"}</div></div><button class="x" data-${attr}="-1" aria-label="Next 15 days" ${k ? "" : "disabled"}>${ic("chev")}</button></div>`;
function profitRange() { if (U.prAll) return {from: PJ.derive().day1, to: today(), name: `To date (from ${dm(PJ.derive().day1)})`}; const h = PJ.period(today(), U.prK || 0); return {...h, name: `${halfLabel(h)}, ${h.to.slice(0, 4)}${U.prK ? "" : " (so far)"}`}; }
const profitLines = r => [["Sales", r.sales], ["Cost of items sold", r2(r.consign - r.cogs)], ...(r.consign ? [[`Owed for consigned items (${100 - PJ.CONSIGN_CUT}%)`, -r.consign]] : []), ...(r.freebies ? [["Freebies given (cost)", -r.freebies]] : []), ["Gross profit", r.gross, 1],
  ...Object.entries(r.expByCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, -v]), ...(r.staff.owed ? [["Staff pay not paid yet", -r.staff.owed]] : []), ...(r.expenses ? [] : [["Expenses", 0]]), ["Net profit", r.net, 1]];
const looseWarn = r => r.looseSalaries && r.staff.owed ? `${peso(r.looseSalaries)} was typed in as a Salaries expense, and ${peso(r.staff.owed)} of staff pay still counts as unpaid. If that was the same pay, delete the typed expense and use Staff pay › Record as paid, or it counts twice.` : "";
function profitScreen(D) {
  const {from, to} = profitRange(), r = PJ.profit(from, to);
  const warn = [r.count && !r.expenses ? "No expenses are recorded for this period. If you paid for anything, add it under Money › Expenses first, or the profit and commission come out too high." : "",
    r.noCost ? `${r.noCost} item${r.noCost > 1 ? "s" : ""} sold with no cost entered, so the profit looks higher than it is.` : "",
    looseWarn(r), r.unpaid ? `${peso(r.unpaid)} of these sales is still unpaid utang. It counts as profit already.` : "",
    r.overshort ? `Cash drawer ${r.overshort < 0 ? "short" : "over"} ${peso(Math.abs(r.overshort))} in this period. It isn't in the profit.` : "",
    D.expenses.some(e => e.date < D.day1) ? `${peso(D.expenses.filter(e => e.date < D.day1).reduce((t, e) => t + +e.amount, 0))} of expenses are dated before the first sale, so they aren't in any report.` : ""].filter(Boolean);
  const rows = allPeriods().map(h => ({h, r: PJ.profit(h.from, h.to)}));
  return `${subHead("Profit report", `<button class="btn" data-act="share-profit">${ic("share")} Share</button>`)}
    <div class="seg"><button class="chip" data-prall="" aria-pressed="${!U.prAll}">Every 15 days</button><button class="chip" data-prall="1" aria-pressed="${!!U.prAll}">To date</button></div>
    ${U.prAll ? `<p class="note" style="margin:0">From the first sale, ${dm(D.day1)}, ${D.day1.slice(0, 4)}, up to today</p>` : halfNav(PJ.period(today(), U.prK || 0), U.prK || 0, "prk")}
    <section class="hero"><div class="eyebrow">Net profit</div><div class="big ${r.net < 0 ? "bad" : ""}">${peso(r.net)}</div>
      <div class="muted" style="font-size:13px">${r.count} sale${r.count === 1 ? "" : "s"} · ${r.units} item${r.units === 1 ? "" : "s"}</div></section>
    <section class="card"><div class="totals">${profitLines(r).map(([l, v, b]) => b ? `<b>${esc(l)}</b><b class="amt ${v < 0 ? "bad" : ""}">${peso(v)}</b>` : `<span class="muted">${esc(l)}</span><span class="amt">${peso(v)}</span>`).join("")}
      <span class="muted">Commission (${r.rate}% of net) <button class="link" data-act="set-rate">${r.rate ? "Change" : "Set %"}</button></span><span class="amt gold">${peso(r.commission)}</span>
      <b>Left after commission</b><b class="amt ${r.after < 0 ? "bad" : ""}">${peso(r.after)}</b></div></section>
    ${warn.map(w => `<p class="note" style="margin:0"><b class="warn">Check:</b> ${w}</p>`).join("")}
    <section class="card"><div class="section-h"><h2>Every 15 days</h2></div><div class="list">${rows.map(({h, r}) => `<button class="li" data-prgo="${h.k}" style="padding:8px 2px"><span class="grow"><span class="t" style="display:block;font-size:14px">${halfLabel(h)}${h.k ? "" : " · so far"}</span><span class="s" style="display:block">Sales ${peso(r.sales)} · cost ${peso(r2(r.cogs + r.freebies))} · expenses ${peso(r.expenses)}</span></span><span style="text-align:right"><span class="amt ${r.net < 0 ? "bad" : "good"}" style="display:block">${peso(r.net)}</span>${r.rate ? `<span class="s">comm. ${peso(r.commission)}</span>` : ""}</span></button>`).join("")}</div></section>
    <p class="note" style="margin:0">Net profit = sales, minus what the sold items cost you, minus freebies and expenses. Staff pay counts from the day it's earned, even before you pay it. Buying stock, equipment and owner draws aren't expenses here. ${r.consignSales ? `Consigned items sold for ${peso(r.consignSales)}; your ${PJ.CONSIGN_CUT}% is ${peso(r2(r.consignSales - r.consign))}. ` : ""}A return counts on the day it came back. Every period is 15 days, counted from the first sale on ${dm(D.day1)}.</p>`;
}
function shareProfit() {
  const g = profitRange(), r = PJ.profit(g.from, g.to), D = PJ.derive();
  shareText(`${D.settings.shopName} — profit report\n${g.name}\n\n${profitLines(r).map(([l, v]) => `${l}: ${peso(v)}`).join("\n")}\nCommission (${r.rate}%): ${peso(r.commission)}\nLeft after commission: ${peso(r.after)}`, "Profit report");
}
function rateSheet() {
  openSheet("Commission", `<p class="note" style="margin-top:-6px">Percent of net profit. It applies to every period in the report, past ones too. A period with a loss gives ₱0. Staff can't see this.</p>
    <div class="field"><label for="cr-p">Commission (%)</label><input class="in-text num" id="cr-p" inputmode="decimal" value="${PJ.derive().commission || ""}" placeholder="e.g. 10"></div>
    <div class="err" id="cr-e"></div><button class="btn primary block" id="cr-s">Save</button>`, b => {
    $("#cr-s", b).onclick = async () => { const v = num($("#cr-p", b).value); if (v < 0 || v > 100) return $("#cr-e", b).textContent = "Enter a number from 0 to 100.";
      await PJ.put("cash", {type: "commission", rate: v, amount: 0, acct: "Cash", date: today(), at: new Date().toISOString()}, await PJ.uuidFrom("commission-rate")); closeSheet(); toast("Commission saved"); };
  });
}

/* ---- accounting report (owner): cash on hand, what the shop owes, expenses, and the rent it doesn't pay ---- */
function accountsData(D) {
  const g = profitRange(), r = PJ.profit(g.from, g.to), h = U.prAll ? null : PJ.period(today(), U.prK || 0);
  const cash = PJ.MONEY.filter(a => D.balances[a]).map(a => [a === "Cash" ? "Cash drawer" : a === PJ.OWNER_CASH ? "Cash with you" : a, D.balances[a]]);
  const nNow = PJ.period(today()).n, pays = PJ.periodsIn(D.day1, today()).map(x => ({h: x, k: nNow - x.n, owed: staffPay(x).owed})).filter(x => x.owed > 0).reverse();
  const cons = D.consignors.filter(c => c.due > 0), payable = r2(D.consignDue + pays.reduce((t, x) => t + x.owed, 0) + D.deposits);
  // expenses: staff pay on its own (paid + still to pay), then every other category
  const staff = r2(r.staffPaid + r.staff.owed), other = Object.entries(r.expByCat).map(([k, v]) => [k, k === "Salaries" ? r2(v - r.staffPaid) : v]).filter(x => Math.abs(x[1]) > 0.004).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => [k === "Salaries" ? "Other salaries" : k, v]);
  const step = h && PJ.implicitStep(h), rent = PJ.implicit(g.from, g.to);
  return {g, r, h, cash, pays, cons, payable, left: r2(D.cashTotal - payable), staff, other, step, rent, after: r2(r.net - rent)};
}
const rentHow = st => !st || !st.value ? "" : st.mode === "pct" ? `${st.value}% of net profit` : `${peso(st.value)} every 15 days`;
function accountsScreen(D) {
  const x = accountsData(D), {r, h} = x, row = (l, v, s, attr, cls) => `<${attr ? "button" : "div"} class="li" ${attr || ""} style="padding:8px 2px;min-height:48px"><span class="grow"><span class="t" style="display:block;font-size:15px">${esc(l)}</span>${s ? `<span class="s">${s}</span>` : ""}</span><span class="amt ${cls || ""}">${peso(v)}</span>${attr ? ic("chev") : ""}</${attr ? "button" : "div"}>`;
  const sum = (l, v, cls) => `<div class="totals" style="border-top:1px solid var(--line);padding-top:12px;margin-top:4px"><b>${l}</b><b class="amt ${cls || ""}">${peso(v)}</b></div>`;
  const warn = [looseWarn(r), r.noCost ? `${r.noCost} item${r.noCost > 1 ? "s" : ""} sold with no cost entered, so the profit looks higher than it is.` : ""].filter(Boolean);
  return `${subHead("Money", `<button class="btn" data-act="share-accounts">${ic("printer")} PDF</button>`)}${moneyTabs("accounts")}${stmtTabs()}
    <section class="hero"><div class="eyebrow">Cash on hand today</div><div class="big ${D.cashTotal < 0 ? "bad" : ""}">${peso(D.cashTotal)}</div>
      ${x.cash.length ? `<div class="muted" style="font-size:14px">${x.cash.map(([l, v]) => `${l} ${peso(v)}`).join(" · ")}</div>` : ""}</section>
    <section class="card"><div class="section-h"><h2>Accounts payable today</h2></div>
      <div class="list">${x.cons.map(c => row(conName(c), c.due, "Consignor, for items already sold", `data-con="${esc(c.key)}"`, "warn")).join("")}
        ${x.pays.map(p => row("Staff pay", p.owed, `${halfLabel(p.h)}${p.k ? "" : ", earned so far"}`, `data-payk="${p.k}"`, "warn")).join("")}
        ${D.deposits > 0 ? row("Pre-order deposits", D.deposits, "Held until the item is handed over", `data-go="preorders"`, "warn") : ""}
        ${x.payable > 0 ? "" : `<p class="note" style="margin:0 0 8px">You don't owe anyone right now.</p>`}</div>
      ${sum("Total you owe", x.payable, x.payable > 0 ? "warn" : "")}
      <div class="totals" style="margin-top:8px"><b>Cash left after paying all of it</b><b class="amt ${x.left < 0 ? "bad" : ""}">${peso(x.left)}</b></div></section>
    <h2 class="group-h" style="margin-bottom:0">Expenses and profit</h2>
    <div class="seg"><button class="chip" data-prall="" aria-pressed="${!U.prAll}">Every 15 days</button><button class="chip" data-prall="1" aria-pressed="${!!U.prAll}">To date</button></div>
    ${h ? halfNav(h, U.prK || 0, "prk") : `<p class="note" style="margin:0">From the first sale, ${dm(D.day1)}, ${D.day1.slice(0, 4)}, up to today</p>`}
    <section class="card"><div class="section-h"><h2>Expenses</h2><button class="link" data-act="new-exp">Add expense</button></div>
      <div class="list">${row("Staff pay", x.staff, `${peso(r.staff.salary)} salary + ${peso(r.staff.comm)} commission${r.staff.owed ? ` · ${peso(r.staff.owed)} not paid yet` : x.staff ? " · paid" : ""}`, h ? `data-payk="${U.prK || 0}"` : "")}
        ${x.other.map(([l, v]) => row(l, v)).join("")}</div>
      ${sum("Total expenses", r.expenses)}</section>
    <section class="card"><div class="section-h"><h2>Profit</h2>${h ? `<button class="link" data-act="set-implicit">${x.step ? "Change" : "Set"} rent value</button>` : ""}</div>
      <div class="totals"><span class="muted">Gross profit</span><span class="amt">${peso(r.gross)}</span><span class="muted">Expenses</span><span class="amt">${peso(-r.expenses)}</span>
      <b>Net profit</b><b class="amt ${r.net < 0 ? "bad" : ""}">${peso(r.net)}</b>
      <span class="muted">Rent and utilities value${rentHow(x.step) ? `<br><span style="font-size:13px">${rentHow(x.step)}</span>` : ""}</span><span class="amt">${peso(-x.rent)}</span>
      <b>Profit if you paid rent</b><b class="amt ${x.after < 0 ? "bad" : ""}">${peso(x.after)}</b></div>
      <p class="note" style="margin:12px 0 0">Rent and utilities are free, so this value is an implicit expense: no cash goes out and nobody is owed. It only shows what the shop would really earn if it paid.</p></section>
    ${warn.map(w => `<p class="note" style="margin:0"><b class="warn">Check:</b> ${w}</p>`).join("")}
    <button class="btn block" data-go="profit">Full profit report</button>`;
}
/* ---- the three financial statements: the same rows are used on the screen, as text and in the PDF ---- */
const STMTS = [["", "Summary"], ["income", "Income statement"], ["balance", "Balance sheet"], ["flow", "Cash flow"]];
const stmtTabs = () => `<div class="seg" role="tablist" style="margin:0 0 12px">${STMTS.map(([k, l]) => `<button class="chip" role="tab" data-stmt="${k}" aria-selected="${(U.stmt || "") === k}" aria-pressed="${(U.stmt || "") === k}">${l}</button>`).join("")}</div>`;
function statement(kind, D) {
  const x = accountsData(D), {r, g} = x, rows = [], day = `${dm(today())}, ${today().slice(0, 4)}`, name = U.prAll ? `${dm(D.day1)}, ${D.day1.slice(0, 4)} to ${day}` : g.name;
  const head = l => rows.push({l, k: "head"}), add = (l, v, s) => { if (Math.abs(v) > 0.004) rows.push({l, v, s, k: ""}); }, sum = (l, v, k = "sum") => rows.push({l, v, k});
  if (kind === "income") {
    head("Sales"); rows.push({l: "Sales, less returns", v: r.sales, k: ""}); add("Cost of items sold", r2(r.consign - r.cogs)); add(`Consignors' share (${100 - PJ.CONSIGN_CUT}%)`, -r.consign); add("Freebies given, at cost", -r.freebies); sum("Gross profit", r.gross);
    head("Expenses"); add("Staff salary and commission", -x.staff); for (const [l, v] of x.other) add(l, -v); sum("Total expenses", -r.expenses);
    sum("Net profit", r.net, "total");
    if (x.rent) { head("If rent was paid"); add("Rent and utilities value", -x.rent, rentHow(x.step)); sum("Profit after rent value", x.after); }
    return {title: "Income statement", sub: name, rows, notes: [r.unpaid ? `Includes ${peso(r.unpaid)} of sales still unpaid (utang).` : "", x.rent ? "Rent and utilities are free. Their value is an implicit expense and isn't part of net profit." : "", r.rate ? `Owner's commission of ${r.rate}% (${peso(r.commission)}) isn't taken off.` : ""].filter(Boolean)};
  }
  if (kind === "balance") {
    const b = PJ.balanceSheet(), {assets: a, owed: o, equity: e} = b;
    head("Assets"); add("Cash on hand", a.cash, x.cash.map(([l, v]) => `${l} ${peso(v)}`).join(" · ")); add("Utang owed by customers", a.utang); add("Stock, at cost", a.stock, `${D.inv.units} item${D.inv.units === 1 ? "" : "s"}`); add("Build-out and equipment", a.equipment); add("Paid ahead to consignors", a.ahead); sum("Total assets", b.total.assets, "total");
    head("Liabilities"); add("Owed to consignors", o.consignors); add("Staff pay not paid yet", o.staff); add("Pre-order deposits", o.deposits); add("Customers' extra payments", o.credit); sum("Total liabilities", b.total.owed);
    head("Owner's equity"); add("Cash you put in", e.cashIn); add("Stock you brought in", e.stockIn, "Not paid from the shop's cash, at cost"); add("Other money in or out", e.other); add("Cash over or short at counts", e.overshort); add("Owner draws", e.draws); add("Net profit since the start", e.profit); sum("Total equity", b.total.equity);
    if (Math.abs(b.diff) > 0.05) add("Difference to check", b.diff);
    sum("Total liabilities and equity", r2(b.total.owed + b.total.equity + (Math.abs(b.diff) > 0.05 ? b.diff : 0)), "total");
    return {title: "Balance sheet", sub: `As of ${day}`, rows, warn: Math.abs(b.diff) > 0.05 ? `The two sides are ${peso(Math.abs(b.diff))} apart. A record, such as an exchange or a deleted entry, doesn't fit the others.` : "",
      notes: ["Stock and equipment are at what they cost, without wear and tear. Free rent isn't an asset or a debt, so it isn't here."]};
  }
  const f = PJ.cashFlow(g.from, g.to), v = (...k) => r2(k.reduce((t, i) => t + (f.by[i] || 0), 0));
  rows.push({l: "Cash at the start", v: f.start, k: ""});
  head("From running the shop"); add("Received from customers", v("sales")); add("Staff pay", v("staff")); add("Other expenses", v("expense")); add("Paid to consignors", v("payout")); add("Stock bought", v("stock", "stockpay")); add("Cash over or short at counts", v("overshort")); sum("Total from running the shop", v("sales", "staff", "expense", "payout", "stock", "stockpay", "overshort"));
  if (v("buildout")) sum("Build-out and equipment", v("buildout"));
  head("From the owner and others"); add("Cash you put in", v("opening", "capital")); add("Owner draws", v("draw")); add("Other money in or out", v("other_in", "other_out")); sum("Total from the owner and others", v("opening", "capital", "draw", "other_in", "other_out"));
  sum("Cash at the end", f.end, "total");
  return {title: "Cash flow", sub: name, rows, notes: ["All accounts together: drawer, GCash, Maya, bank and cash with you. Moving money between them isn't counted."]};
}
function statementScreen(D) {
  const st = statement(U.stmt, D), h = U.prAll ? null : PJ.period(today(), U.prK || 0);
  const html = st.rows.map(r => r.k === "head" ? `<h2 style="grid-column:1/-1;margin:14px 0 0;font-size:17px">${esc(r.l)}</h2>` : r.k ? `<div style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:10px;border-top:${r.k === "total" ? "2px solid var(--edge)" : "1px solid var(--line)"}"><b>${esc(r.l)}</b><b class="amt ${r.v < 0 && r.k === "total" ? "bad" : ""}">${peso(r.v)}</b></div>`
    : `<span class="muted">${esc(r.l)}${r.s ? `<br><span style="font-size:13px">${esc(r.s)}</span>` : ""}</span><span class="amt">${peso(r.v)}</span>`).join("");
  return `${subHead("Money", `<button class="btn" data-act="share-accounts">${ic("printer")} PDF</button>`)}${moneyTabs("accounts")}${stmtTabs()}
    ${U.stmt === "balance" ? `<p class="note" style="margin:0">${esc(st.sub)}. What the shop has, what it owes, and what's yours.</p>` : `<div class="seg"><button class="chip" data-prall="" aria-pressed="${!U.prAll}">Every 15 days</button><button class="chip" data-prall="1" aria-pressed="${!!U.prAll}">To date</button></div>
    ${h ? halfNav(h, U.prK || 0, "prk") : `<p class="note" style="margin:0">${esc(st.sub)}</p>`}`}
    <section class="card"><div class="totals">${html}</div></section>
    ${st.warn ? `<p class="note" style="margin:0"><b class="warn">Check:</b> ${esc(st.warn)}</p>` : ""}${st.notes.map(n => `<p class="note" style="margin:0">${esc(n)}</p>`).join("")}`;
}
function statementSheet() {
  const D = PJ.derive(), kinds = STMTS.slice(1); let on = new Set(U.stmt ? [U.stmt] : kinds.map(k => k[0]));
  openSheet("PDF for printing", `<p class="note" style="margin-top:-6px">One A4 page for each statement. The income statement and cash flow use the days you have open: <b>${esc(profitRange().name)}</b>.</p>
    <div class="seg" style="margin-bottom:14px">${kinds.map(([k, l]) => `<button class="chip" data-pk="${k}">${l}</button>`).join("")}</div>
    <div class="btns"><button class="btn" id="sp-save">${ic("download")} Save PDF</button><button class="btn primary" id="sp-share">${ic("share")} Share or print</button></div>
    <button class="btn block" id="sp-text" style="margin-top:10px">Send as text</button>`, b => {
    const draw = () => { $$("[data-pk]", b).forEach(y => y.setAttribute("aria-pressed", on.has(y.dataset.pk))); $("#sp-save", b).disabled = $("#sp-share", b).disabled = !on.size; };
    $$("[data-pk]", b).forEach(y => y.onclick = () => { const k = y.dataset.pk; on.has(k) ? on.delete(k) : on.add(k); draw(); }); draw();
    const make = async save => { try {
      const pages = kinds.filter(([k]) => on.has(k)).map(([k]) => statement(k, D)).map(p => ({...p, notes: [...(p.warn ? ["Check: " + p.warn] : []), ...p.notes], rows: p.rows.map(r => ({...r, v: r.k === "head" ? "" : peso(r.v)}))}));
      const res = await PJPrint.statementsPDF(pages, D.settings.shopName, `Made ${dm(today())}, ${today().slice(0, 4)}, ${ftime(new Date().toISOString())}`, `${D.settings.shopName} ${pages.length > 1 ? "financial statements" : pages[0].title.toLowerCase()} ${today()}`, save);
      if (res === "saved") { closeSheet(); toast("PDF saved in Downloads. Open it to print."); } else if (res === "shared") closeSheet(); } catch (e) { toast(e.message || "Couldn't make the PDF", true); } };
    $("#sp-save", b).onclick = () => make(true); $("#sp-share", b).onclick = () => make(false); $("#sp-text", b).onclick = shareAccounts;
  });
}
function shareAccounts() {
  const D = PJ.derive(), x = accountsData(D), {r} = x, L = (l, v) => `${l}: ${peso(v)}`;
  shareText([`${D.settings.shopName} — accounting report`, `As of ${dm(today())}, ${today().slice(0, 4)}`, "", L("CASH ON HAND", D.cashTotal), ...x.cash.map(([l, v]) => L("• " + l, v)), "",
    L("ACCOUNTS PAYABLE", x.payable), ...x.cons.map(c => L(`• ${conName(c)} (consignor)`, c.due)), ...x.pays.map(p => L(`• Staff pay ${halfLabel(p.h)}`, p.owed)), ...(D.deposits > 0 ? [L("• Pre-order deposits", D.deposits)] : []), L("Cash left after paying", x.left), "",
    `EXPENSES, ${x.g.name}`, L("• Staff pay", x.staff), ...x.other.map(([l, v]) => L("• " + l, v)), L("Total expenses", r.expenses), "",
    L("Gross profit", r.gross), L("Net profit", r.net), L("Rent and utilities value (not paid)", x.rent), L("Profit if rent was paid", x.after)].join("\n"), "Accounting report");
}
function implicitSheet() {
  const h = PJ.period(today(), U.prK || 0), now = PJ.implicitStep(h), net = PJ.profit(h.from, h.to).net; let mode = now?.mode || "pct";
  openSheet("Rent and utilities value", `<p class="note" style="margin-top:-6px">What the free space, light and water are worth. It's used from ${dm(h.from)} until you change it again; earlier reports stay the same.</p>
    <div class="seg" style="margin-bottom:12px"><button class="chip" data-im="pct">% of net profit</button><button class="chip" data-im="fixed">Fixed amount</button></div>
    <div class="field"><label for="im-v" id="im-l"></label><input class="in-text num" id="im-v" inputmode="decimal" value="${now?.value || ""}"></div>
    <p class="note" id="im-p" aria-live="polite"></p><div class="err" id="im-e"></div><button class="btn primary block" id="im-s">Save</button>`, b => {
    const val = () => r2(num($("#im-v", b).value));
    const draw = () => { $$("[data-im]", b).forEach(y => y.setAttribute("aria-pressed", y.dataset.im === mode)); $("#im-l", b).textContent = mode === "pct" ? "Percent of net profit" : "Amount for every 15 days"; $("#im-e", b).textContent = "";
      $("#im-p", b).textContent = `${halfLabel(h)}: net profit ${peso(net)}, so the value is ${peso(PJ.implicitOf({mode, value: Math.max(0, val())}, net))}.${mode === "pct" ? " With no profit it's ₱0." : ""}`; };
    $$("[data-im]", b).forEach(y => y.onclick = () => { if (mode !== y.dataset.im) { mode = y.dataset.im; $("#im-v", b).value = now?.mode === mode ? now.value : ""; } draw(); }); $("#im-v", b).oninput = draw; draw();
    $("#im-s", b).onclick = async () => { const v = val(), raw = $("#im-v", b).value.trim(); if (raw === "" || v < 0 || (mode === "pct" && v > 100)) return $("#im-e", b).textContent = mode === "pct" ? "Enter a percent from 0 to 100." : "Enter the amount, or 0 for none.";
      await PJ.saveImplicit(h.from, mode, v); closeSheet(); toast("Rent value saved"); };
  });
}

/* ---- staff pay (owner): days worked x daily rate + commission, every 15 days ---- */
// S: share of profit. Its percent is never printed or shared, staff could work out the cost from it
const commName = k => k === "S" ? "Commission per item" : k === "K" ? "Consigned" : k === "*" ? "Everything else" : k;
const staffPay = PJ.staffPay;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayCount = n => `${n} day${n === 1 ? "" : "s"}`;
function staffCommScreen() {
  const k = U.prK || 0, h = PJ.period(today(), k), {C, r, days, worked, salary, total, paid, paidSum, owed} = staffPay(h), D = PJ.derive();
  const st = C.stepAt(h.to), noCost = st.on !== "profit" ? 0 : D.products.filter(p => +p.price > 0 && !(+p.cost > 0)).length;
  const cut = C.steps.filter(s => s.after && s.from >= h.from && s.from <= h.to).map(s => s.after).sort().pop();
  const mine = D.sales.filter(s => s.byId === S.user.id && s.date >= h.from && s.date <= h.to);
  const logins = [...new Map(D.allSales.filter(s => s.byId && s.byId !== S.user.id).sort((a, b) => (a.at || "").localeCompare(b.at || "")).map(s => [s.byId, s.by || "Staff"]))];
  return `${subHead("Staff pay", `<button class="btn" data-act="share-comm">${ic("share")} Share</button>`)}
    ${halfNav(h, k, "prk")}
    <section class="hero"><div class="eyebrow">Total pay</div><div class="big">${peso(total)}</div>
      <div class="muted" style="font-size:13px">${peso(salary)} salary + ${peso(Math.max(0, r.total))} commission</div></section>
    ${paid.length ? `<p class="note" style="margin:0"><span class="badge ok">Paid</span> ${peso(paidSum)}, recorded in Expenses.${Math.abs(paidSum - total) > 0.004 ? ` The total above is now ${peso(Math.abs(r2(total - paidSum)))} ${total > paidSum ? "more" : "less"}.` : ""}</p>${owed > 0 ? `<button class="btn block" data-act="pay-staff">Record the rest, ${peso(owed)}</button>` : ""}`
      : total > 0 ? `<button class="btn ${k ? "primary" : ""} block" data-act="pay-staff">Record as paid</button>` : ""}
    <button class="btn ${paid.length ? "primary" : ""} block" data-act="pay-slip">${ic("printer")} Pay slip</button>
    <section class="card"><div class="section-h"><h2>Days worked</h2><button class="link" data-act="daily-rate">${peso(C.daily)} a day</button></div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px">${days.map(x => `<button class="chip" data-payday="${x.d}" data-v="${x.v}" ${x.later ? "disabled" : ""} aria-pressed="${x.v > 0}" aria-label="${fdate(x.d)}: ${x.v === 1 ? "worked" : x.v ? "half day" : "not worked"}" style="flex-direction:column;justify-content:center;min-height:56px;padding:4px;gap:0;line-height:1.25;text-align:center;${x.later ? "opacity:.4" : ""}"><span style="display:block;font-size:12px">${x.wd} ${+x.d.slice(8)}</span><b style="display:block;font-size:13px">${x.v === 1 ? "Full" : x.v ? "Half" : "Off"}</b></button>`).join("")}</div>
      <p class="note" style="margin:10px 0 0"><b>${dayCount(worked)} × ${peso(C.daily)} = ${peso(salary)}.</b> Tap a day to change it: full, half, off. Every day starts as full except ${WEEKDAYS[C.dayOff]}, the weekly day off. A day off with staff activity in the app starts as full too, so check the days before paying.</p></section>
    <section class="card"><div class="section-h"><h2>Commission</h2><button class="link" data-act="comm-rates">Change rates</button></div>
      <div class="list">${r.groups.map(g => `<div class="li" style="padding:8px 2px"><span class="grow"><span class="t" style="display:block">${g.k === "S" ? `Share of profit · ${st.pct}%` : `${esc(commName(g.k))} · ${g.pct}%`}</span><span class="s">${peso(g.sales)} sold</span></span><span class="amt">${peso(g.comm)}</span></div>`).join("") || `<p class="note" style="margin:0">No commission sales in these days yet.</p>`}</div>
      ${r.people.length > 1 ? `<p class="note" style="margin:10px 0 0">By account: ${r.people.map(p => `${esc(p.by)} ${peso(p.comm)}`).join(", ")}.</p>` : ""}</section>
    ${logins.length ? `<section class="card"><div class="section-h"><h2>Staff can see their pay</h2></div>
      <div class="seg">${logins.map(([id, by]) => `<button class="chip" data-showpay="${esc(id)}" aria-pressed="${C.showTo.includes(id)}">${esc(by)}</button>`).join("")}</div>
      <p class="note" style="margin:10px 0 0">Tap the login of the person this pay is for. They get My pay under More, where they can check and print this same pay slip. It never shows cost or profit. Check the days first. It updates while this app is open on your device.</p></section>` : ""}
    ${mine.length ? `<section class="card"><div class="section-h"><h2>Sales you entered</h2></div><p class="note" style="margin:0 0 4px">These don't earn commission unless you add them, for example when staff made the sale and you typed it in.</p>
      <div class="list">${mine.map(s => `<div class="li" style="padding:8px 2px"><span class="grow"><span class="t" style="display:block;font-size:14px">${esc((s.items || []).map(i => (i.qty > 1 ? i.qty + "× " : "") + i.name).join(", "))}</span><span class="s">${fdate(s.date)} · ${peso(s.total)}</span></span><button class="chip" data-commsale="${s.id}" aria-pressed="${!!s.commStaff}">${s.commStaff ? "Added" : "Add"}</button></div>`).join("")}</div></section>` : ""}
    ${r.waiting > 0 ? `<p class="note" style="margin:0"><b class="warn">Waiting:</b> ${peso(r.waiting)} more commission once ${peso(r.waitingSales)} of utang sales is fully paid.</p>` : ""}
    ${r.total < 0 ? `<p class="note" style="margin:0"><b class="warn">Check:</b> returns were more than sales, so commission is ₱0 here, not ${peso(r.total)}.</p>` : ""}
    ${noCost ? `<p class="note" style="margin:0"><b class="warn">Check:</b> ${noCost} item${noCost > 1 ? "s have" : " has"} no cost, so ${noCost > 1 ? "they earn" : "it earns"} a percent of the price for now. Add the cost in Stock.</p>` : ""}
    ${cut ? `<p class="note" style="margin:0"><b>New rates:</b> sales after ${fdate(today(new Date(cut)))}, ${ftime(cut)} use the new rates. Tap Change rates to see them.</p>` : ""}
    <p class="note" style="margin:0">${st.on === "type" ? "Commission is a percent of the price the customer paid, after discounts, by product type, on every sale saved by staff." : `Commission is ${st.pct}% of the profit on each item, rounded to a peso amount, on every sale saved by staff. A discount lowers it by the same percent as the price. Consigned items earn a percent of the price. <b>Don't tell staff the ${st.pct}%:</b> with it they can work out about what you paid. The pay slip shows pesos only.`} Sales you entered count only if you add them. A sale counts on the day it's fully paid, and returns and cancelled sales are taken off. Staff can't see this screen.</p>`;
}
function shareComm() {
  const h = PJ.period(today(), U.prK || 0), {C, r, worked, salary, total} = staffPay(h), D = PJ.derive();
  shareText(`${D.settings.shopName} — staff pay\n${halfLabel(h)}, ${h.to.slice(0, 4)}${U.prK ? "" : " (so far)"}\n\nSalary: ${dayCount(worked)} × ${peso(C.daily)} = ${peso(salary)}\n${r.groups.map(g => `${commName(g.k)}: ${peso(g.sales)} ${g.k === "S" ? "sold" : `× ${g.pct}%`} = ${peso(g.comm)}`).join("\n")}\nCommission: ${peso(Math.max(0, r.total))}\nTotal pay: ${peso(total)}`, "Staff pay");
}
function dailySheet() {
  const C = PJ.commission();
  openSheet("Daily salary", `<p class="note" style="margin-top:-6px">These apply to every period, past ones too, except days you tapped yourself. Staff can't see this.</p>
    <div class="field"><label for="dr-p">Pay for one full day</label><input class="in-text num" id="dr-p" inputmode="decimal" value="${C.daily}"></div>
    <div class="field"><label for="dr-o">Weekly day off</label><select class="in-text" id="dr-o">${WEEKDAYS.map((w, i) => `<option value="${i}" ${i === C.dayOff ? "selected" : ""}>${w}</option>`).join("")}</select></div>
    <div class="err" id="dr-e"></div><button class="btn primary block" id="dr-s">Save</button>`, b => {
    $("#dr-s", b).onclick = async () => { const v = r2(num($("#dr-p", b).value)); if (v <= 0) return $("#dr-e", b).textContent = "Enter the pay per day."; await PJ.saveCommission({daily: v, dayOff: +$("#dr-o", b).value}); closeSheet(); toast("Daily salary saved"); };
  });
}
async function tapPayDay(d, v) { const h = PJ.period(today(), U.prK || 0); await PJ.savePayDays(h.from, {...PJ.payDays(h.from), [d]: v === 1 ? 0.5 : v ? 0 : 1}); }
function payStaffSheet() {
  const k = U.prK || 0, h = PJ.period(today(), k), {owed, worked} = staffPay(h); let method = "Cash";
  openSheet("Record staff pay", `<p class="note" style="margin-top:-6px">${halfLabel(h)}, ${dayCount(worked)}.${k ? "" : " <b class=\"warn\">These 15 days aren't finished yet.</b>"} This adds a Salaries expense to these 15 days and takes the money out of the account you pick.</p>
    <div class="field"><label for="ps-a">Amount</label><input class="in-text in-money" id="ps-a" inputmode="decimal" value="${owed}"></div>
    <div class="lbl" style="margin-bottom:6px">Paid with</div><div class="seg" style="margin-bottom:12px">${PJ.MONEY.map(m => `<button class="chip" data-m="${m}" aria-pressed="${m === method}">${ACCT_SHORT(m)}</button>`).join("")}</div>
    <div class="err" id="ps-e"></div><button class="btn primary block" id="ps-s">Save</button>`, b => {
    $$("[data-m]", b).forEach(x => x.onclick = () => { method = x.dataset.m; $$("[data-m]", b).forEach(y => y.setAttribute("aria-pressed", y === x)); });
    // dated inside the period so the profit report matches; "at" is now, so the drawer goes down when it was really paid
    $("#ps-s", b).onclick = async () => { const amount = r2(num($("#ps-a", b).value)); if (amount <= 0) return $("#ps-e", b).textContent = "Enter the amount."; $("#ps-s", b).disabled = true;
      await PJ.put("expense", {amount, category: "Salaries", method, notes: `Staff pay ${halfLabel(h)}`, date: h.to < today() ? h.to : today(), at: new Date().toISOString(), payFor: h.from}); closeSheet(); toast("Staff pay recorded"); paySlipSheet(); };
  });
}
/* pay slip for the staff to sign: every sale with its commission. Prices and peso amounts only, never cost, profit or the share of profit. */
function paySlipLines(h, name) {
  const {C, r, days, worked, salary, total, paid} = staffPay(h), L = [], comm = Math.max(0, r.total);
  L.push({k: "title", text: PJ.derive().settings.shopName}, {k: "center", text: "Staff pay slip", b: true}, {k: "center", text: `${halfLabel(h)}, ${h.to.slice(0, 4)}`}, {k: "rule"});
  if (name) L.push({k: "text", text: `Name: ${name}`, b: true});
  L.push({k: "text", text: "Salary", b: true}, {k: "lr", l: `${dayCount(worked)} × ${peso(C.daily)}`, r: peso(salary)});
  if (worked) L.push({k: "text", text: `Worked: ${days.filter(x => x.v).map((x, i, a) => `${!i || a[i - 1].d.slice(5, 7) !== x.d.slice(5, 7) ? dm(x.d) : +x.d.slice(8)}${x.v < 1 ? " (half)" : ""}`).join(", ")}`});
  L.push({k: "rule"});
  for (const g of r.groups) {
    L.push({k: "text", text: g.k === "S" ? commName(g.k) : `${commName(g.k)}: ${g.pct}% commission`, b: true});
    for (const x of r.lines.filter(x => x.key === g.key)) L.push({k: "lr", l: `${dm(x.date)} ${x.back ? "Returned " : ""}${x.qty > 1 ? x.qty + "× " : ""}${x.name}, ${peso(Math.abs(x.sales))}`, r: peso(x.comm)});
    L.push({k: "lr", l: `${peso(g.sales)} sold`, r: peso(g.comm), b: true}, {k: "gap"});
  }
  if (!r.lines.length) L.push({k: "text", text: "No commission sales in these days."});
  if (r.waiting > 0) L.push({k: "text", text: `Not included: ${peso(r.waiting)} on utang sales, counted once fully paid.`});
  L.push({k: "rule"}, {k: "lr", l: "Salary", r: peso(salary)}, {k: "lr", l: "Commission", r: peso(comm)}, {k: "total", l: "TOTAL PAY", r: peso(total)});
  for (const e of paid) L.push({k: "lr", l: `Paid ${dm(e.at ? today(new Date(e.at)) : e.date)} (${e.method === PJ.OWNER_CASH ? "Cash" : ACCT_SHORT(e.method)})`, r: peso(e.amount)});
  L.push({k: "rule"}, {k: "text", text: "I received this pay."}, {k: "gap"}, {k: "gap"}, {k: "gap"}, {k: "lr", l: "Signature", r: "________________"}, {k: "gap"}, {k: "gap"}, {k: "lr", l: "Date", r: "________________"});
  return L;
}
/* the staff copy: the same lines as the printed slip, for the last three periods, only for the logins the owner picked */
async function shareSlips() {
  if (!isOwner()) return;
  const C = PJ.commission(), D = PJ.derive(); if (!D.day1) return;
  const slips = PJ.periodsIn(D.day1, today()).slice(-3).map(h => ({from: h.from, to: h.to, total: staffPay(h).total, lines: paySlipLines(h, C.name)}));
  await PJ.sharePaySlips(slips, C.showTo);
}
// after any change (a sale that came in, a day, a rate, a payment), once things settle; it writes only when the slip is different
let slipT = 0;
function slipsSoon() { if (!isOwner() || !PJ.commission().showTo.length) return; clearTimeout(slipT); slipT = setTimeout(() => shareSlips().catch(() => {}), 1500); }
async function toggleShowPay(id) {
  const on = PJ.commission().showTo, next = on.includes(id) ? on.filter(x => x !== id) : [...on, id];
  await PJ.saveCommission({showTo: next}); await shareSlips(); toast(next.includes(id) ? "They can see their pay now" : "Hidden from this login");
}
const mySlips = () => PJ.list("setting").map(r => r.data).filter(x => x.type === "payslip" && (x.for || []).includes(S.user.id)).sort((a, b) => b.from.localeCompare(a.from));
const mySlip = () => { const all = mySlips(); return all[Math.min(U.myPayK || 0, all.length - 1)]; };
function myPayScreen() {
  const all = mySlips(), s = mySlip();
  if (!s) return `${subHead("My pay")}<div class="empty">No pay to show yet.</div>`;
  return `${subHead("My pay")}
    ${all.length > 1 ? `<div class="seg">${all.map((x, i) => `<button class="chip" data-mypay="${i}" aria-pressed="${x === s}">${halfLabel(x)}</button>`).join("")}</div>` : ""}
    <section class="hero"><div class="eyebrow">Total pay, ${halfLabel(s)}</div><div class="big">${peso(s.total)}</div><div class="muted" style="font-size:13px">${s.to >= today() ? "So far. " : ""}Updated ${when(s.at)}</div></section>
    <div class="btns"><button class="btn" data-act="mypay-send">${ic("share")} Send</button><button class="btn primary" data-act="mypay-print">${ic("printer")} Print</button></div>
    <div style="background:#fff;border-radius:var(--r-s);padding:10px;text-align:center"><img alt="Pay slip" style="width:100%;max-width:300px;height:auto;display:inline-block" src="${PJPrint.drawReceipt(s.lines, prnCfg().rcPaper).toDataURL("image/png")}"></div>
    <p class="note" style="margin:0">A sale you just made shows here after the owner opens the app. If a day or a sale looks wrong, tell the owner.</p>`;
}
function paySlipSheet() {
  const h = PJ.period(today(), U.prK || 0), C = PJ.commission(), {r, paid} = staffPay(h), me = S.member.name || S.member.email;
  openSheet("Pay slip", `${U.prK ? "" : `<p class="note"><b class="warn">Not finished:</b> these 15 days are still running, so the numbers can change.</p>`}${paid.length ? "" : `<p class="note">Not recorded as paid yet. Tap Record as paid first if you want the payment on the slip.</p>`}
    <div class="field"><label for="sl-n">Name on the slip</label><input class="in-text" id="sl-n" value="${esc(C.name || r.people.find(p => p.by !== me)?.by || "")}" placeholder="Staff's full name"></div>
    <div id="sl-pre" style="background:#fff;border-radius:var(--r-s);padding:10px;text-align:center"></div>
    <div class="btns" style="margin-top:12px"><button class="btn" id="sl-share">${ic("share")} Send</button><button class="btn primary" id="sl-print">${ic("printer")} Print</button></div>`, b => {
    const inp = $("#sl-n", b), lines = () => paySlipLines(h, inp.value.trim()), title = `Pay slip ${halfLabel(h)}`;
    const draw = () => { const im = new Image(); im.alt = "Pay slip preview"; im.style.cssText = "width:100%;max-width:300px;height:auto;display:inline-block"; im.src = PJPrint.drawReceipt(lines(), prnCfg().rcPaper).toDataURL("image/png"); $("#sl-pre", b).replaceChildren(im); };
    draw(); document.fonts?.ready.then(() => { if ($("#sl-pre", b)) draw(); }); inp.oninput = draw;
    const keep = async () => { const n = inp.value.trim(); if (n && n !== PJ.commission().name) await PJ.saveCommission({name: n}); };
    // print first: the browser only allows the printer right after the tap
    $("#sl-print", b).onclick = async () => { await printLines(lines(), title); keep(); };
    $("#sl-share", b).onclick = async () => { try { await PJPrint.receiptImage(lines(), prnCfg().rcPaper, title); } catch (e) { prnError(e); } keep(); };
  });
}
function commRatesSheet() {
  const D = PJ.derive(), C = PJ.commission(), h = PJ.period(today(), U.prK || 0), paid = staffPay(h).paid.length > 0,
    st = paid ? C.stepAt(today(), new Date().toISOString()) : C.stepAt(h.to), own = {...st.items}; // already paid: a change starts with the next sale
  const items = D.products.filter(p => +p.price > 0).sort((a, b) => (a.category || "").localeCompare(b.category || "") || b.price - a.price || (a.name || "").localeCompare(b.name || ""));
  const names = new Map(); for (const p of items) names.set(p.name, (names.get(p.name) || 0) + 1);
  const label = p => p.name + (names.get(p.name) > 1 ? ` (${[p.brand, p.model].filter(Boolean).join(" ") || peso(p.price)})` : "");
  const types = [...new Set([...items.map(p => p.category || "Other"), "*", "K"])].sort((a, b) => (a === "K") - (b === "K") || (a === "*") - (b === "*") || a.localeCompare(b));
  const rule = p => C.ruleOf({...st, items: own}, {pid: p.id, price: p.price, cost: p.cost}), earns = (p, x = rule(p)) => x.k === "S" ? x.each : r2(p.price * x.pct / 100);
  const pctOk = (t, v) => t !== "" && v >= 0 && v <= 100;
  openSheet("Commission rates", `<div class="seg" style="margin-bottom:12px">${[["type", "By product type"], ["profit", "Share of profit"]].map(([v, t]) => `<button class="chip" data-on="${v}" aria-pressed="${v === st.on}">${t}</button>`).join("")}</div>
    <div class="field" id="cr-pf"><label for="cr-pct">Percent of the profit</label><input class="in-text num" id="cr-pct" inputmode="decimal" value="${st.pct}"></div>
    <div class="lbl" style="margin-bottom:6px">Percent of the selling price</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${types.map((k, i) => `<div class="field"><label for="cr-t${i}">${esc(commName(k))}</label><input class="in-text num" id="cr-t${i}" data-type="${esc(k)}" inputmode="decimal" value="${C.typeRate(st, k)}"></div>`).join("")}</div>
    <p class="note" id="cr-n" style="margin-top:0"></p>
    <div class="list" id="cr-l"></div>
    <div class="err" id="cr-e"></div><button class="btn primary block" id="cr-s" style="margin-top:12px">Save</button>
    <button class="btn block" id="cr-share" style="margin-top:8px">${ic("share")} Share the rates with staff</button>
    <p class="note">The shared list never shows your cost or the percent of profit.</p>`, b => {
    const sub = p => { const x = rule(p), e = earns(p, x), pr = r2(p.price - p.cost), has = +p.cost > 0;
      return `${peso(p.price)} · earns ${peso(e)}${x.thin ? " · 1%, thin margin" : ""}${!has ? " · no cost" : x.k === "S" && p.cost < p.price * 0.2 ? ` · <b class="warn">check the cost, ${peso(p.cost)}</b>` : e > pr * 0.4 ? ` · <b class="warn">${peso(e)} of your ${peso(pr)} profit</b>` : ""}`; };
    const subs = () => items.forEach((p, i) => { $(`#cr-i${i}`, b).innerHTML = sub(p); const inp = $(`[data-item="${p.id}"]`, b); if (inp) inp.placeholder = rule(p).pct ?? ""; });
    const draw = () => {
      const byType = st.on === "type"; $("#cr-pf", b).hidden = byType; $$("[data-on]", b).forEach(x => x.setAttribute("aria-pressed", x.dataset.on === st.on));
      $("#cr-n", b).textContent = `${byType ? "When a type's rate would take more than half of your profit on an item, that item earns 1% instead. To give an item its own percent, type it beside the item." : "The peso amounts are rounded so staff can't work out your exact cost. The percents of the price are used only for consigned items and items with no cost."} ${paid ? "This starts with the next sale. Pay you already recorded stays as it is." : `This starts ${dm(h.from)}, and earlier periods stay as they are.`}`;
      $("#cr-l", b).innerHTML = items.map((p, i) => `<div class="li" style="padding:8px 0"><span class="grow"><span class="t" style="display:block">${esc(label(p))}</span><span class="s" id="cr-i${i}"></span></span>${byType ? `<input class="in-text num" data-item="${p.id}" inputmode="decimal" value="${own[p.id] ?? ""}" aria-label="Percent for ${esc(label(p))}" style="width:72px;flex:none">` : ""}</div>`).join("");
      $$("[data-item]", b).forEach(x => x.oninput = () => { const t = x.value.trim(), v = num(t); if (t === "") delete own[x.dataset.item]; else if (pctOk(t, v)) own[x.dataset.item] = v; subs(); });
      subs();
    };
    draw(); $$("[data-on]", b).forEach(x => x.onclick = () => { st.on = x.dataset.on; draw(); });
    $("#cr-pct", b).oninput = e => { const v = num(e.target.value); if (v > 0 && v <= 100) { st.pct = v; subs(); } };
    $$("[data-type]", b).forEach(x => x.oninput = () => { const t = x.value.trim(), v = num(t); if (pctOk(t, v)) { st.rates = {...st.rates, [x.dataset.type]: v}; subs(); } });
    const read = () => { const bad = t => { $("#cr-e", b).textContent = t; return null; }, pt = num($("#cr-pct", b).value);
      if (st.on === "profit" && !(pt > 0 && pt <= 100)) return bad("Enter a percent of the profit from 1 to 100.");
      for (const x of $$("[data-type]", b)) if (!pctOk(x.value.trim(), num(x.value))) return bad(`Enter a number from 0 to 100 for ${commName(x.dataset.type)}.`);
      for (const x of $$("[data-item]", b)) if (x.value.trim() !== "" && !pctOk(x.value.trim(), num(x.value))) return bad("Enter a number from 0 to 100 for each item, or leave it empty.");
      $("#cr-e", b).textContent = ""; return {steps: [...C.steps.filter(s => paid ? s.from <= today() : s.from < h.from), {...(paid ? {from: today(), after: new Date().toISOString()} : {from: h.from}), on: st.on, pct: st.pct, rates: st.rates, items: own}]}; };
    $("#cr-s", b).onclick = async () => { const v = read(); if (!v) return; await PJ.saveCommission(v); closeSheet(); toast("Commission saved"); };
    $("#cr-share", b).onclick = () => { if (!read()) return; const uniq = l => [...new Set(l)].join("\n"), rules = items.map(p => ({p, x: rule(p)}));
      const text = st.on === "profit" ? `Commission per piece\n${uniq(rules.filter(i => i.x.each > 0).map(i => `• ${label(i.p)}: ${peso(i.x.each)}`))}\n\nConsigned items: ${C.typeRate(st, "K")}% of the price`
        : `Percent of the price\n${types.map(k => `• ${commName(k)}: ${C.typeRate(st, k)}%`).join("\n")}` + (rules.some(i => i.x.pct !== C.typeRate(st, i.x.k)) ? `\n\nItems with their own rate\n${uniq(rules.filter(i => i.x.pct !== C.typeRate(st, i.x.k)).map(i => `• ${label(i.p)}: ${i.x.pct}%`))}` : "");
      shareText(`${D.settings.shopName} — commission\n\n${text}`, "Commission"); };
  });
}

/* ---- attendance (owner): read from the sales, returns, counts and closings each person already saves with their name and time ---- */
const hrs = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`; };
function attendanceScreen() {
  const k = U.atK || 0, h = PJ.period(today(), k), rows = PJ.attendance(h.from, h.to), people = new Map();
  for (const r of rows) { const p = people.get(r.byId) || {by: r.by, days: 0, hours: 0}; p.days++; p.hours += r.hours; people.set(r.byId, p); }
  return `${subHead("Attendance")}${halfNav(h, k, "atk")}
    ${people.size ? `<section class="card"><div class="list">${[...people.values()].map(p => `<div class="li"><span class="thumb">${esc(initials(p.by))}</span><span class="grow"><span class="t" style="display:block">${esc(p.by)}</span><span class="s">about ${hrs(p.hours)} between first and last entries</span></span><span class="amt">${p.days} day${p.days > 1 ? "s" : ""}</span></div>`).join("")}</div></section>
    <section class="card"><div class="list">${rows.map(r => `<div class="li" style="padding:8px 2px"><span class="grow"><span class="t" style="display:block;font-size:14px">${fdate(r.date)} · ${esc(r.by)}</span><span class="s">${r.first === r.last ? `One entry, ${ftime(r.first)}` : `First ${ftime(r.first)} · last ${ftime(r.last)}`}</span></span><span class="amt">${r.hours ? hrs(r.hours) : "—"}</span></div>`).join("")}</div></section>`
      : `<div class="empty">No staff activity in these 15 days.</div>`}
    <p class="note" style="margin:0">Based on the first and last sale, return, count or closing each person saved that day. Someone who arrives early shows from their first entry, and a day with no entries doesn't show. Don't cut pay from this alone, and let staff know you check it.</p>`;
}

/* ---- team ---- */
let team = null, teamErr = "";
async function loadTeam() { try { team = await PJ.limited(15000, () => S.api.members()); teamErr = ""; } catch (e) { teamErr = navigator.onLine === false ? "Connect to the internet to manage your team." : e.message; } render(); }
function teamScreen() {
  if (!team && !teamErr) { loadTeam(); return `${subHead("Team")}<div class="empty">Loading…</div>`; }
  const rows = (team || []).filter(m => m.role !== "removed" || true);
  const pend = rows.filter(m => m.role === "pending");
  return `${subHead("Team", `<button class="x" data-act="team-reload" aria-label="Refresh">${ic("sync")}</button>`)}
    ${teamErr ? `<div class="card bad">${esc(teamErr)}</div>` : ""}
    <div class="card"><b>Add a staff member</b><p class="note" style="margin:6px 0 0">Send them this app's link. They tap <b>Create an account</b>, then show up here for you to approve. Staff can sell, record utang payments and check stock — they can't see costs, profit or expenses.</p>
      <button class="btn block" id="tm-share" style="margin-top:10px">${ic("share")} Share app link</button></div>
    ${pend.length ? `<div class="section-h"><h2>Waiting for approval</h2></div><div class="card" style="padding:2px 12px"><div class="list">${pend.map(m => `<div class="li"><span class="thumb">${esc(initials(m.name || m.email))}</span><span class="grow"><span class="t ell" style="display:block">${esc(m.name || "—")}</span><span class="s">${esc(m.email)}</span></span><button class="btn" data-role="${m.user_id}:removed" style="min-height:44px;padding:6px 12px">Decline</button><button class="btn primary" data-role="${m.user_id}:staff" style="min-height:44px;padding:6px 12px">Approve</button></div>`).join("")}</div></div>` : ""}
    <div class="section-h"><h2>Members</h2></div>
    <div class="card" style="padding:2px 12px"><div class="list">${rows.filter(m => m.role !== "pending").map(m => `<div class="li"><span class="thumb">${esc(initials(m.name || m.email))}</span><span class="grow"><span class="t ell" style="display:block">${esc(m.name || "—")}${m.user_id === S.user.id ? " (you)" : ""}</span><span class="s">${esc(m.email)}</span></span>
      <span class="badge ${m.role === "owner" ? "ok" : m.role === "removed" ? "out" : ""}">${m.role}</span>
      ${m.user_id !== S.user.id && m.role === "staff" ? `<button class="btn danger" data-role="${m.user_id}:removed" style="min-height:44px;padding:6px 10px">Remove</button>` : m.role === "removed" ? `<button class="btn" data-role="${m.user_id}:staff" style="min-height:44px;padding:6px 10px">Restore</button>` : ""}</div>`).join("")}</div></div>`;
}

/* ---- settings ---- */
function settingsScreen(D) {
  const s = D.settings;
  return `${subHead("Shop settings")}<div class="card">
    <div class="field"><label for="st-name">Shop name</label><input class="in-text" id="st-name" value="${esc(s.shopName)}"></div>
    <div class="field"><label for="st-mm">Warn me when a sale's margin is below (%)</label><input class="in-text num" id="st-mm" inputmode="decimal" value="${esc(s.minMargin)}"></div>
    <div class="field"><label for="st-ft">Receipt footer</label><input class="in-text" id="st-ft" value="${esc(cleanFooter(s.receiptFooter))}"></div>
    <div class="field"><label for="st-cat">Product categories (comma separated)</label><input class="in-text" id="st-cat" value="${esc(s.categories.join(", "))}"></div>
    <div class="lbl" style="margin-bottom:6px">Staff can record utang payments</div>
    <div class="seg" style="margin-bottom:6px"><button class="chip" data-sp="0" aria-pressed="${!s.staffPayments}">No, only me</button><button class="chip" data-sp="1" aria-pressed="${!!s.staffPayments}">Yes</button></div>
    <p class="note" style="margin:0 0 12px">Staff can always sell on utang, but those sales wait for your approval.</p>
    <div class="field"><label for="st-goal">Daily sales goal (shows as a bar on Home; leave empty for none)</label><input class="in-text num" id="st-goal" inputmode="decimal" value="${esc(s.dailyGoal || "")}" placeholder="e.g. 15000"></div>
    <div class="lbl" style="margin-bottom:6px">Payment QR codes for the customer screen</div>
    <div class="two" style="margin-bottom:12px">${["gcash", "maya"].map(k => `<label class="qrpick">${(U.qr?.[k] ?? s[k + "QR"]) ? `<img src="${esc(U.qr?.[k] ?? s[k + "QR"])}" alt="">` : ic("camera")}<span>${k === "gcash" ? "GCash" : "Maya"} QR</span><input type="file" accept="image/*" data-qr="${k}" hidden></label>`).join("")}</div>
    <button class="btn primary block" id="st-save">Save settings</button></div>`;
}

/* ---- import ---- */
function importScreen(D) {
  return `${subHead("Import from old app")}
    <div class="card"><ol class="note" style="font-size:14px;padding-left:18px;margin:0;color:var(--ink)">
      <li>Open your <b>old Pickle Jar app</b> and use its <b>Backup / Export</b> button to download a <b>.json</b> file. Do this today so your latest sales are in it.</li>
      <li>Tap <b>Choose backup file</b> below and pick that file.</li>
      <li>Check the numbers, then tap Import. Stock counts will match the old app exactly.</li></ol></div>
    <label class="btn primary block">${ic("upload")} Choose backup file<input type="file" id="im-file" accept=".json,application/json" hidden></label>
    <div id="im-prev"></div>
    <p class="note">Importing the same file twice won't duplicate anything. It does reset those imported records to what's in the file, so import once, then use this app from here on.</p>`;
}

/* ================= printing: price tags + receipts ================= */
const cleanFooter = f => String(f || "").replace(/serve something fresh\.?/gi, "").replace(/\s{2,}/g, " ").trim();
const PRN_DEFAULT = {rcPaper: 58, rcVia: "rawbt", rcConn: "bt", rcAuto: true, lbVia: "pdf", lbConn: "bt", lbLang: "auto", lbOK: "", look: "mono", media: "lbl"};
const prnCfg = () => { const s = pref.get("printer", {}); return {...PRN_DEFAULT, ...s, ...(s.rc2 ? {} : {rcVia: "rawbt"})}; };
const setPrn = patch => pref.set("printer", {...prnCfg(), ...patch, rc2: true});
const directOK = kind => { const s = window.PJPrint?.support() || {}; return !!s[kind]; };
const CONN_LABEL = {bt: "Bluetooth", ble: "Bluetooth LE", usb: "USB"};
// Classic Bluetooth printers (POS-58, Y50) need Web Serial, which only Chrome has on Android
const needChrome = () => /android/i.test(navigator.userAgent) && !navigator.serial;
const chromeLink = () => `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
const chromeCard = () => needChrome() ? `<div class="card" style="border:1.5px solid var(--warn)"><b style="display:block">Open the app in Chrome to print</b>
  <p class="note" style="margin:6px 0 10px;color:var(--ink)">${/SamsungBrowser/i.test(navigator.userAgent) ? "Samsung Internet" : "This browser"} can't talk to Bluetooth printers. Chrome can. Open the app in Chrome, sign in once, then add it to the home screen from Chrome's ⋮ menu and use that icon from now on.</p>
  <a class="btn primary block" href="${chromeLink()}">Open in Chrome</a></div>` : "";
function prnError(e) {
  if (!e || e.name === "AbortError") return;
  if (e.name === "NotFoundError") return toast("No printer picked. Turn the printer on, close its own app, then tap Connect again.", true);
  toast(e.name === "SecurityError" ? "Tap Print again to pick the printer" : (e.message || "Printer didn't answer"), true);
}

function receiptLines(s) {
  const D = PJ.derive(); const left = D.saleLeft.get(s.id) ?? r2(s.total - s.paid); const L = [];
  const nm = i => `${i.name}${i.v ? " (" + i.v + ")" : ""}`;
  L.push({k: "title", text: D.settings.shopName}, {k: "center", text: "Sealed for better play", i: true}, {k: "rule"});
  L.push({k: "text", text: `Receipt #${s.no}`, b: true}, {k: "text", text: new Date(s.at || s.date).toLocaleString("en-PH", {dateStyle: "medium", timeStyle: s.no?.startsWith("OLD") ? undefined : "short"})});
  if (s.customer) L.push({k: "text", text: `Customer: ${s.customer}`});
  if (s.by) L.push({k: "text", text: `Served by: ${s.by}`});
  if (s.voided) L.push({k: "center", text: "*** VOIDED ***", b: true});
  L.push({k: "rule"});
  for (const i of s.items) L.push({k: "text", text: nm(i), b: true}, {k: "lr", l: `  ${i.qty} × ${peso(i.price)}`, r: peso(i.qty * i.price)});
  for (const i of s.freebies || []) L.push({k: "lr", l: `FREE: ${i.qty} × ${nm(i)}`, r: "₱0"});
  L.push({k: "rule"});
  if (s.disc) { L.push({k: "lr", l: "Subtotal", r: peso(s.items.reduce((t, i) => t + i.qty * i.price, 0))}, {k: "lr", l: "Discount", r: "−" + peso(s.disc)}); }
  L.push({k: "total", l: "TOTAL", r: peso(s.total)});
  if (s.deposit) L.push({k: "lr", l: s.depMethod === PJ.EXCHANGE ? "Exchange credit" : "Deposit (pre-order)", r: peso(s.deposit)});
  if ((s.split || []).length) for (const x of s.split) L.push({k: "lr", l: `Paid (${x.method})`, r: peso(x.amount)});
  else if (s.paid - (s.deposit || 0) > 0) L.push({k: "lr", l: `Paid${s.method ? " (" + s.method + ")" : ""}`, r: peso(s.paid - (s.deposit || 0))});
  if (s.tendered) L.push({k: "lr", l: "Cash received", r: peso(s.tendered)}, {k: "lr", l: "Change", r: peso(s.change || 0)});
  for (const rt of D.retBySale.get(s.id) || []) { L.push({k: "rule"}, {k: "text", text: `RETURNED ${fdate(rt.date)}`, b: true}); for (const i of rt.items) L.push({k: "text", text: `  ${i.qty} × ${nm(i)}`});
    if (rt.toUtang) L.push({k: "lr", l: "  Off balance", r: peso(rt.toUtang)}); if (rt.refund) L.push({k: "lr", l: `  ${rt.method === PJ.EXCHANGE ? "Exchange credit" : "Refunded (" + rt.method + ")"}`, r: peso(rt.refund)}); }
  if (left > 0) L.push({k: "lr", l: "Balance due", r: peso(left), b: true});
  L.push({k: "rule"});
  const ft = cleanFooter(D.settings.receiptFooter) || "Thank you!";
  L.push({k: "center", text: ft});
  if (!/sealed for better play/i.test(ft)) L.push({k: "center", text: "— Sealed for better play —", i: true});
  return L;
}
const printReceiptNow = s => printLines(receiptLines(s), "Receipt " + s.no);
async function printLines(lines, name) {
  const c = prnCfg();
  try {
    if (c.rcVia === "direct") { if (!directOK(c.rcConn)) return printerSheet("This phone's browser can't print straight to a printer. Use Chrome on Android, or pick the print menu or a picture.");
      toast("Printing…"); await PJPrint.receiptDirect(lines, c.rcPaper, c.rcConn); toast("Receipt printed"); }
    else if (c.rcVia === "rawbt") { if (!/android/i.test(navigator.userAgent)) return printerSheet("The RawBT app is for Android phones. On this device, pick the print menu or a picture.");
      await PJPrint.receiptRawBT(lines, c.rcPaper); }
    else if (c.rcVia === "image") await PJPrint.receiptImage(lines, c.rcPaper, name);
    else await PJPrint.printReceipt(lines, c.rcPaper);
  } catch (e) { prnError(e); }
}
async function autoPrintReceipt(s) {
  const c = prnCfg(); if (!c.rcAuto) return;
  if (c.rcVia === "rawbt") { if (/android/i.test(navigator.userAgent)) PJPrint.receiptRawBT(receiptLines(s), c.rcPaper).catch(() => {}); return; }
  if (c.rcVia !== "direct" || !directOK(c.rcConn)) return;
  try { const t = await PJPrint.connect("receipt", c.rcConn, false); if (!t) return toast("Tap Print to connect the receipt printer");
    await PJPrint.receiptDirect(receiptLines(s), c.rcPaper, c.rcConn); } catch (e) { prnError(e); }
}

/* ---- price tags screen ---- */
const tagSel = () => pref.get("tagSel", {});
const saveTagSel = t => pref.set("tagSel", t);
function tagRow(p, sel) {
  const brand = p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? p.brand : "";
  return {name: p.name, det: [brand, p.model].filter(Boolean).join(" · "), cat: p.category || "", price: p.price, was: sel?.was || "", code: p.sku || "", qty: sel?.q || 0};
}
function tagList(D) { const q = (U.tagQ || "").trim().toLowerCase();
  return D.products.filter(p => sellable(p) && (!U.tagCat || p.category === U.tagCat) && (!q || [p.name, p.brand, p.model, p.sku, p.category].join(" ").toLowerCase().includes(q))); }
function tagsScreen(D) {
  const c = prnCfg(); const sel = tagSel(); const q = (U.tagQ || "").trim().toLowerCase();
  const prods = D.products.filter(sellable);
  const cats = [...new Set(prods.map(p => p.category).filter(Boolean))].sort();
  const list = tagList(D);
  const chosen = prods.filter(p => sel[p.id]?.q > 0); const n = chosen.reduce((t, p) => t + sel[p.id].q, 0);
  const via = c.lbVia === "pdf" ? "as a PDF or images, exactly 50 × 30 mm in high resolution (610 dpi), to open in FlashLabel Pro" : c.lbVia === "direct" ? `straight to the sticker printer (${CONN_LABEL[c.lbConn]})` : c.lbVia === "image" ? "as pictures for the printer's app" : c.media === "a4" ? "with the print menu, on A4 sheets" : "with the print menu, one per label";
  return `${subHead("Price tags")}
    <div class="card"><div class="lbl" style="margin-bottom:6px">Look</div>
      <div class="seg"><button class="chip" data-tlook="mono" aria-pressed="${c.look !== "brand"}">Black on white (sticker printer)</button><button class="chip" data-tlook="brand" aria-pressed="${c.look === "brand"}">Black and green (colour printer)</button></div>
      <p class="note" style="margin:10px 0 0">Prints ${via}. <button class="link" id="tg-prn">Printer settings</button></p></div>
    ${chromeCard()}
    ${c.lbVia === "direct" ? (() => { const nm = window.PJPrint?.connected("label");
      return `<div class="card" style="${nm ? "" : "border:1.5px solid var(--warn)"}"><div class="row"><span class="grow"><b style="display:block">Sticker printer</b><span class="s ${nm ? "good" : "warn"}">${nm ? "Connected: " + esc(nm) : "Not connected"}</span></span>
        <button class="btn ${nm ? "" : "primary"}" id="tg-conn">${nm ? "Reconnect" : "Connect"}</button></div>
        ${nm ? "" : `<p class="note" style="margin:8px 0 0">Turn the printer on and close FlashLabel Pro, then tap Connect and pick the printer (for example Y50_12FD) from the list. If the list is empty, first pair the printer in the phone's Bluetooth settings. Not in the list? <button class="link" id="tg-other">Try the other Bluetooth type</button></p>`}</div>`; })() : ""}
    ${chosen.length ? `<div class="card"><div class="section-h" style="margin:0 0 8px"><h2 style="font-size:15px">${n} tag${n === 1 ? "" : "s"} to print</h2><button class="link" id="tg-clear">Clear</button></div>
      <div class="tagprev">${chosen.slice(0, 8).map(p => `<img data-tagprev="${p.id}" alt="Price tag for ${esc(p.name)}" width="250" height="150">`).join("")}</div>
      ${chosen.length > 8 ? `<p class="note">+ ${chosen.length - 8} more</p>` : ""}</div>` : ""}
    <div class="row"><div class="search grow">${ic("search")}<input id="tag-q" type="search" placeholder="Search products" value="${esc(U.tagQ || "")}" autocomplete="off"></div></div>
    ${cats.length > 1 ? `<div class="seg" style="margin-bottom:4px"><button class="chip" data-tcat="" aria-pressed="${!U.tagCat}">All</button>${cats.map(k => `<button class="chip" data-tcat="${esc(k)}" aria-pressed="${U.tagCat === k}">${esc(k)}</button>`).join("")}</div>` : ""}
    <div class="lbl" style="margin:6px 0 6px">Quick fill${U.tagCat || q ? " (only the items shown)" : ""}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:0"><button class="chip" id="tg-all">1 tag each</button><button class="chip" id="tg-stock">1 tag per piece in stock</button></div>
    ${prods.length ? `<div class="card" style="padding:4px 12px"><div class="list cols">${list.map(p => { const s = sel[p.id] || {}; const k = s.q || 0;
      return `<div class="li"><span class="grow"><span class="t ell" style="display:block">${esc(pname(p))}</span><span class="s num">${peso(p.price)}${p.sku ? " · " + esc(p.sku) : ""} · ${D.stockOf(p.id)} in stock</span>
        ${k ? `<label class="s" style="display:flex;align-items:center;gap:6px;margin-top:6px">Was ₱ <input class="in-text num" data-twas="${p.id}" inputmode="decimal" value="${esc(s.was || "")}" placeholder="optional" style="width:110px;min-height:44px;padding:6px 10px"></label>` : ""}</span>
        <span class="stepper"><button class="btn" data-tq="${p.id}:-1" aria-label="One less" ${k ? "" : "disabled"} style="min-height:44px;padding:0 12px">−</button><input class="in-text num" data-tqn="${p.id}" inputmode="numeric" value="${k || ""}" placeholder="0" aria-label="Number of tags" style="width:52px;min-height:44px;padding:6px;text-align:center"><button class="btn" data-tq="${p.id}:1" aria-label="One more" style="min-height:44px;padding:0 12px">+</button></span></div>`; }).join("") || `<div class="empty">No match</div>`}</div></div>`
      : `<div class="empty">No products yet.</div>`}
    <div style="height:70px"></div>
    ${n ? `<div class="cartbar" style="padding:8px;gap:8px;background:var(--surface);border:1px solid var(--line)"><button class="btn primary grow" id="tg-pdf" style="min-height:48px">${ic("download")} PDF · ${n} tag${n === 1 ? "" : "s"}</button><button class="btn" id="tg-img" style="min-height:48px">${ic("download")} Images</button><button class="btn" id="tg-print" style="min-height:48px" aria-label="Print straight to the printer">${ic("printer")}</button></div>` : ""}`;
}
function bindTags(D) {
  const c = prnCfg();
  $$("[data-tlook]").forEach(b => b.onclick = () => { setPrn({look: b.dataset.tlook}); render(); });
  if ($("#tg-prn")) $("#tg-prn").onclick = () => printerSheet();
  if ($("#tg-conn")) $("#tg-conn").onclick = () => connectLabel(prnCfg().lbConn);
  if ($("#tg-other")) $("#tg-other").onclick = () => { const k = prnCfg().lbConn === "ble" ? "bt" : "ble"; setPrn({lbConn: k}); connectLabel(k); };
  const qi = $("#tag-q"); if (qi) qi.oninput = () => { U.tagQ = qi.value; render(); };
  $$("[data-tq]").forEach(b => b.onclick = () => { const [id, d] = b.dataset.tq.split(":"); const t = tagSel(); const k = Math.max(0, (t[id]?.q || 0) + +d);
    if (k) t[id] = {...(t[id] || {}), q: k}; else delete t[id]; saveTagSel(t); render(); });
  $$("[data-tqn]").forEach(i => i.onchange = () => { const t = tagSel(); const k = Math.max(0, Math.min(999, parseInt(i.value) || 0)); if (k) t[i.dataset.tqn] = {...(t[i.dataset.tqn] || {}), q: k}; else delete t[i.dataset.tqn]; saveTagSel(t); render(); });
  $$("[data-twas]").forEach(i => i.oninput = () => { const t = tagSel(); if (t[i.dataset.twas]) { t[i.dataset.twas].was = i.value; saveTagSel(t); drawPreviews(D, [i.dataset.twas]); } });
  if ($("#tg-clear")) $("#tg-clear").onclick = () => { saveTagSel({}); render(); };
  $$("[data-tcat]").forEach(b => b.onclick = () => { U.tagCat = b.dataset.tcat; render(); });
  const bulk = per => { const t = tagSel(); let k = 0; for (const p of tagList(D)) { const s = D.stockOf(p.id); if (per && s <= 0) continue; t[p.id] = {...(t[p.id] || {}), q: per ? s : 1}; k++; } saveTagSel(t); toast(`${k} product${k === 1 ? "" : "s"} added`); render(); };
  if ($("#tg-all")) $("#tg-all").onclick = () => bulk(false);
  if ($("#tg-stock")) $("#tg-stock").onclick = () => bulk(true);
  if ($("#tg-print")) $("#tg-print").onclick = () => printTagsNow(D);
  if ($("#tg-pdf")) $("#tg-pdf").onclick = () => printTagsNow(D, "pdf");
  if ($("#tg-img")) $("#tg-img").onclick = () => printTagsNow(D, "image");
  drawPreviews(D);
}
let prevSeq = 0;
async function drawPreviews(D, only) {
  if (!window.PJPrint) return; const seq = ++prevSeq; const sel = tagSel(); const look = prnCfg().look;
  try { await document.fonts.ready; } catch {}
  for (const img of $$("[data-tagprev]")) { if (seq !== prevSeq) return; const id = img.dataset.tagprev; if (only && !only.includes(id)) continue;
    const p = D.P.get(id); if (p) img.src = PJPrint.drawTag(tagRow(p, sel[id]), look, 10).toDataURL("image/png"); }
}
async function connectLabel(kind) {
  if (!directOK(kind)) return printerSheet("This phone's browser can't connect to printers. Use Chrome on Android, or choose 'Pictures for its app'.");
  try { await PJPrint.disconnect("label"); const t = await PJPrint.connect("label", kind); toast("Connected: " + t.name); } catch (e) { prnError(e); }
  render();
}
// sends tags; until a language is confirmed on this device, asks "did it print?" and tries the next language if not
const LANGS = ["ypl", "tspl", "escpos"];
async function sendTags(rows, c, tryLang) {
  const lang = tryLang || (c.lbLang === "auto" ? (c.lbOK || "auto") : c.lbLang);
  toast("Sending to the sticker printer…");
  let r; try { r = await PJPrint.tagsDirect(rows, c.look, c.lbConn, lang); } catch (e) { render(); return prnError(e); }
  render();
  if (c.lbLang !== "auto" || c.lbOK === r.lang) return toast(`${r.n} tag${r.n === 1 ? "" : "s"} sent`);
  const tried = [...(sendTags.tried || []), r.lang]; sendTags.tried = tried;
  openSheet("Did the tag come out?", `<p class="note" style="font-size:14.5px;color:var(--ink)">The app sent the tag to <b>${esc(r.name)}</b>. Check the printer.</p>
    <div class="btns" style="margin-top:14px"><button class="btn" id="dp-no">No, nothing or garbage</button><button class="btn primary" id="dp-yes">Yes, it printed</button></div>`, b => {
    $("#dp-yes", b).onclick = () => { setPrn({lbOK: r.lang}); sendTags.tried = []; closeSheet(); toast("Saved. Tags will print this way from now on"); };
    $("#dp-no", b).onclick = () => { closeSheet(true); const next = LANGS.find(l => !tried.includes(l));
      if (next) return sendTags(rows.slice(0, 1).map(x => ({...x, qty: 1})), prnCfg(), next);
      sendTags.tried = []; setPrn({lbVia: "pdf"});
      openSheet("Use the printer's app instead", `<p class="note" style="font-size:14.5px;color:var(--ink)">This printer doesn't take tags straight from the app. From now on, the button makes a PDF of your tags. Open it in FlashLabel Pro and print it there.</p><div class="btns" style="margin-top:14px"><button class="btn primary" data-x>OK</button></div>`);
      render(); };
  });
}
function savedHelp(what) {
  openSheet(`${what === "PDF" ? "PDF" : "Images"} saved to the phone`, `<ol class="note" style="font-size:14.5px;color:var(--ink);padding-left:18px;margin:0">
    <li>Open <b>FlashLabel Pro</b> the normal way (from the home screen) and connect the printer there.</li>
    <li>Choose ${what === "PDF" ? "<b>PDF</b> printing (or Import / Document)" : "<b>Image</b> printing (or Picture / Photo)"}, then open <b>Downloads</b> and pick the file${what === "PDF" ? "" : "s"} that start${what === "PDF" ? "s" : ""} with "${what === "PDF" ? "Pickle Jar price tags" : "Price tag"}".</li>
    <li>Set the label size to <b>50 × 30 mm</b> and print.${what === "PDF" ? " Each page is one tag, already in order with the copies." : " Set the number of copies there."}</li></ol>
    <div class="btns" style="margin-top:14px"><button class="btn primary" data-x>Got it</button></div>`);
}
async function printTagsNow(D, how) {
  const c = prnCfg(); if (how) c.lbVia = how; else if (c.lbVia === "pdf" || c.lbVia === "image") c.lbVia = "direct"; const sel = tagSel();
  const rows = D.products.filter(p => sel[p.id]?.q > 0).map(p => tagRow(p, sel[p.id]));
  if (!rows.length) return;
  try {
    if (c.lbVia === "direct") { if (!directOK(c.lbConn)) return printerSheet("This phone's browser can't print straight to a printer. Use Chrome on Android, or save pictures for the printer's app.");
      await sendTags(rows, c); }
    else if (c.lbVia === "pdf") { const r = await PJPrint.tagsPDF(rows, c.look); if (r === "saved") savedHelp("PDF"); }
    else if (c.lbVia === "image") { const r = await PJPrint.tagImages(rows, c.look); if (r === "saved") savedHelp("images"); }
    else await PJPrint.printTags(rows, c.look, c.media);
  } catch (e) { prnError(e); }
}

/* ---- printers on this device ---- */
function printerSheet(warn) {
  const draw = () => { const c = prnCfg(); const sup = window.PJPrint?.support() || {};
    const chip = (attr, val, cur, label, dis) => `<button class="chip" data-${attr}="${val}" aria-pressed="${String(cur) === String(val)}" ${dis ? "disabled" : ""}>${label}</button>`;
    const conns = (attr, cur) => `<div class="lbl" style="margin:10px 0 6px">Connection</div><div class="seg">${["bt", "ble", "usb"].map(k => chip(attr, k, cur, CONN_LABEL[k] + (sup[k] ? "" : " (not on this browser)"), !sup[k])).join("")}</div>`;
    const st = slot => { const n = window.PJPrint?.connected(slot); return n ? `<span class="badge ok">Connected: ${esc(n)}</span>` : `<span class="badge">Not connected</span>`; };
    return `${chromeCard() ? `<div style="margin-bottom:12px">${chromeCard()}</div>` : ""}${warn ? `<div class="card" style="border:1.5px solid var(--warn);margin-bottom:12px"><p class="note" style="margin:0;color:var(--ink)">${esc(warn)}</p></div>` : ""}
    <div class="card" style="background:var(--surface-2)"><div class="row"><b class="grow">Receipt printer</b>${c.rcVia === "direct" ? st("receipt") : ""}</div>
      <div class="lbl" style="margin:10px 0 6px">Paper width</div><div class="seg">${chip("rp", 58, c.rcPaper, "58 mm (POS-58)")}${chip("rp", 80, c.rcPaper, "80 mm")}</div>
      <div class="lbl" style="margin:10px 0 6px">How it prints</div><div class="seg">${chip("rv", "rawbt", c.rcVia, "RawBT app (recommended)")}${chip("rv", "direct", c.rcVia, "Straight from the app")}${chip("rv", "print", c.rcVia, "Print menu")}${chip("rv", "image", c.rcVia, "Picture")}</div>
      ${c.rcVia === "direct" ? conns("rc", c.rcConn) : ""}
      ${c.rcVia === "direct" || c.rcVia === "rawbt" ? `<div class="seg" style="margin-top:10px">${chip("ra", "1", c.rcAuto ? "1" : "0", "Print after every sale")}${chip("ra", "0", c.rcAuto ? "1" : "0", "Only when I tap Print")}</div>` : ""}
      <p class="note" style="margin:10px 0 0">${c.rcVia === "rawbt" ? "Uses the free RawBT app to talk to the printer. One-time setup: install RawBT from the Play Store, open it, tap the printer settings, pick Bluetooth, choose your POS-58, then press its Test button. After that, receipts print by themselves after each sale (or tap Print on any receipt). If RawBT isn't installed, Print opens its Play Store page. Do this setup on every phone that sells." : c.rcVia === "direct" ? "Pair the printer in the phone's Bluetooth settings first (PIN is usually 0000 or 1234), then tap Test and pick it from the list. Works in Chrome on Android or a PC." : c.rcVia === "print" ? "Opens the phone's print menu. The printer must be set up as a phone printer." : "Saves the receipt as a picture to share or print from another app."}</p>
      <div class="btns" style="margin-top:10px">${c.rcVia === "direct" && window.PJPrint?.connected("receipt") ? `<button class="btn" id="pr-rdis">Disconnect</button>` : ""}${c.rcVia === "direct" ? `<button class="btn" id="pr-rconn">Connect</button>` : ""}<button class="btn primary" id="pr-rtest">${ic("printer")} Test receipt</button></div></div>
    <div class="card" style="background:var(--surface-2);margin-top:12px"><div class="row"><b class="grow">Sticker printer (price tags)</b>${c.lbVia === "direct" ? st("label") : ""}</div>
      <div class="lbl" style="margin:10px 0 6px">How it prints</div><div class="seg">${chip("lv", "pdf", c.lbVia, "PDF for its app")}${chip("lv", "direct", c.lbVia, "Straight from the app")}${chip("lv", "image", c.lbVia, "Pictures for its app")}${chip("lv", "print", c.lbVia, "Print menu")}</div>
      ${c.lbVia === "direct" ? conns("lc", c.lbConn) + `<div class="lbl" style="margin:10px 0 6px">Printer language</div><div class="seg">${chip("ll", "auto", c.lbLang, "Automatic")}${chip("ll", "ypl", c.lbLang, "YPL")}${chip("ll", "tspl", c.lbLang, "TSPL")}${chip("ll", "escpos", c.lbLang, "ESC/POS")}</div>` : ""}
      ${c.lbVia === "print" ? `<div class="lbl" style="margin:10px 0 6px">Paper</div><div class="seg">${chip("lm", "lbl", c.media, "50 × 30 label roll")}${chip("lm", "a4", c.media, "A4 sheet, 36 per page")}</div>` : ""}
      <p class="note" style="margin:10px 0 0">${c.lbVia === "pdf" ? "Makes one PDF with a 50 × 30 mm page per tag. Share it to FlashLabel Pro (or save it, then open it there) and print." : c.lbVia === "direct" ? "Close the printer's own app first (only one app can hold the printer), then tap Test and pick the printer. If nothing prints or it prints garbage, switch the language and test again. Label size 50 × 30 mm with a 2 mm gap." : c.lbVia === "image" ? "Saves one 50 × 30 mm picture per product. Open it in the printer's app (FlashLabel Pro: add a picture to a 50 × 30 label) and set the number of copies there." : "Opens the phone's print menu. Set scale to 100% and margins to none."}</p>
      <div class="btns" style="margin-top:10px">${c.lbVia === "direct" && window.PJPrint?.connected("label") ? `<button class="btn" id="pr-ldis">Disconnect</button>` : ""}${c.lbVia === "direct" ? `<button class="btn" id="pr-lconn">Connect</button>` : ""}<button class="btn primary" id="pr-ltest">${ic("printer")} Test tag</button></div></div>`; };
  const sample = {name: "Sample paddle 16mm", det: "Test print · 50 × 30 mm", cat: "Paddle", price: "6500", was: "", code: "TEST-001", qty: 1};
  const testSale = () => ({id: "test", no: "TEST", at: new Date().toISOString(), date: today(), by: S.member?.name || "", items: [{name: "Test item", qty: 2, price: 250}], total: 500, paid: 500, method: "Cash", tendered: 1000, change: 500});
  openSheet("Printers on this device", `<div id="prn"></div>`, b => {
    const box = $("#prn", b);
    const paint = () => { box.innerHTML = draw(); wire(); };
    const wire = () => {
      const set = (attr, key, conv = v => v) => $$(`[data-${attr}]`, box).forEach(x => x.onclick = () => { setPrn({[key]: conv(x.dataset[attr])}); warn = ""; paint(); });
      set("rp", "rcPaper", Number); set("rv", "rcVia"); set("rc", "rcConn"); set("ra", "rcAuto", v => v === "1");
      set("lv", "lbVia"); set("lc", "lbConn"); set("ll", "lbLang"); set("lm", "media");
      $("#pr-rtest", box).onclick = async () => { await printReceiptNow(testSale()); paint(); };
      $("#pr-ltest", box).onclick = async () => { const c = prnCfg(); try {
        if (c.lbVia === "direct") { if (!directOK(c.lbConn)) return toast("Not on this browser", true); closeSheet(true); return sendTags([sample], c); }
        else if (c.lbVia === "pdf") await PJPrint.tagsPDF([sample], c.look);
        else if (c.lbVia === "image") await PJPrint.tagImages([sample], c.look); else await PJPrint.printTags([sample], c.look, c.media);
      } catch (e) { prnError(e); } paint(); };
      if ($("#pr-lconn", box)) $("#pr-lconn", box).onclick = async () => { await connectLabel(prnCfg().lbConn); paint(); };
      if ($("#pr-rconn", box)) $("#pr-rconn", box).onclick = async () => { try { const t = await PJPrint.connect("receipt", prnCfg().rcConn); toast("Connected: " + t.name); } catch (e) { prnError(e); } paint(); };
      if ($("#pr-rdis", box)) $("#pr-rdis", box).onclick = async () => { await PJPrint.disconnect("receipt"); paint(); };
      if ($("#pr-ldis", box)) $("#pr-ldis", box).onclick = async () => { await PJPrint.disconnect("label"); paint(); };
    };
    paint();
  });
}

/* ================= events ================= */
function bind(D) {
  $$("[data-tab]").forEach(b => b.onclick = () => { U.tab = b.dataset.tab; U.sub = null; pref.set("tab", U.tab); if (U.tab === "stock") U.stockF = U.stockF || "all"; render(); });
  $$("[data-money]").forEach(b => b.onclick = () => { U.sub = b.dataset.money; history.replaceState({sub: 1}, ""); render(); });
  $$("[data-go]").forEach(b => b.onclick = () => { U.sub = b.dataset.go; if (U.sub === "team") team = null; history.pushState({sub: 1}, ""); render(); });
  $$("[data-back]").forEach(b => b.onclick = () => history.back());
  if ($("#m-printers")) $("#m-printers").onclick = () => printerSheet();
  if (U.sub === "tags") bindTags(D);
  $$("[data-period]").forEach(b => b.onclick = () => { U.period = b.dataset.period; render(); });
  $$("[data-stockf]").forEach(b => b.onclick = () => { U.stockF = b.dataset.stockf; U.tab = "stock"; U.sub = null; render(); });
  $$("[data-cat]").forEach(b => b.onclick = () => { U.sellCat = b.dataset.cat; render(); });
  $$("[data-act=new-consignor]").forEach(b => b.onclick = newConsignorSheet);
  $$("[data-act=consign-sale]").forEach(b => b.onclick = () => consignSaleSheet(U.sellQ.trim()));
  $$("[data-act=new-product]").forEach(b => b.onclick = () => productForm(null));
  $$("[data-act=add-stock]").forEach(b => b.onclick = () => addStockSheet());
  bindLists();
  const sb = $("#syncbtn"); if (sb) sb.onclick = () => { if (U.needSignIn) return signInSheet(); if (PJ.isStore()) return sendSheet(); PJ.syncNow({manual: true}).then(() => { const n = PJ.pendingCount(); toast(S.sync.state === "ok" ? (n ? `${n} still waiting` : "All synced") : navigator.onLine === false ? "You're offline — changes are saved on this device" : "Couldn't sync: " + S.sync.error, S.sync.state === "err"); }); };
  const cb = $("#cartbar"); if (cb) cb.onclick = checkoutSheet;
  const cp = $("#cartpanel"); if (cp) { document.body.style.setProperty("--cart-h", cp.offsetHeight + "px");
    $$("[data-cpdec]", cp).forEach(x => x.onclick = () => { const k = +x.dataset.cpdec; if (--U.cart.items[k].qty <= 0) U.cart.items.splice(k, 1); saveCart(); buzz(); render(); });
    $$("[data-cpinc]", cp).forEach(x => x.onclick = () => { const i = U.cart.items[+x.dataset.cpinc]; const p = D.P.get(i.pid); if (p && !canAddOne(D, p, i.v)) return; i.qty++; saveCart(); buzz(); render(); }); }
  const live = (id, key, part, fn) => { const el = $("#" + id); if (el) el.oninput = e => { U[key] = e.target.value; const box = $("#" + part); if (box) { box.innerHTML = fn(PJ.derive()); bindLists(); } }; };
  live("sell-q", "sellQ", "sell-res", sellResults);
  live("stock-q", "stockQ", "stock-res", stockResults);
  const hq = $("#hist-q"); if (hq) hq.oninput = e => { U.histQ = e.target.value; render(); };
  const ut = $("#ut-q"); if (ut) ut.oninput = e => { U.utQ = e.target.value; render(); };
  const up = $("#ut-paid"); if (up) up.onclick = () => { U.utPaid = !U.utPaid; render(); };
  $$("[data-hm]").forEach(b => b.onclick = () => { U.histMonth = shiftMonth(U.histMonth, +b.dataset.hm); render(); });
  $$("[data-em]").forEach(b => b.onclick = () => { U.expMonth = shiftMonth(U.expMonth, +b.dataset.em); render(); });
  $$("[data-act=new-exp]").forEach(b => b.onclick = () => expenseSheet(null));
  $$("[data-act=new-pre]").forEach(b => b.onclick = () => preorderSheet(null));
  $$("[data-act=new-cust]").forEach(b => b.onclick = () => customerEditSheet(null));
  $$("[data-theme-set]").forEach(b => b.onclick = () => { const t = b.dataset.themeSet; pref.set("theme", t); if (t === "light") document.documentElement.dataset.theme = "light"; else delete document.documentElement.dataset.theme;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#F4EFE4" : "#0A0907"; render(); });
  $$("[data-act=new-cash]").forEach(b => b.onclick = () => cashEntrySheet(null));
  $$("[data-act=opening]").forEach(b => b.onclick = () => openingSheet());
  $$("[data-atk]").forEach(b => b.onclick = () => { U.atK = Math.max(0, (U.atK || 0) + +b.dataset.atk); render(); });
  $$("[data-prk]").forEach(b => b.onclick = () => { U.prK = Math.max(0, (U.prK || 0) + +b.dataset.prk); render(); });
  $$("[data-prgo]").forEach(b => b.onclick = () => { U.prAll = false; U.prK = +b.dataset.prgo; render(); window.scrollTo(0, 0); });
  $$("[data-prall]").forEach(b => b.onclick = () => { U.prAll = !!b.dataset.prall; render(); });
  $$("[data-act=share-accounts]").forEach(b => b.onclick = statementSheet);
  $$("[data-stmt]").forEach(b => b.onclick = () => { U.stmt = b.dataset.stmt; render(); });
  $$("[data-act=set-implicit]").forEach(b => b.onclick = implicitSheet);
  $$("[data-payk]").forEach(b => b.onclick = () => { U.prK = +b.dataset.payk; U.prAll = false; U.sub = "staffcomm"; history.pushState({sub: 1}, ""); render(); window.scrollTo(0, 0); });
  $$("[data-act=share-profit]").forEach(b => b.onclick = shareProfit);
  $$("[data-commsale]").forEach(b => b.onclick = async () => { const rec = PJ.get(b.dataset.commsale); if (rec) await PJ.put("sale", {...rec.data, commStaff: !rec.data.commStaff}, rec.id); });
  $$("[data-act=daily-rate]").forEach(b => b.onclick = dailySheet);
  $$("[data-act=pay-slip]").forEach(b => b.onclick = paySlipSheet);
  $$("[data-act=pay-staff]").forEach(b => b.onclick = payStaffSheet);
  $$("[data-payday]").forEach(b => b.onclick = () => tapPayDay(b.dataset.payday, +b.dataset.v));
  $$("[data-act=share-comm]").forEach(b => b.onclick = shareComm);
  $$("[data-act=comm-rates]").forEach(b => b.onclick = commRatesSheet);
  $$("[data-showpay]").forEach(b => b.onclick = () => toggleShowPay(b.dataset.showpay));
  $$("[data-mypay]").forEach(b => b.onclick = () => { U.myPayK = +b.dataset.mypay; render(); });
  $$("[data-act=mypay-print]").forEach(b => b.onclick = () => { const s = mySlip(); printLines(s.lines, `Pay slip ${halfLabel(s)}`); });
  $$("[data-act=mypay-send]").forEach(b => b.onclick = async () => { const s = mySlip(); try { await PJPrint.receiptImage(s.lines, prnCfg().rcPaper, `Pay slip ${halfLabel(s)}`); } catch (e) { prnError(e); } });
  $$("[data-act=set-rate]").forEach(b => b.onclick = rateSheet);
  $$("[data-act=last-report]").forEach(b => b.onclick = () => { U.prAll = false; U.prK = 1; U.sub = "profit"; render(); });
  $$("[data-act=count-cash]").forEach(b => b.onclick = () => countCashSheet());
  $$("[data-act=collect]").forEach(b => b.onclick = () => collectSheet());
  $$("[data-act=all-checks]").forEach(b => b.onclick = () => { U.allChecks = !U.allChecks; render(); });
  $$("[data-act=close-day]").forEach(b => b.onclick = e => { e.stopPropagation(); closingSheet(); });
  $$("[data-cashe]").forEach(b => b.onclick = () => { const e = D.cashEntries.find(x => x.id === b.dataset.cashe); if (e) (e.type === "collect" ? collectSheet : cashEntrySheet)(e); });
  $$("[data-closing]").forEach(b => b.onclick = () => { const c = D.closings.find(x => x.id === b.dataset.closing); if (c) closingSheet(c); });
  $$("[data-cm]").forEach(b => b.onclick = () => { U.cashMonth = shiftMonth(U.cashMonth, +b.dataset.cm); render(); });
  $$("[data-pre]").forEach(b => b.onclick = () => preorderSheet(D.preorders.find(p => p.id === b.dataset.pre)));
  const pa = $("#pre-all"); if (pa) pa.onclick = () => { U.preAll = !U.preAll; render(); };
  $$("[data-con]").forEach(b => b.onclick = () => consignorSheet(b.dataset.con));
  const cntLabel = () => { const sv = $("#cnt-save"); const n = countTotal(); if (sv) { sv.disabled = !n; sv.style.opacity = n ? "" : ".5"; sv.querySelector(".grow").textContent = n ? `${isOwner() ? "Save" : "Send"} ${n} count${n === 1 ? "" : "s"}` : "Count items to save"; } };
  const setCnt = (k, v, el) => { if (v === "" || v === null) delete U.counts[k]; else U.counts[k] = String(v); pref.set("counts", U.counts); if (el && el.value !== String(v ?? "")) el.value = v ?? ""; cntLabel(); };
  $$("[data-cnt]").forEach(b => b.oninput = () => setCnt(b.dataset.cnt, b.value.trim(), null));
  $$("[data-cp1]").forEach(b => b.onclick = () => { const k = b.dataset.cp1; const el = b.parentElement.querySelector("[data-cnt]"); setCnt(k, (+num(U.counts[k] ?? 0)) + 1, el); buzz(8); });
  $$("[data-cm1]").forEach(b => b.onclick = () => { const k = b.dataset.cm1; const el = b.parentElement.querySelector("[data-cnt]"); const v = +num(U.counts[k] ?? 0); setCnt(k, v <= 0 ? 0 : v - 1, el); });
  const cq = $("#cnt-q"); if (cq) cq.oninput = e => { U.cntQ = e.target.value; render(); };
  $$("[data-act=new-item]").forEach(b => b.onclick = () => newItemSheet(null));
  $$("[data-ni]").forEach(b => b.onclick = () => newItemSheet(+b.dataset.ni));
  const cs = $("#cnt-save"); if (cs) cs.onclick = () => { const n = countTotal(); confirmSheet(isOwner() ? "Save counts?" : "Send count to the owner?", isOwner() ? `${n} item${n === 1 ? "" : "s"} will be set to the number you counted.` : `${n} item${n === 1 ? "" : "s"} counted. The owner approves it before stock changes.`, isOwner() ? "Save counts" : "Send", saveCounts); };
  $$("[data-act=review-counts]").forEach(b => b.onclick = () => countReviewSheet());
  $$("[data-act=review-utang]").forEach(b => b.onclick = () => utangApprovalSheet());
  $$("[data-act=review-prices]").forEach(b => b.onclick = () => staffCheckSheet());
  $$("[data-act=refused]").forEach(b => b.onclick = () => refusedSheet());
  const per = $("#period"); if (per) per.onchange = () => { U.period = per.value; render(); };
  const wk = $("#week"); if (wk) wk.onclick = e => { const b = e.target.closest("[data-wk]"); if (!b) return; const d = b.dataset.wk; U.weekDay = U.weekDay === d ? "" : d; wk.innerHTML = weekBars(); $(`[data-wk="${d}"]`, wk).focus({preventScroll: true}); };
  $$("[data-exp]").forEach(b => b.onclick = () => expenseSheet(D.expenses.find(e => e.id === b.dataset.exp)));
  $$("[data-act=new-po]").forEach(b => b.onclick = () => stockInSheet());
  $$("[data-po]").forEach(b => b.onclick = () => { const pu = D.purchases.find(p => p.id === b.dataset.po); if (pu?.status === "draft") stockInSheet({draft: pu}); else purchaseSheet(pu); });
  $$("[data-act=sync]").forEach(b => b.onclick = () => $("#syncbtn").click());
  $$("[data-act=signin]").forEach(b => b.onclick = signInSheet);
  $$("[data-act=devices]").forEach(b => b.onclick = devicesSheet);
  $$("[data-act=backup]").forEach(b => b.onclick = () => { const blob = new Blob([PJ.backup()], {type: "application/json"}); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `pickle-jar-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  $$("[data-act=team-reload]").forEach(b => b.onclick = () => { team = null; teamErr = ""; render(); });
  $$("[data-role]").forEach(b => b.onclick = async () => { const [uid, role] = b.dataset.role.split(":"); b.disabled = true; try { await S.api.setRole(uid, role); toast(role === "staff" ? "Approved" : "Access removed"); } catch (e) { toast(e.message, true); } loadTeam(); });
  const ts = $("#tm-share"); if (ts) ts.onclick = () => shareText(`Join ${D.settings.shopName} on our shop app: ${location.origin + location.pathname}\nTap "Create an account", then tell me so I can approve you.`, "Pickle Jar app");
  const mo = $("#m-out"); if (mo) mo.onclick = signOut;
  const ss = $("#st-save"); if (ss) ss.onclick = async () => { await PJ.put("setting", {...D.settings, shopName: $("#st-name").value.trim() || "The Pickle Jar", minMargin: num($("#st-mm").value), receiptFooter: $("#st-ft").value.trim(), categories: $("#st-cat").value.split(",").map(s => s.trim()).filter(Boolean), staffPayments: U.staffPay ?? !!D.settings.staffPayments,
    dailyGoal: num($("#st-goal").value) || 0, gcashQR: U.qr?.gcash ?? D.settings.gcashQR ?? "", mayaQR: U.qr?.maya ?? D.settings.mayaQR ?? ""}, PJ.SETTINGS_ID); U.qr = null; toast("Settings saved"); };
  $$("[data-qr]").forEach(b => b.onchange = async e => { const f = e.target.files[0]; if (!f) return; try { U.qr = {...(U.qr || {}), [b.dataset.qr]: await compressPhoto(f, 720, .92)}; render(); toast("QR added — tap Save settings"); } catch (ex) { toast(ex.message, true); } });
  $$("[data-sp]").forEach(b => b.onclick = () => { U.staffPay = b.dataset.sp === "1"; $$("[data-sp]").forEach(y => y.setAttribute("aria-pressed", y === b)); });
  const fi = $("#im-file"); if (fi) fi.onchange = async e => {
    const f = e.target.files[0]; if (!f) return; let d;
    try { d = JSON.parse(await f.text()); if (!Array.isArray(d.products)) throw 0; } catch { return toast("That file isn't a Pickle Jar backup", true); }
    const units = d.products.reduce((t, p) => t + (+p.stock || 0), 0); const owed = d.sales.reduce((t, s) => t + (+s.balance || 0), 0);
    $("#im-prev").innerHTML = `<div class="card"><b>${esc(f.name)}</b><div class="totals" style="margin-top:10px">
      <span class="muted">Products</span><span class="amt">${d.products.length}</span><span class="muted">Units in stock</span><span class="amt">${units}</span>
      <span class="muted">Restock batches</span><span class="amt">${(d.orders || []).length}</span><span class="muted">Sales</span><span class="amt">${d.sales.length}</span>
      <span class="muted">Utang in the file</span><span class="amt warn">${peso(owed)}</span><span class="muted">Expenses</span><span class="amt">${(d.expenses || []).length}</span></div>
      <button class="btn primary block" id="im-go" style="margin-top:12px">Import all of this</button></div>`;
    $("#im-go").onclick = async () => { $("#im-go").disabled = true; try { const r = await PJ.importOld(d); toast(`Imported ${r.products} products, ${r.sales} sales`); U.sub = null; U.tab = "home"; render(); } catch (ex) { toast(ex.message, true); $("#im-go").disabled = false; } };
  };
}
function bindLists() {
  const D = PJ.derive();
  $$("[data-add]").forEach(b => {
    let timer = null, held = false;
    b.onpointerdown = e => { held = false; clearTimeout(timer); if (e.button) return; timer = setTimeout(() => { held = true; buzz(25); productSheet(b.dataset.add); }, 520); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(timer);
    b.oncontextmenu = e => { e.preventDefault(); if (e.pointerType === "mouse") { clearTimeout(timer); productSheet(b.dataset.add); } };
    b.onclick = e => { if (held) { held = false; return; } const p = D.P.get(b.dataset.add);
      const go = v => { if (!canAddOne(D, p, v)) return;
        addToCart(p.id, v); buzz(); render(); const nb = $(`[data-add="${p.id}"]`); if (nb) { nb.classList.add("bump"); } };
      const vb = e.target.closest("[data-addv]"); if (vb) return go(vb.dataset.addv);
      if ((p.variants || []).length) pickVariant(p, go); else go(""); };
  });
  $$("#main [data-product]").forEach(b => b.onclick = () => productSheet(b.dataset.product));
  $$("#main [data-sale]").forEach(b => b.onclick = () => { const s = D.allSales.find(x => x.id === b.dataset.sale); if (s) receiptSheet(s); });
  $$("#main [data-cust]").forEach(b => b.onclick = () => customerSheet(b.dataset.cust));
}

boot();
})();
