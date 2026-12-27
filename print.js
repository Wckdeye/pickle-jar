/* The Pickle Jar — printing: 50 × 30 mm price tags and thermal receipts.
   Two ways out for each:
   1. Print from the browser (label printer / receipt printer set up as a phone or PC printer).
   2. Save as picture (PNG) sized for the printer, for printers that only print from their own app. */
(() => {
"use strict";
const G = "#72E220", K = "#0B0B0B", WOOD = "#D5AD89";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const money = v => { const n = parseFloat(String(v ?? "").replace(/[^\d.]/g, "")); if (!isFinite(n) || String(v ?? "").trim() === "") return "";
  return n.toLocaleString("en-PH", {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2}); };

/* ---------- print area ---------- */
function area() {
  let a = document.getElementById("print-area");
  if (!a) { a = document.createElement("div"); a.id = "print-area"; document.body.appendChild(a); }
  let pg = document.getElementById("print-page");
  if (!pg) { pg = document.createElement("style"); pg.id = "print-page"; document.head.appendChild(pg); }
  return {a, pg};
}
async function fontsReady() { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch {} }
function doPrint(a, pg) {
  const clean = () => { a.innerHTML = ""; a.className = ""; pg.textContent = ""; window.removeEventListener("afterprint", clean); };
  window.addEventListener("afterprint", clean);
  setTimeout(() => window.print(), 60);
}

/* ---------- price tags 50 × 30 mm ----------
   One drawing is used everywhere (screen preview, print menu, picture, direct), so they always match.
   Layout: a solid band with the wordmark and tagline (the logo lockup, words only), then the item, then a big price.
   "mono" = black on white for thermal sticker printers; "brand" = black tag, neon band and price, for colour printers. */
// rows: [{name, det, cat, price, was, code, qty}], look: "brand" | "mono", media: "lbl" (one per label) | "a4" (36 per page with cut marks)
async function printTags(rows, look, media) {
  const list = []; rows.forEach(r => { const q = Math.max(0, parseInt(r.qty) || 0); for (let k = 0; k < q; k++) list.push(r); });
  if (!list.length) return 0;
  await fontsReady();
  const urls = new Map(); const img = r => { if (!urls.has(r)) urls.set(r, drawTag(r, look, 12).toDataURL("image/png")); return `<img class="ptag" src="${urls.get(r)}" alt="">`; };
  const {a, pg} = area();
  a.className = `tags ${media}`;
  if (media === "a4") {
    pg.textContent = "@page{size:A4;margin:0}";
    const pages = []; for (let i = 0; i < list.length; i += 36) pages.push(list.slice(i, i + 36));
    const m = []; // cut marks outside the 200 × 270 mm block
    for (let c = 0; c <= 4; c++) { const x = 5 + c * 50; m.push(`<i class="mark" style="left:${x - .1}mm;top:8mm;width:.2mm;height:4mm"></i><i class="mark" style="left:${x - .1}mm;top:285mm;width:.2mm;height:4mm"></i>`); }
    for (let r = 0; r <= 9; r++) { const y = 13.5 + r * 30; m.push(`<i class="mark" style="top:${y - .1}mm;left:0;width:4mm;height:.2mm"></i><i class="mark" style="top:${y - .1}mm;left:206mm;width:4mm;height:.2mm"></i>`); }
    a.innerHTML = pages.map(p => `<div class="page">${m.join("")}<div class="grid">${p.map(img).join("")}</div></div>`).join("");
  } else {
    pg.textContent = "@page{size:50mm 30mm;margin:0}";
    a.innerHTML = list.map(img).join("");
  }
  doPrint(a, pg);
  return list.length;
}

/* canvas drawing of one tag, at `dpmm` dots per mm (8 = 203 dpi, the usual label printer) */
function fitText(ctx, text, maxW) { if (ctx.measureText(text).width <= maxW) return text;
  let t = text; while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t + "…"; }
function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean); const lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  // a single word wider than the line: break it by letters
  return lines.flatMap(l => { if (ctx.measureText(l).width <= maxW) return [l]; const out = []; let c = "";
    for (const ch of l) { if (ctx.measureText(c + ch).width > maxW && c) { out.push(c); c = ch; } else c += ch; } if (c) out.push(c); return out; });
}
const cond = (ctx, on) => { try { ctx.fontStretch = on ? "condensed" : "normal"; } catch {} };
function skewBar(c, x, y, w, h, col) { c.save(); c.translate(x, y); c.transform(1, 0, -Math.tan(20 * Math.PI / 180), 1, 0, 0); c.fillStyle = col; c.fillRect(0, 0, w, h); c.restore(); }
function spaced(c, text, x, y, sp, align = "left") { // letter-spaced text (canvas letterSpacing isn't everywhere)
  const w = [...text].reduce((t, ch) => t + c.measureText(ch).width + sp, -sp); let cx = align === "right" ? x - w : x;
  c.textAlign = "left"; for (const ch of text) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + sp; } return w; }
function drawTag(r, look, dpmm = 8) {
  const W = 50, H = 30, mono = look !== "brand";
  const col = mono ? {bg: "#fff", ink: "#000", band: "#000", bandInk: "#fff", price: "#000", soft: "#000", tag: "#fff"}
                   : {bg: K, ink: "#fff", band: G, bandInk: K, price: G, soft: WOOD, tag: K};
  const cv = document.createElement("canvas"); cv.width = Math.round(W * dpmm); cv.height = Math.round(H * dpmm);
  const c = cv.getContext("2d"); c.scale(dpmm, dpmm); c.textBaseline = "alphabetic";
  c.fillStyle = col.bg; c.fillRect(0, 0, W, H);
  const L = 2.4, R = W - 2.4, inner = R - L;
  // 1. band: THE PICKLE JAR  — SEALED FOR BETTER PLAY —
  const BH = 5.4; c.fillStyle = col.band; c.fillRect(0, 0, W, BH);
  c.font = `condensed 900 3.2px Archivo, sans-serif`; c.fillStyle = col.bandInk;
  const wm = "THE PICKLE JAR"; const wmw = spaced(c, wm, L, 3.85, .1);
  const tl = "SEALED FOR BETTER PLAY"; let ts = 1.75, room = inner - wmw - 1.6, tw, bars = true;
  for (;;) { c.font = `italic 800 ${ts}px Saira, sans-serif`; tw = spaced({measureText: t => c.measureText(t), fillText() {}}, tl, 0, 0, .06); if (tw + (bars ? 3.2 : 0) <= room || ts <= 1.35) break; ts -= .05; }
  if (tw + 3.2 > room) bars = false;
  if (tw <= room) { const tx = R - (bars ? 1.6 : 0); spaced(c, tl, tx, 3.6, .06, "right");
    if (bars) { skewBar(c, tx - tw - 1.6, 2.85, 1.1, .32, col.bandInk); skewBar(c, R - 1.1, 2.85, 1.1, .32, col.bandInk); } }
  // 2. category label with a slanted mark
  let y = 8.35; const cat = String(r.cat || "").toUpperCase();
  if (cat) { skewBar(c, L + .5, y - 1.35, 2.6, 1.45, col.price); c.font = `700 1.65px "JetBrains Mono", monospace`; c.fillStyle = col.ink; spaced(c, fitText(c, cat, inner - 5), L + 4, y, .22); }
  // 3. name: up to 2 lines, shrinks to fit the room left above the price
  const det = String(r.det || "").trim(); const top = cat ? 9.3 : 6.9, maxBottom = det ? 17.3 : 19.9;
  let fs = 4.6, lines;
  for (;;) { c.font = `condensed 900 ${fs}px Archivo, sans-serif`; lines = wrap(c, String(r.name || "Product name").toUpperCase(), inner);
    if (lines.length <= 2 && top + lines.length * fs * .98 <= maxBottom) break; if (fs <= 2.7) break; fs -= .1; }
  if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] = fitText(c, lines[1] + "…", inner); }
  c.fillStyle = col.ink; lines.forEach((l, i) => c.fillText(l, L, top + fs * .76 + i * fs * .98));
  y = top + lines.length * fs * .98; if (det) { c.font = `600 2.05px Manrope, sans-serif`; c.fillStyle = col.soft; c.fillText(fitText(c, det, inner), L, y + 2.05); }
  // 4. price (left, big) · was-price and code (right)
  const base = H - 2.3; const code = String(r.code || "").toUpperCase(); const w = money(r.was);
  c.font = `600 1.75px "JetBrains Mono", monospace`; const cw = code ? c.measureText(code).width + .3 * code.length : 0;
  c.font = `700 2.3px Manrope, sans-serif`; const ww = w ? c.measureText("₱" + w).width : 0;
  const rightW = Math.max(cw, ww);
  const p = money(r.price) || "0"; let ps = 10.4; const pw = s => { c.font = `condensed 900 ${s * .48}px Archivo, sans-serif`; const a = c.measureText("₱").width + .4; c.font = `condensed 900 ${s}px Archivo, sans-serif`; return a + c.measureText(p).width; };
  while (pw(ps) > inner - rightW - 1.8 && ps > 5) ps -= .3;
  c.fillStyle = col.price; c.font = `condensed 900 ${ps * .48}px Archivo, sans-serif`; const sw = c.measureText("₱").width;
  c.fillText("₱", L, base - ps * .72 + ps * .48 * .72); c.font = `condensed 900 ${ps}px Archivo, sans-serif`; c.fillText(p, L + sw + .4, base);
  if (code) { c.font = `600 1.75px "JetBrains Mono", monospace`; c.fillStyle = col.soft; spaced(c, code, R, base, .3, "right"); }
  if (w) { c.font = `700 2.3px Manrope, sans-serif`; c.fillStyle = col.soft; c.textAlign = "right"; const wy = code ? base - 3.1 : base; c.fillText("₱" + w, R, wy);
    c.fillRect(R - ww, wy - .85, ww, .22); c.textAlign = "left";
    c.font = `800 1.5px "JetBrains Mono", monospace`; c.fillStyle = col.price; spaced(c, "WAS", R - ww, wy - 2.6, .2); }
  return cv;
}
const toBlob = cv => new Promise(r => cv.toBlob(r, "image/png"));
async function pngAtDpi(cv, dpm = 24000) { // PNG that records its dpi (24 dots/mm = 610 dpi), so printer apps keep it at 50 × 30 mm
  const b = new Uint8Array(await (await toBlob(cv)).arrayBuffer());
  const crc = d => { let c = 0xFFFFFFFF; for (const x of d) c = CRCT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const be = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const body = new Uint8Array([..."pHYs"].map(c => c.charCodeAt(0)).concat(be(dpm), be(dpm), [1]));
  const chunk = new Uint8Array([...be(9), ...body, ...be(crc(body))]);
  const at = 8 + 25; // after the signature and IHDR
  return new Blob([b.slice(0, at), chunk, b.slice(at)], {type: "image/png"});
}
const slug = s => String(s || "tag").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "tag";
async function shareFiles(files, title, save) {
  if (!save) try { if (navigator.canShare && navigator.canShare({files})) { await navigator.share({files, title}); return "shared"; } }
  catch (e) { if (e.name === "AbortError") return "cancelled"; }
  for (const f of files) { const u = URL.createObjectURL(f); const l = document.createElement("a"); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  return "saved";
}
// one picture per product (set the number of copies in the printer's app)
async function tagImages(rows, look) {
  await fontsReady();
  const files = [];
  for (const r of rows) { const b = await pngAtDpi(drawTag(r, look, 24), 24000); files.push(new File([b], `Price tag - ${slug(r.name)}${r.code ? " - " + slug(r.code) : ""}.png`, {type: "image/png"})); }
  return shareFiles(files, "Price tags", true);
}

/* ---------- receipts ---------- */
// lines: [{k:"title"|"center"|"rule"|"lr"|"text"|"total"|"gap", text, l, r, b}]
const PAPER = {58: {w: 58, pad: 4.5, px: 384}, 80: {w: 80, pad: 4, px: 576}};
function receiptHTML(lines) {
  return lines.map(x => x.k === "title" ? `<div class="rt-title">${esc(x.text)}</div>`
    : x.k === "center" ? `<div class="rt-c${x.b ? " b" : ""}${x.i ? " i" : ""}">${esc(x.text)}</div>`
    : x.k === "rule" ? `<div class="rt-rule"></div>`
    : x.k === "gap" ? `<div class="rt-gap"></div>`
    : x.k === "text" ? `<div class="rt-t${x.b ? " b" : ""}">${esc(x.text)}</div>`
    : `<div class="rt-lr${x.k === "total" ? " total" : ""}${x.b ? " b" : ""}"><span>${esc(x.l)}</span><span>${esc(x.r ?? "")}</span></div>`).join("");
}
async function printReceipt(lines, paper) {
  const P = PAPER[paper] || PAPER[58];
  await fontsReady();
  const {a, pg} = area();
  a.className = `receipt-print p${paper}`; a.innerHTML = `<div class="rt" style="width:${P.w}mm;padding:3mm ${P.pad}mm 6mm">${receiptHTML(lines)}</div>`;
  a.style.display = "block"; const hmm = Math.ceil(a.firstElementChild.getBoundingClientRect().height * 25.4 / 96) + 10; a.style.display = "";
  // a roll has no fixed length: make the page exactly as long as the receipt so the printer doesn't feed blank paper
  pg.textContent = `@page{size:${P.w}mm ${Math.max(60, hmm)}mm;margin:0}`;
  doPrint(a, pg);
}
function drawReceipt(lines, paper) {
  const P = PAPER[paper] || PAPER[58]; const W = P.px, pad = 6;
  const meas = document.createElement("canvas").getContext("2d");
  const big = paper == 80 ? 1.25 : 1; const F = {base: Math.round(22 * big), small: Math.round(20 * big), title: Math.round(34 * big), total: Math.round(30 * big)};
  const ops = []; let y = 14;
  const font = (w, s, fam = "Manrope, sans-serif", it = "") => `${it}${w} ${s}px ${fam}`;
  const push = (f, text, x, align, lh) => { ops.push({f, text, x, y: y + lh * .78, align}); };
  for (const l of lines) {
    if (l.k === "gap") { y += 10; continue; }
    if (l.k === "rule") { ops.push({rule: y + 8}); y += 16; continue; }
    if (l.k === "title") { meas.font = font("condensed 900", F.title, "Archivo, sans-serif"); for (const t of wrap(meas, String(l.text).toUpperCase(), W - pad * 2)) { push(meas.font, t, W / 2, "center", F.title * 1.15); y += F.title * 1.15; } continue; }
    if (l.k === "center" || l.k === "text") { const f = l.i ? font(800, F.small, "Saira, sans-serif", "italic ") : font(l.b ? 800 : 600, F.base); meas.font = f;
      for (const t of wrap(meas, l.i ? String(l.text).toUpperCase() : l.text, W - pad * 2)) { push(f, t, l.k === "center" ? W / 2 : pad, l.k === "center" ? "center" : "left", F.base * 1.3); y += F.base * 1.3; } continue; }
    // left / right
    const s = l.k === "total" ? F.total : F.base; const f = l.k === "total" ? font("condensed 900", s, "Archivo, sans-serif") : font(l.b ? 800 : 600, s); meas.font = f;
    const rw = meas.measureText(l.r ?? "").width; const left = wrap(meas, l.l, W - pad * 2 - rw - 12);
    left.forEach((t, i) => { push(f, t, pad, "left", s * 1.3); if (i === 0 && l.r) ops.push({f, text: l.r, x: W - pad, y: y + s * 1.3 * .78, align: "right"}); y += s * 1.3; });
  }
  y += 30;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = Math.ceil(y);
  const c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, W, cv.height); c.fillStyle = "#000";
  for (const o of ops) { if (o.rule != null) { for (let x = pad; x < W - pad; x += 10) c.fillRect(x, o.rule, 6, 2); continue; }
    c.font = o.f; c.textAlign = o.align; c.fillText(o.text, o.x, o.y); }
  return cv;
}
async function receiptImage(lines, paper, name) {
  await fontsReady();
  const b = await toBlob(drawReceipt(lines, paper));
  return shareFiles([new File([b], `${name || "Receipt"}.png`, {type: "image/png"})], name || "Receipt");
}


/* ---------- direct printing (no printer app): Bluetooth or USB straight from the browser ----------
   Works in Chrome on Android and on a PC. Not on iPhone (Safari has no Bluetooth/USB for web pages).
   - "bt"  : Bluetooth classic printers (most POS-58 receipt printers) through Web Serial.
   - "ble" : Bluetooth Low Energy printers (most sticker/label printers) through Web Bluetooth.
   - "usb" : USB printers through WebUSB (phone with an OTG cable; on Windows use the print menu instead).
   The picture is sent as black-and-white dots: ESC/POS for receipt printers, TSPL or ESC/POS for label printers. */
const SPP = "00001101-0000-1000-8000-00805f9b34fb";
const BLE_SERVICES = [0x18f0, 0xff00, 0xffe0, 0xfee7, 0xae30, 0xae00, 0xff80, 0xfff0, 0xe7810a71, "49535343-fe7d-4ae5-8fa9-9fafd205e455", "0000ff00-0000-1000-8000-00805f9b34fb", "e7810a71-73ae-499d-8c15-faa9aef0c3f2", "000018f0-0000-1000-8000-00805f9b34fb"]
  .map(u => typeof u === "number" ? (u > 0xffff ? null : u) : u).filter(Boolean);
const conns = {};
const support = () => ({bt: !!navigator.serial, ble: !!navigator.bluetooth, usb: !!navigator.usb});
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openSerial(port) { try { await port.open({baudRate: 9600}); } catch (e) { if (!/already open/i.test(e.message)) throw e; } return port; }
async function connect(slot, kind, ask = true) {
  const c = conns[slot]; if (c && c.kind === kind && c.alive()) return c;
  if (kind === "bt") {
    if (!navigator.serial) throw new Error("This browser can't reach Bluetooth printers. Use Chrome on Android or a PC.");
    let port = (await navigator.serial.getPorts()).find(p => p._pjSlot === slot);
    if (!port) { if (!ask) return null; port = await navigator.serial.requestPort({allowedBluetoothServiceClassIds: [SPP]}); }
    await openSerial(port); port._pjSlot = slot;
    const t = {kind, name: "Bluetooth printer", rx: [], alive: () => !!port.writable,
      async write(bytes) { const w = port.writable.getWriter(); try { for (let i = 0; i < bytes.length; i += 512) { await w.write(bytes.subarray(i, i + 512)); await sleep(5); } } finally { w.releaseLock(); } },
      async close() { try { t._rd && await t._rd.cancel(); } catch {} try { await port.close(); } catch {} }};
    (async () => { try { while (port.readable) { t._rd = port.readable.getReader(); for (;;) { const {value, done} = await t._rd.read(); if (done) break; if (value) t.rx.push(...value); } t._rd.releaseLock(); } } catch {} })();
    return conns[slot] = t;
  }
  if (kind === "ble") {
    if (!navigator.bluetooth) throw new Error("This browser can't reach Bluetooth printers. Use Chrome on Android or a PC.");
    if (!ask) return null;
    const dev = await navigator.bluetooth.requestDevice({acceptAllDevices: true, optionalServices: BLE_SERVICES});
    const gatt = await dev.gatt.connect();
    // find where to send: prefer the FF00/FF02 printer channel, then any writable characteristic
    const writes = [], notes = [];
    for (const sv of await gatt.getPrimaryServices()) { let cs = []; try { cs = await sv.getCharacteristics(); } catch {}
      for (const x of cs) { if (x.properties.writeWithoutResponse || x.properties.write) writes.push(x); if (x.properties.notify) notes.push(x); } }
    const pick = ["ff02", "49535343-8841", "ffe1", "ff01", "fff2", "ae01"];
    let ch = null; for (const k of pick) { ch = writes.find(x => x.uuid.toLowerCase().includes(k)); if (ch) break; }
    ch = ch || writes[0];
    if (!ch) { gatt.disconnect(); throw new Error("Couldn't find how to send to this printer. Use 'Pictures for its app' instead."); }
    const t = {kind, name: dev.name || "Bluetooth printer", rx: [], credits: null, mtu: 180, alive: () => gatt.connected,
      async write(bytes) { const noResp = ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse; const n = Math.min(this.mtu, 180);
        for (let i = 0; i < bytes.length; i += n) { const part = bytes.slice(i, i + n);
          if (this.credits != null) { const t0 = Date.now(); while (this.credits <= 0) { if (Date.now() - t0 > 10000) throw new Error("The printer stopped answering. Turn it off and on, then try again."); await sleep(15); } this.credits--; }
          if (noResp) { await ch.writeValueWithoutResponse(part); await sleep(this.credits != null ? 2 : 12); } else await ch.writeValue(part); } },
      async close() { try { gatt.disconnect(); } catch {} }};
    for (const x of notes) { try { await x.startNotifications(); x.addEventListener("characteristicvaluechanged", e => { const v = new Uint8Array(e.target.value.buffer);
      if (x.uuid.toLowerCase().includes("ff03")) { if (v[0] === 1) t.credits = (t.credits || 0) + v[1]; else if (v[0] === 2) t.mtu = v[1] | (v[2] << 8); }
      else t.rx.push(...v); }); } catch {} }
    await sleep(500); // credit-based printers say how much they can take right after connecting
    return conns[slot] = t;
  }
  if (kind === "usb") {
    if (!navigator.usb) throw new Error("This browser can't reach USB printers. Use Chrome on Android or a PC.");
    let dev = (await navigator.usb.getDevices()).find(d => d._pjSlot === slot) || (await navigator.usb.getDevices())[0];
    if (!dev) { if (!ask) return null; dev = await navigator.usb.requestDevice({filters: [{classCode: 7}, {}].slice(0, 1)}).catch(() => navigator.usb.requestDevice({filters: []})); }
    await dev.open(); if (!dev.configuration) await dev.selectConfiguration(1);
    let ifc = null, ep = null;
    for (const i of dev.configuration.interfaces) for (const alt of i.alternates) { const e = alt.endpoints.find(e => e.direction === "out"); if (e && (!ep || alt.interfaceClass === 7)) { ifc = i; ep = e; } }
    if (!ep) throw new Error("This USB device has no way to send print data.");
    await dev.claimInterface(ifc.interfaceNumber); dev._pjSlot = slot;
    const t = {kind, name: dev.productName || "USB printer", alive: () => dev.opened,
      async write(bytes) { for (let i = 0; i < bytes.length; i += 4096) await dev.transferOut(ep.endpointNumber, bytes.subarray(i, i + 4096)); },
      async close() { try { await dev.close(); } catch {} }};
    return conns[slot] = t;
  }
  throw new Error("Pick how the printer connects first.");
}
async function disconnect(slot) { const c = conns[slot]; delete conns[slot]; if (c) await c.close(); }
const connected = slot => { const c = conns[slot]; return c && c.alive() ? c.name : ""; };

// canvas → rows of 1-bit dots (1 = black), width padded to whole bytes
function bits(cv) {
  const w = cv.width, h = cv.height, bw = Math.ceil(w / 8);
  const d = cv.getContext("2d").getImageData(0, 0, w, h).data; const out = new Uint8Array(bw * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
    const lum = d[i + 3] < 128 ? 255 : (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    if (lum < 140) out[y * bw + (x >> 3)] |= 0x80 >> (x & 7); }
  return {bw, h, data: out};
}
const cat = parts => { const n = parts.reduce((t, p) => t + p.length, 0); const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; };
const ascii = s => new TextEncoder().encode(s);
function escposImage(cv, feed = 4) {
  const {bw, h, data} = bits(cv); const parts = [new Uint8Array([0x1b, 0x40])];
  for (let y = 0; y < h; y += 128) { const rows = Math.min(128, h - y);
    parts.push(new Uint8Array([0x1d, 0x76, 0x30, 0, bw & 255, bw >> 8, rows & 255, rows >> 8]), data.subarray(y * bw, (y + rows) * bw)); }
  parts.push(new Uint8Array([0x1b, 0x64, feed]));
  return cat(parts);
}
function tsplImage(cv, copies = 1, wmm = 50, hmm = 30) {
  const {bw, h, data} = bits(cv); const inv = data.map(b => ~b & 255); // TSPL: 0 = print
  return cat([ascii(`SIZE ${wmm} mm,${hmm} mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 1,0\r\nREFERENCE 0,0\r\nDENSITY 8\r\nSPEED 4\r\nCLS\r\nBITMAP 0,0,${bw},${h},0,`), inv, ascii(`\r\nPRINT 1,${copies}\r\n`)]);
}

/* YPL: the native language of many FlashLabel Pro sticker printers (Knaon/Y50 family). Frames with CRC-32 (init 0xCA896ADE) and a run-length raster. */
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function yplCrc(b) { let c = 0xCA896ADE; for (const x of b) c = CRCT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
const hex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
function yplFrame(p) { if (typeof p === "string") p = hex(p); const c = yplCrc(p);
  return cat([new Uint8Array([0x1a, 0x01, p.length & 255, p.length >> 8]), p, new Uint8Array([c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24, 0xa1])]); }
function yplJob(cv, job = 8, density = 8) {
  const wmm = Math.round(cv.width / 8); const w = wmm.toString(16).padStart(2, "0") + "00"; const d = density.toString(16).padStart(2, "0");
  const pre = ["0104010000", "0104010000", "01b7010000", "0107010000", "0102010000", ...Array(6).fill("050b010000"), "052001010000", "0511010100" + d, "0519010000", "0536010000", "050b010000",
    "0541040200" + w + "00", "0538040200" + w + "00", "05400402000000"];
  const {bw, h, data} = bits(cv); const W = cv.width; const rl = [];
  for (let y = 0; y < h; y++) { rl.push(0x18); let x = 0; const px = i => (data[y * bw + (i >> 3)] >> (7 - (i & 7))) & 1;
    while (x < W) { const col = px(x); let n = 1; while (x + n < W && px(x + n) === col && n < 128) n++; rl.push((col << 7) | (n - 1)); x += n; } }
  const tr = ["0521010000", "0537010000", "051a010000", ...Array(10).fill("050b010000")];
  return cat([...pre.map(yplFrame), yplFrame("05390401" + "00" + job.toString(16).padStart(2, "0")), new Uint8Array(rl), ...tr.map(yplFrame)]);
}
// does the printer answer in YPL? (asks its model name)
async function yplProbe(t) {
  t.rx.length = 0; await t.write(yplFrame("0104010000"));
  for (let i = 0; i < 20; i++) { await sleep(50); const r = t.rx; for (let k = 0; k + 1 < r.length; k++) if (r[k] === 0x1a && (r[k + 1] === 1 || r[k + 1] === 2)) {
    const txt = String.fromCharCode(...r.slice(k + 12, k + 40).filter(c => c >= 32 && c < 127)).trim(); return txt || "yes"; } }
  return "";
}

// receipt through the free RawBT app (Android): it holds the Bluetooth link to POS-58 style printers
async function receiptRawBT(lines, paper) {
  await fontsReady(); const bytes = escposImage(drawReceipt(lines, paper));
  let bin = ""; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  location.href = "intent:base64," + btoa(bin) + "#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;";
}
// receipt straight to the printer
async function receiptDirect(lines, paper, kind) {
  const t = await connect("receipt", kind); await fontsReady();
  await t.write(escposImage(drawReceipt(lines, paper)));
}
// tags straight to the label printer; lang "auto" | "ypl" | "tspl" | "escpos". Returns {n, lang} (lang = the one used)
async function tagsDirect(rows, look, kind, lang) {
  const t = await connect("label", kind); await fontsReady(); let n = 0;
  if (lang === "auto") lang = t.lang || (t.lang = /^Y\d/i.test(t.name) || (await yplProbe(t).catch(() => "")) ? "ypl" : "tspl");
  for (const r of rows) { const q = Math.max(0, parseInt(r.qty) || 0); if (!q) continue; const cv = drawTag(r, look, 8);
    if (lang === "ypl") { for (let k = 0; k < q; k++) { await t.write(yplJob(cv, (8 + n) & 255)); await sleep(1500); n++; } }
    else if (lang === "escpos") { for (let k = 0; k < q; k++) { await t.write(escposImage(cv, 0)); n++; } }
    else { await t.write(cat([ascii("\r\n"), tsplImage(cv, q)])); n += q; } }
  return {n, lang, name: t.name};
}

/* PDF: one 50 × 30 mm page per tag (copies repeat the page). Opens in FlashLabel Pro or any PDF app. */
function pdfBytes(pages, size) { // pages: [{img: {jpeg: Uint8Array, w, h (px)}}], page size in points, 50 × 30 mm if left out
  const enc = new TextEncoder(); const parts = []; const offs = []; let len = 0;
  const put = x => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const [PW, PH] = size || [50 / 25.4 * 72, 30 / 25.4 * 72];
  const imgs = [...new Set(pages.map(p => p.img))]; const nImg = imgs.length;
  // object numbers: 1 catalog, 2 pages, 3.. images, then page + content pairs
  const imgObj = i => 3 + i, pageObj = k => 3 + nImg + k * 2, contObj = k => 4 + nImg + k * 2;
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); for (const b of [].concat(body)) put(b); put("\nendobj\n"); };
  put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, k) => pageObj(k) + " 0 R").join(" ")}] >>`);
  imgs.forEach((im, i) => obj(imgObj(i), [`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>\nstream\n`, im.jpeg, "\nendstream"]));
  pages.forEach((p, k) => { const i = imgs.indexOf(p.img); const c = `q ${PW.toFixed(3)} 0 0 ${PH.toFixed(3)} 0 0 cm /Im${i} Do Q`;
    obj(pageObj(k), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW.toFixed(3)} ${PH.toFixed(3)}] /Resources << /XObject << /Im${i} ${imgObj(i)} 0 R >> >> /Contents ${contObj(k)} 0 R >>`);
    obj(contObj(k), [`<< /Length ${c.length} >>\nstream\n`, c, "\nendstream"]); });
  const n = 3 + nImg + pages.length * 2; const x = len;
  put(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) put(String(offs[i]).padStart(10, "0") + " 00000 n \n");
  put(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  const out = new Uint8Array(len); let k = 0; for (const b of parts) { out.set(b, k); k += b.length; } return out;
}
async function tagsPDF(rows, look) {
  await fontsReady(); const pages = [];
  for (const r of rows) { const q = Math.max(0, parseInt(r.qty) || 0); if (!q) continue;
    const cv = drawTag(r, look, 24); const b64 = cv.toDataURL("image/jpeg", 0.97).split(",")[1]; const bin = atob(b64);
    const img = {jpeg: Uint8Array.from(bin, c => c.charCodeAt(0)), w: cv.width, h: cv.height};
    for (let k = 0; k < q; k++) pages.push({img}); }
  if (!pages.length) return "none";
  const d = new Date(); const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const f = new File([pdfBytes(pages)], `Pickle Jar price tags ${stamp} (${pages.length}).pdf`, {type: "application/pdf"});
  return shareFiles([f], "Price tags", true);
}

/* financial statements: one A4 page each, drawn as pictures so the peso sign and fonts look the same on every printer.
   pages: [{title, sub, rows: [{l, v, s, k}], notes: []}]; k: "head" | "sum" | "total" | "" */
function drawStatement(p, shop, made, n, of) {
  const S = 10, W = 210 * S, H = 297 * S, cv = document.createElement("canvas"); cv.width = W; cv.height = H; // 254 dpi
  const c = cv.getContext("2d"), L = 22 * S, R = W - 22 * S, font = (w, mm, fam = "Manrope") => { c.font = `${w} ${mm * S}px ${fam}, sans-serif`; };
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = "#000"; c.textBaseline = "alphabetic";
  let y = 28 * S; const line = (yy, h) => c.fillRect(L, yy, R - L, h);
  font(800, 5); c.fillText(fitText(c, shop, R - L), L, y); y += 11 * S;
  font(800, 9, "Archivo"); c.fillText(p.title, L, y); y += 8 * S;
  font(500, 4.2); c.fillStyle = "#444"; c.fillText(p.sub, L, y); c.fillStyle = "#000"; y += 6 * S; line(y, 5); y += 10 * S;
  const total = p.rows.reduce((t, r) => t + (r.k === "head" ? 12 : r.k ? 11 : 7.6) + (r.s ? 4.6 : 0), 0) + p.notes.length * 11;
  const z = Math.min(1, (270 * S - y) / (total * S)); // many lines: everything gets a little smaller so a statement always stays on one page
  for (const r of p.rows) {
    const b = r.k === "sum" || r.k === "total";
    if (r.k === "head") { y += 4 * S * z; font(800, 4.8 * z); c.fillText(r.l, L, y); y += 8 * S * z; continue; }
    if (b) line(y - 5 * S * z, r.k === "total" ? 4 : 2);
    if (b) y += 1.5 * S * z;
    font(b ? 800 : 500, 4.3 * z); const v = r.v; c.textAlign = "right"; c.fillText(v, R, y); const vw = c.measureText(v).width; c.textAlign = "left";
    const x = b ? L : L + 4 * S; c.fillText(fitText(c, r.l, R - x - vw - 6 * S), x, y);
    if (r.s) { y += 4.6 * S * z; font(500, 3.4 * z); c.fillStyle = "#555"; c.fillText(fitText(c, r.s, R - x - vw), x, y); c.fillStyle = "#000"; }
    if (r.k === "total") { c.fillRect(L, y + 2 * S * z, R - L, 2); c.fillRect(L, y + 2.8 * S * z, R - L, 2); }
    y += (b ? 9.5 : 7.6) * S * z;
  }
  y += 3 * S; font(500, 3.5 * z); c.fillStyle = "#444";
  for (const t of p.notes) { for (const w of wrap(c, t, R - L)) { c.fillText(w, L, y); y += 5 * S * z; } y += 1.5 * S; }
  font(500, 3.2); c.fillText(made, L, 283 * S); c.textAlign = "right"; c.fillText(`Page ${n} of ${of}`, R, 283 * S);
  return cv;
}
async function statementsPDF(pages, shop, made, title, save) {
  await fontsReady(); try { await Promise.all(["800 90px Archivo", "800 50px Manrope", "500 43px Manrope"].map(f => document.fonts.load(f, "A₱"))); } catch {}
  const out = [];
  for (const [i, p] of pages.entries()) { const cv = drawStatement(p, shop, made, i + 1, pages.length);
    const jpeg = await new Promise(r => cv.toBlob(r, "image/jpeg", .9)); out.push({img: {jpeg: new Uint8Array(await jpeg.arrayBuffer()), w: cv.width, h: cv.height}}); cv.width = 0; }
  return shareFiles([new File([pdfBytes(out, [595.28, 841.89])], title + ".pdf", {type: "application/pdf"})], title, save);
}

window.PJPrint = {statementsPDF, receiptRawBT, tagsPDF, pdfBytes, yplJob, yplFrame, yplCrc, support, connect, disconnect, connected, receiptDirect, tagsDirect, printTags, drawTag, tagImages, receiptHTML, printReceipt, drawReceipt, receiptImage};
})();
