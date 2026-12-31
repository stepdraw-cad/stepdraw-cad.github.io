"use strict";
/* Kern der Lizenz-App: Schlüssel, Lizenzcodes, verschlüsselter Speicher, Abgleich. Ohne Oberfläche, ohne Netz.
   Codeformat wie stepzeichner/lizenz.py: SD1-<Inhalt>.<Unterschrift>, Ed25519. */
const Kern = (() => {
  const PREFIX = "SD1-", ITER = 600000, APP = "stepdraw-lizenzen";
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = u => { let s = ""; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const b64u = u => b64(u).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const ED = {name: "Ed25519"};
  const clean = s => String(s || "").replace(/\s+/g, "");

  async function usable() {
    try { await crypto.subtle.generateKey(ED, false, ["sign", "verify"]); return true; } catch { return false; }
  }
  async function newPair() {
    const k = await crypto.subtle.generateKey(ED, true, ["sign", "verify"]);
    return b64(await crypto.subtle.exportKey("pkcs8", k.privateKey));
  }
  async function publicOf(priv) {
    const k = await crypto.subtle.importKey("pkcs8", unb64(priv), ED, true, ["sign"]);
    return (await crypto.subtle.exportKey("jwk", k)).x;
  }
  const toPem = priv => "-----BEGIN PRIVATE KEY-----\n" + priv.match(/.{1,64}/g).join("\n") + "\n-----END PRIVATE KEY-----\n";
  function fromPem(text) {
    const m = /-----BEGIN PRIVATE KEY-----([\s\S]+?)-----END PRIVATE KEY-----/.exec(text);
    if (!m) throw Error("Das ist keine Schlüsseldatei.");
    return clean(m[1]);
  }

  async function makeCode(priv, d) {
    const mods = [...new Set(d.modules || [])].sort();
    if (!d.name.trim()) throw Error("Bitte Name oder Firma eintragen.");
    if (d.kind === "schule" && mods.length) throw Error("Schullizenz: ohne Zusatzmodule.");
    if (d.kind !== "kauf" && !/^\d{4}-\d\d-\d\d$/.test(d.expires || "")) throw Error("Bitte ein Ablaufdatum wählen.");
    if (d.kind !== "kauf" && d.expires <= today()) throw Error("Das Ablaufdatum liegt nicht in der Zukunft.");
    const p = {n: d.name.trim(), e: (d.email || "").trim(), t: d.kind, x: d.kind === "kauf" ? "" : d.expires, i: (d.number || "").trim()};
    if (mods.length) p.m = mods;
    const data = te.encode(JSON.stringify(p));
    const k = await crypto.subtle.importKey("pkcs8", unb64(priv), ED, false, ["sign"]);
    const code = PREFIX + b64u(data) + "." + b64u(await crypto.subtle.sign(ED, k, data));
    await readCode(code, await publicOf(priv));             // Gegenprobe
    return code;
  }
  async function readCode(code, pub) {
    let ok = false, p;
    try {
      const [a, b] = clean(code).replace(PREFIX, "").split(".");
      const data = unb64(a), k = await crypto.subtle.importKey("raw", unb64(pub), ED, false, ["verify"]);
      ok = clean(code).startsWith(PREFIX) && await crypto.subtle.verify(ED, k, unb64(b), data);
      p = JSON.parse(td.decode(data));
    } catch { ok = false; }
    if (!ok) throw Error("Das ist kein Lizenzcode, der mit diesem Schlüssel erzeugt wurde.");
    return p;
  }

  // ---------------------------------------------------------------- Datum
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = () => iso(new Date());
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const days = x => Math.round((Date.parse(x + "T00:00Z") - Date.parse(today() + "T00:00Z")) / 864e5);
  function schoolEnd() {
    const y = new Date().getFullYear();
    return days(`${y}-09-30`) >= 90 ? `${y}-09-30` : `${y + 1}-09-30`;
  }
  function status(r) {
    if (!r.expires) return ["unbefristet", "ok"];
    const n = days(r.expires);
    if (Number.isNaN(n)) return ["Datum unklar", "bald"];
    if (n < 0) return ["abgelaufen", "aus"];
    return [n === 0 ? "läuft heute ab" : `noch ${n} Tag${n === 1 ? "" : "e"}`, n <= 30 ? "bald" : "ok"];
  }

  // ---------------------------------------------------------------- Tresor (AES-GCM, Schlüssel aus dem Passwort)
  async function derive(password, salt, iter, out = false) {
    const k = await crypto.subtle.importKey("raw", te.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: iter}, k,
      {name: "AES-GCM", length: 256}, out, ["encrypt", "decrypt"]);
  }
  // ---------------------------------------------------------------- Face ID / Touch ID
  /* Passkey mit PRF: Der Sicherheitschip gibt erst nach Gesicht/Finger ein Geheimnis heraus. Damit ist der
     Tresorschlüssel verpackt; gespeichert wird nur das Paket, nie Passwort oder Schlüssel im Klartext. */
  async function bioPossible() {
    try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
  }
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const NOBIO = "Dieses Gerät oder dieser Browser unterstützt das noch nicht (nötig: etwa iOS 18 oder macOS 15 mit Safari). Die App öffnet weiter mit dem Passwort.";
  async function bioSecret(id, salt) {
    const c = await navigator.credentials.get({publicKey: {challenge: rnd(32), timeout: 60000, userVerification: "required",
      allowCredentials: [{type: "public-key", id: unb64(id), transports: ["internal"]}], extensions: {prf: {eval: {first: unb64(salt)}}}}});
    const x = c.getClientExtensionResults().prf;
    if (!x || !x.results || !x.results.first) throw Error(NOBIO);
    return x.results.first;
  }
  async function bioKey(secret, use) {
    const k = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: te.encode("stepdraw-lizenzen tresor")}, k,
      {name: "AES-GCM", length: 256}, false, use);
  }
  async function bioSetup(password, box) {
    const raw = await crypto.subtle.exportKey("raw", await derive(password, box.salt, box.iter, true));
    await unlock(await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]), box);      // Passwort richtig?
    const salt = b64(rnd(32));
    const c = await navigator.credentials.create({publicKey: {challenge: rnd(32), timeout: 60000, rp: {name: "StepDraw Lizenzen"},
      user: {id: rnd(16), name: "StepDraw Lizenzen", displayName: "StepDraw Lizenzen"},
      pubKeyCredParams: [{type: "public-key", alg: -7}, {type: "public-key", alg: -257}],
      authenticatorSelection: {authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required"},
      extensions: {prf: {eval: {first: unb64(salt)}}}}});
    const x = c.getClientExtensionResults().prf, id = b64(c.rawId);
    if (!x || (!x.enabled && !x.results)) throw Error(NOBIO);
    const secret = x.results && x.results.first ? x.results.first : await bioSecret(id, salt);
    const iv = rnd(12), ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, await bioKey(secret, ["encrypt"]), raw);
    return JSON.stringify({v: 1, id, salt, box: box.salt, iv: b64(iv), ct: b64(ct)});
  }
  async function bioOpen(b) {
    const secret = await bioSecret(b.id, b.salt);
    let raw;
    try { raw = await crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(b.iv)}, await bioKey(secret, ["decrypt"]), unb64(b.ct)); }
    catch { throw Error("Das hat nicht gepasst. Bitte mit dem Passwort öffnen."); }
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));
  async function lock(key, salt, iter, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, key, te.encode(JSON.stringify(data)));
    return JSON.stringify({app: APP, v: 1, salt, iter, iv: b64(iv), ct: b64(ct)});
  }
  function parseBox(text) {
    let b = null;
    try { b = JSON.parse(text); } catch { /* unten */ }
    if (!b || b.app !== APP || typeof b.ct !== "string" || !(b.iter >= 100000 && b.iter <= 5e6)) throw Error("Das ist keine Sicherung dieser App.");
    if (b.v !== 1) throw Error("Diese Sicherung stammt aus einer neueren App-Fassung. Bitte die App aktualisieren.");
    return b;
  }
  async function unlock(key, box) {
    try {
      return JSON.parse(td.decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(box.iv)}, key, unb64(box.ct))));
    } catch { throw Error("Das Passwort stimmt nicht."); }
  }

  // ---------------------------------------------------------------- Liste
  const entry = (code, p, note = "") => ({date: today(), name: p.n || "", email: p.e || "", number: p.i || "", kind: p.t || "",
    expires: p.x || "", modules: p.m || [], note, code: clean(code), u: Date.now()});
  /* Zwei Stände zusammenführen: je Code gewinnt die jüngere Änderung, auch beim Löschen. */
  function merge(a, b) {
    const gone = {...a.gone};
    for (const [c, t] of Object.entries(b.gone || {})) gone[c] = Math.max(t, gone[c] || 0);
    const m = new Map();
    for (const r of [...a.rows, ...b.rows]) {
      const o = m.get(r.code);
      if (!o || (r.u || 0) > (o.u || 0)) m.set(r.code, r);
    }
    const rows = [...m.values()].filter(r => !(gone[r.code] >= (r.u || 0)));
    for (const r of rows) delete gone[r.code];
    rows.sort((x, y) => (x.date || "").localeCompare(y.date || "") || (x.u || 0) - (y.u || 0));
    return {priv: a.priv, rows, gone};
  }
  /* lizenzliste.json des Windows-Werkzeugs: nur Einträge mit gültiger Unterschrift */
  async function fromWindows(text, pub) {
    let list = null;
    try { list = JSON.parse(text).lizenzen; } catch { /* unten */ }
    if (!Array.isArray(list)) throw Error("Diese Datei kenne ich nicht.");
    const rows = [];
    let bad = 0;
    for (const r of list) {
      try {
        const e = entry(r.code, await readCode(r.code, pub), String(r.note || ""));
        rows.push({...e, date: /^\d{4}-\d\d-\d\d$/.test(r.date) ? r.date : e.date, u: 1});
      } catch { bad++; }
    }
    return {rows, bad};
  }
  function csv(rows, texts, heads) {
    const q = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return "\ufeff" + [heads, ...rows.map(texts)].map(r => r.map(q).join(";")).join("\r\n") + "\r\n";
  }
  return {ITER, usable, newPair, publicOf, toPem, fromPem, makeCode, readCode, today, plus, schoolEnd, status, derive, newSalt,
    lock, unlock, bioPossible, bioSetup, bioOpen, parseBox, entry, merge, fromWindows, csv, clean};
})();
