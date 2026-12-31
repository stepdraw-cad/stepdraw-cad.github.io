"use strict";
(() => {
  const K = Kern, STORE = "sdl_tresor", BACK = "sdl_gesichert", BIO = "sdl_bio", $app = document.getElementById("app");
  const KIND = {test: "Test", schule: "Schule", kauf: "Kauf", abo: "Abo"};
  const MOD = {pruefplan: "Prüfplan", kalkulation: "Kalkulation", werkstatt: "Werkstatt"};
  const HEADS = ["Ausgestellt", "Name / Firma", "E-Mail", "Nummer", "Art", "Gültig bis", "Module", "Status", "Notiz", "Lizenzcode"];
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const INSTALLED = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const FACE = IOS ? "Face ID / Touch ID" : "Touch ID";
  let S = null;                       // offen: {priv, rows, gone, pub, key, salt, iter}
  let tab = "neu", draft = null, query = "", filter = "", lastUse = Date.now(), hiddenAt = 0;

  // ---------------------------------------------------------------- Bausteine
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== "list" && k !== "form") e[k] = v;
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    e.append(...kids.flat().filter(x => x != null && x !== false));
    return e;
  }
  const show = (...x) => { $app.replaceChildren(...x.flat().filter(Boolean)); scrollTo(0, 0); };
  let toastT;
  function toast(t) {
    const e = document.getElementById("toast");
    e.textContent = t; e.className = "an"; clearTimeout(toastT); toastT = setTimeout(() => { e.className = ""; }, 3200);
  }
  const btn = (t, fn, cls = "") => h("button", {type: "button", className: "b " + cls, onclick: guard(fn)}, t);
  function guard(fn) {                // Doppeltippen verhindern, Fehler immer zeigen
    return async ev => {
      const b = ev && ev.currentTarget;
      if (b && b.disabled) return;
      if (b && "disabled" in b) b.disabled = true;
      try { await fn(ev); } catch (e) { if (e.name !== "AbortError") await tell("Das hat nicht geklappt", e.message || String(e)); }
      finally { if (b && "disabled" in b) b.disabled = false; }
    };
  }
  function dialog(title, body, buttons) {
    return new Promise(res => {
      const d = h("dialog", {"aria-label": title});
      const end = v => { d.close(); d.remove(); res(v); };
      d.addEventListener("cancel", e => { e.preventDefault(); end(null); });
      const f = h("form", {onsubmit: e => { e.preventDefault(); end(buttons[0][1]()); }}, h("h2", {}, title), body,
        h("div", {className: "dlgb"}, buttons.map(([t, fn, cls], i) => h("button", {type: i ? "button" : "submit",
          className: "b " + (cls || (i ? "" : "haupt")), onclick: i ? () => end(fn()) : null}, t))));
      d.append(f); document.body.append(d); d.showModal();
    });
  }
  const tell = (t, text) => dialog(t, h("p", {}, text), [["OK", () => true]]);
  const ask = (t, text, yes, cls) => dialog(t, h("p", {}, text), [[yes, () => true, cls], ["Abbrechen", () => null]]);
  const date = x => x ? x.split("-").reverse().join(".") : "–";
  const mods = r => (r.modules || []).map(m => MOD[m] || m).join(", ") || "–";
  const kind = r => ({kauf: "Kauf", abo: "Abo", schule: "Schullizenz"})[r.kind] || r.kind;
  const field = (label, input, hint) => h("label", {className: "feld"}, h("span", {}, label), input, hint && h("small", {}, hint));
  const head = (t, sub) => h("header", {}, h("h1", {}, t), sub && h("p", {}, sub));

  async function copy(t, what) {
    try { await navigator.clipboard.writeText(t); toast(what + " kopiert"); }
    catch { await dialog("Bitte selbst kopieren", h("textarea", {value: t, readOnly: true, rows: 6}), [["Fertig", () => true]]); }
  }
  async function giveFile(name, type, text) {
    const f = new File([text], name, {type});
    if (IOS && navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f]}); return; }
    const a = h("a", {href: URL.createObjectURL(f), download: name});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const pick = () => new Promise(res => {
    const i = h("input", {type: "file", className: "weg", "aria-label": "Datei"});
    i.addEventListener("change", async () => { const f = i.files[0]; i.remove(); res(f ? f.size > 2e7 ? "" : await f.text() : null); });
    i.addEventListener("cancel", () => { i.remove(); res(null); });
    document.body.append(i); i.click();
  });

  // ---------------------------------------------------------------- Speicher
  const stored = () => localStorage.getItem(STORE);
  async function save() {
    const now = stored();
    if (now) {                        // zweites Fenster kann inzwischen gespeichert haben
      const box = K.parseBox(now);
      let other;
      try { if (box.salt !== S.salt) throw 0; other = await K.unlock(S.key, box); }
      catch { throw Error("In einem anderen Fenster wurde das Passwort geändert. Bitte sperren und neu öffnen."); }
      Object.assign(S, K.merge(S, other));
    }
    const box = await K.lock(S.key, S.salt, S.iter, {priv: S.priv, rows: S.rows, gone: S.gone});
    try { localStorage.setItem(STORE, box); }
    catch { throw Error("Der Speicher ist voll oder gesperrt (privates Fenster?). Es wurde nichts gespeichert."); }
    if (stored() !== box) throw Error("Es konnte nicht gespeichert werden.");
  }
  async function open(data, key, salt, iter) {
    S = {priv: data.priv, rows: data.rows || [], gone: data.gone || {}, pub: await K.publicOf(data.priv), key, salt, iter};
    draft = null; lastUse = Date.now();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  const stamp = x => JSON.stringify(x.rows.map(r => [r.code, r.u]).sort()) + JSON.stringify(Object.keys(x.gone).sort());
  async function digest(x = S) {
    const u = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(stamp(x))));
    return [...u.slice(0, 8)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  const lockNow = () => { S = null; draft = null; document.querySelectorAll("dialog").forEach(d => d.remove()); start(); };

  // ---------------------------------------------------------------- Passwort
  function pwInput(neu, ph) {
    return h("input", {type: "password", autocomplete: neu ? "new-password" : "current-password", placeholder: ph, required: true, maxLength: 200});
  }
  const user = () => h("input", {type: "text", autocomplete: "username", value: "StepDraw Lizenzen", className: "weg", tabIndex: -1, "aria-hidden": "true", readOnly: true});
  function newPassword(title, sub, text, done, back) {
    const a = pwInput(true, "Neues Passwort"), b = pwInput(true, "Passwort wiederholen"), err = h("p", {className: "fehler", role: "alert"});
    const go = h("button", {type: "submit", className: "b haupt"}, "Weiter");
    show(head(title, sub), h("form", {className: "karte", onsubmit: async e => {
      e.preventDefault();
      err.textContent = a.value.length < 10 ? "Bitte mindestens 10 Zeichen." : a.value !== b.value ? "Die beiden Passwörter sind verschieden." : "";
      if (err.textContent || go.disabled) return;
      go.disabled = true; go.textContent = "Einen Moment …";
      try { await done(a.value); } catch (x) { err.textContent = x.message; go.disabled = false; go.textContent = "Weiter"; }
    }}, user(), field("Passwort", a, "Mindestens 10 Zeichen. Am einfachsten das vorgeschlagene Passwort nehmen und sichern – dann öffnet Face ID oder Touch ID die App."),
    field("Wiederholen", b), err, go), h("p", {className: "hinweis"}, text), back && btn("Zurück", back, "text"));
  }
  async function create(priv, pw) {
    const salt = K.newSalt(), key = await K.derive(pw, salt, K.ITER);
    if (stored()) throw Error("Es gibt hier schon einen Schlüssel. Bitte die App neu laden.");
    await open({priv}, key, salt, K.ITER); await save();
  }
  function askPassword(title, text, yes = "Öffnen") {
    const i = pwInput(false, "Passwort");
    return dialog(title, h("div", {}, h("p", {}, text), user(), i), [[yes, () => i.value], ["Abbrechen", () => null]]);
  }

  // ---------------------------------------------------------------- Start
  async function start() {
    if (window.top !== window.self) return show(head("Bitte direkt öffnen", "Diese App läuft nicht innerhalb einer anderen Seite."));
    if (!window.isSecureContext || !(await K.usable()))
      return show(head("Gerät zu alt", "Bitte iOS bzw. macOS aktualisieren (mindestens iOS 17 oder Safari 17)."));
    let box = stored();
    if (box) {
      try { box = K.parseBox(box); } catch (e) {
        return show(head("Speicher nicht lesbar", e.message), h("div", {className: "karte"}, h("p", {}, "Die Daten auf diesem Gerät sind beschädigt. Mit Ihrer Sicherung lassen sie sich ersetzen."),
          btn("Durch Sicherung ersetzen …", () => restore(true), "haupt")));
      }
      return unlockView(box);
    }
    if (IOS && !INSTALLED) return show(head("Lizenzen", "Zuerst als App ablegen – dann bleiben die Daten sicher auf dem Gerät."),
      h("ol", {className: "karte schritte"}, h("li", {}, "In Safari auf ", h("b", {}, "Teilen"), " tippen (Kästchen mit Pfeil nach oben)."),
        h("li", {}, h("b", {}, "„Zum Home-Bildschirm“"), " wählen und bestätigen."), h("li", {}, "Die App ", h("b", {}, "Lizenzen"), " vom Home-Bildschirm öffnen.")));
    show(head("Lizenzen", "Lizenzcodes für StepDraw CAD ausstellen und verwalten."),
      !INSTALLED && h("p", {className: "hinweis"}, "Am Mac in Safari: Ablage → „Zum Dock hinzufügen …“, dann die App aus dem Dock öffnen und erst dort einrichten."),
      h("div", {className: "karte"}, h("h2", {}, "Erstes Gerät"), h("p", {}, "Erzeugt Ihr Schlüsselpaar. Bitte nur ein einziges Mal, auf einem Gerät."),
        btn("Schlüssel neu erzeugen", () => newPassword("Passwort festlegen", "Es schützt Ihren Schlüssel und die Liste.",
          "Das Passwort lässt sich nicht zurücksetzen. Ohne Passwort sind Schlüssel und Liste verloren.",
          async pw => { await create(await K.newPair(), pw); tab = "sicher"; main(); toast("Schlüssel erzeugt – bitte jetzt sichern"); }, start), "haupt")),
      h("div", {className: "karte"}, h("h2", {}, "Weiteres Gerät"), h("p", {}, "Übernimmt Schlüssel und Liste aus der Sicherung vom ersten Gerät."),
        btn("Sicherung öffnen …", () => restore(false))),
      h("div", {className: "karte"}, h("h2", {}, "Vom Windows-Werkzeug"), h("p", {}, "Übernimmt die Datei privat_schluessel.pem."),
        btn("Schlüsseldatei öffnen …", async () => {
          const t = await pick(); if (t == null) return;
          const priv = K.fromPem(t);
          try { await K.publicOf(priv); } catch { throw Error("Diese Schlüsseldatei passt nicht zum Lizenz-Werkzeug."); }
          newPassword("Passwort festlegen", "Es schützt Ihren Schlüssel und die Liste.", "Das Passwort lässt sich nicht zurücksetzen.",
            async pw => { await create(priv, pw); tab = "sicher"; main(); toast("Schlüssel übernommen"); }, start);
        })));
  }
  async function restore(replace) {
    const t = await pick(); if (t == null) return;
    const box = K.parseBox(t), pw = await askPassword("Sicherung öffnen", "Passwort, mit dem die Sicherung erstellt wurde:");
    if (!pw) return;
    const key = await K.derive(pw, box.salt, box.iter), data = await K.unlock(key, box);
    await K.publicOf(data.priv);
    if (replace) { localStorage.removeItem(STORE); localStorage.removeItem(BIO); }
    if (stored()) throw Error("Es gibt hier schon einen Schlüssel. Bitte die App neu laden.");
    await open(data, key, box.salt, box.iter); await save();
    localStorage.setItem(BACK, await digest()); tab = "liste"; main(); toast("Übernommen: " + S.rows.length + " Lizenzen");
  }
  const bio = salt => { try { const b = JSON.parse(localStorage.getItem(BIO)); return b && b.box === salt ? b : null; } catch { return null; } };
  /* Abbruch durch den Nutzer ist kein Fehler; die Meldungen des Browsers dazu sind unverständlich */
  async function bioTry(fn) {
    try { return await fn(); } catch (e) {
      if (e.name === "NotAllowedError" || e.name === "AbortError") { toast("Abgebrochen"); return null; }
      if (e instanceof DOMException) throw Error(FACE + " ist gerade nicht verfügbar. Bitte das Passwort verwenden.");
      throw e;
    }
  }
  async function bioOn() {
    const pw = await askPassword(FACE + " einschalten", "Bitte einmal das Passwort eingeben:", "Weiter");
    if (!pw || !S) return;
    const b = await bioTry(() => K.bioSetup(pw, K.parseBox(stored())));
    if (!b || !S) return;
    localStorage.setItem(BIO, b); main(); toast(FACE + " ist eingeschaltet");
  }
  function unlockView(box) {
    const b = bio(box.salt);
    const i = pwInput(false, "Passwort"), err = h("p", {className: "fehler", role: "alert"}), go = h("button", {type: "submit", className: "b haupt"}, "Öffnen");
    show(head("Lizenzen", "Gesperrt"), b && h("div", {className: "karte"}, btn("Mit " + FACE + " öffnen", async () => {
      const key = await bioTry(() => K.bioOpen(b)); if (!key || S) return;
      const now = K.parseBox(stored()); await open(await K.unlock(key, now), key, now.salt, now.iter); main();
    }, "haupt gross")), h("form", {className: "karte", onsubmit: async e => {
      e.preventDefault(); if (go.disabled || !i.value) return;
      go.disabled = true; go.textContent = "Einen Moment …"; err.textContent = "";
      try {
        const key = await K.derive(i.value, box.salt, box.iter);
        await open(await K.unlock(key, box), key, box.salt, box.iter); main();
      } catch (x) { err.textContent = x.message; i.select(); go.disabled = false; go.textContent = "Öffnen"; }
    }}, user(), field(b ? "Oder mit Passwort" : "Passwort", i), err, go));
    if (b) go.classList.remove("haupt"); else if (!IOS) i.focus();
  }

  // ---------------------------------------------------------------- Hauptansicht
  const VIEWS = {neu: ["Neu", () => viewNew()], liste: ["Liste", () => viewList()], sicher: ["Sicherung", () => viewSafe()]};
  function main() {
    if (!S) return start();
    show(...VIEWS[tab][1](), bar());
  }
  function bar() {
    const T = VIEWS;
    const nav = h("nav", {"aria-label": "Bereiche"}, Object.entries(T).map(([k, [t]]) => h("button", {type: "button", className: k === tab ? "an" : "",
      "aria-current": k === tab ? "page" : null, onclick: () => { tab = k; main(); }}, t)));
    digest().then(d => { if (S && d !== localStorage.getItem(BACK)) nav.lastChild.classList.add("punkt"); });
    return nav;
  }
  const preset = k => ({kind: k, expires: k === "test" ? K.plus(28) : k === "schule" ? K.schoolEnd() : k === "abo" ? K.plus(31) : "",
    modules: k === "test" ? Object.keys(MOD) : []});
  function viewNew() {
    draft = draft || {name: "", email: "", number: "", lang: "de", ...preset("test")};
    const d = draft, text = (k, o) => h("input", {type: "text", value: d[k], oninput: e => { d[k] = e.target.value; }, maxLength: 200, ...o});
    const err = h("p", {className: "fehler", role: "alert"});
    return [head("Neue Lizenz"), h("form", {onsubmit: guard(async e => {
      e.preventDefault(); err.textContent = "";
      const btnGo = e.target.querySelector("[type=submit]"); if (btnGo.disabled) return; btnGo.disabled = true;
      try {
        const mail = d.email.trim();
        if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw Error("Bitte die E-Mail-Adresse prüfen.");
        const code = await K.makeCode(S.priv, {...d, kind: d.kind === "test" ? "abo" : d.kind});
        const had = S.rows.find(r => r.code === code);
        const r = had || K.entry(code, await K.readCode(code, S.pub), d.kind === "test" ? "Testlizenz" : "");
        if (!had) {
          delete S.gone[code]; S.rows.push(r);
          try { await save(); } catch (x) { S.rows = S.rows.filter(y => y !== r); throw x; }
        }
        const lang = d.lang; draft = null; detail(r, lang, true);
      } catch (x) { err.textContent = x.message; } finally { btnGo.disabled = false; }
    })},
    h("div", {className: "wahl", role: "group", "aria-label": "Art"}, Object.entries(KIND).map(([k, t]) => h("button", {type: "button", className: k === d.kind ? "an" : "",
      "aria-pressed": String(k === d.kind), onclick: () => { Object.assign(d, preset(k)); main(); }}, t))),
    h("p", {className: "hinweis"}, {test: "4 Wochen gratis testen, mit allen Modulen. Läuft von selbst ab.", schule: "Kostenlos bis Ende des Schuljahres, ohne Zusatzmodule.",
      kauf: "Unbefristet. Lässt sich nicht zurückrufen.", abo: "Gilt bis zum gewählten Datum."}[d.kind]),
    h("div", {className: "karte"},
      field("Name / Firma", text("name", {placeholder: "Musterfirma GmbH", autocomplete: "off"})),
      field("E-Mail (freiwillig)", text("email", {type: "email", placeholder: "name@example.com", autocomplete: "off", autocapitalize: "none"})),
      field("Nummer (freiwillig)", text("number", {placeholder: "Rechnung oder Bestellung", autocomplete: "off"})),
      d.kind !== "kauf" && field("Gültig bis", h("input", {type: "date", value: d.expires, min: K.plus(1), oninput: e => { d.expires = e.target.value; }}))),
    d.kind !== "schule" && h("div", {className: "karte"}, h("h2", {}, "Zusatzmodule"), Object.entries(MOD).map(([k, t]) => h("label", {className: "schalter"}, h("span", {}, t),
      h("input", {type: "checkbox", role: "switch", checked: d.modules.includes(k), onchange: e => { d.modules = e.target.checked ? [...d.modules, k] : d.modules.filter(x => x !== k); }})))),
    err, h("button", {type: "submit", className: "b haupt gross"}, "Code erstellen"))];
  }

  // ---------------------------------------------------------------- Lizenz zeigen, verschicken
  function message(r, en) {
    const M = en ? {pruefplan: "Inspection plan", kalkulation: "Quotation costing", werkstatt: "Workshop"} : {pruefplan: "Prüfplan", kalkulation: "Angebotskalkulation", werkstatt: "Werkstatt"};
    const m = (r.modules || []).map(x => M[x] || x).join(", "), until = r.expires && (en ? r.expires.split("-").reverse().join("/") : date(r.expires));
    return en ? `Hello,\n\nhere is your licence code for StepDraw CAD:\n\n${r.code}\n\nLicensed to: ${r.name}\nValid: ${until ? "until " + until + " (DD/MM/YYYY)" : "unlimited"}${m ? "\nAdd-on modules: " + m : ""}\n\nHow to activate: open "Help → Licence …" in StepDraw CAD, paste the code and confirm. No internet connection is needed. The code works with version 1.2.0 or later.\n\nKind regards`
      : `Guten Tag,\n\nhier ist Ihr Lizenzcode für StepDraw CAD:\n\n${r.code}\n\nLizenz für: ${r.name}\nGültig: ${until ? "bis " + until : "unbefristet"}${m ? "\nZusatzmodule: " + m : ""}\n\nSo schalten Sie frei: In StepDraw CAD „Hilfe → Lizenz …“ öffnen, den Code einfügen und bestätigen. Internet ist dafür nicht nötig. Der Code gilt ab Version 1.2.0.\n\nViele Grüße`;
  }
  function detail(r, lang = "de", fresh = false) {
    const en = lang === "en", st = K.status(r), text = message(r, en);
    const line = (a, b) => h("div", {className: "zeile"}, h("span", {}, a), h("b", {}, b || "–"));
    const back = () => { tab = "liste"; main(); };
    tab = "liste";
    show(head(fresh ? "Code ist fertig" : r.name || "Lizenz", fresh ? "In der Liste gespeichert." : null),
      h("div", {className: "karte"}, line("Name / Firma", r.name), line("E-Mail", r.email), r.number && line("Nummer", r.number), line("Art", kind(r)), line("Gültig bis", r.expires ? date(r.expires) : "unbefristet"),
        line("Module", mods(r)), line("Status", st[0]), line("Ausgestellt", date(r.date)), r.note && line("Notiz", r.note), h("code", {}, r.code)),
      h("div", {className: "karte"}, h("h2", {}, "Verschicken"),
        h("div", {className: "wahl", role: "group", "aria-label": "Sprache der Nachricht"}, [["de", "Deutsch"], ["en", "English"]].map(([k, t]) => h("button", {type: "button", className: k === lang ? "an" : "",
          "aria-pressed": String(k === lang), onclick: () => detail(r, k, fresh)}, t))),
        h("details", {}, h("summary", {}, "Nachricht ansehen"), h("p", {className: "nachricht"}, text)),
        btn("E-Mail schreiben", () => { location.href = "mailto:" + encodeURIComponent(r.email).replace("%40", "@") + "?subject=" + encodeURIComponent(en ? "Your StepDraw CAD licence" : "Ihre Lizenz für StepDraw CAD") + "&body=" + encodeURIComponent(text.replace(/\n/g, "\r\n")); }, "haupt"),
        navigator.share && btn("Teilen (WhatsApp, Nachrichten …)", () => navigator.share({text})),
        btn("Nachricht kopieren", () => copy(text, "Nachricht")), btn("Nur den Code kopieren", () => copy(r.code, "Code"))),
      h("div", {className: "karte"},
        btn("Notiz bearbeiten …", async () => {
          const i = h("input", {type: "text", value: r.note, maxLength: 300, "aria-label": "Notiz"});
          const v = await dialog("Notiz", i, [["Speichern", () => i.value], ["Abbrechen", () => null]]);
          if (v == null || !S) return;
          const n = {...r, note: v.trim(), u: Math.max(Date.now(), (r.u || 0) + 1)};
          S.rows = S.rows.map(x => x.code === r.code ? n : x); await save(); detail(n, lang);
        }),
        btn("Aus der Liste löschen …", async () => {
          if (!await ask("Eintrag löschen?", "Der Code selbst bleibt gültig – er lässt sich nicht zurückrufen.", "Löschen", "rot") || !S) return;
          S.rows = S.rows.filter(x => x.code !== r.code); S.gone[r.code] = Math.max(Date.now(), (r.u || 0)); await save(); back(); toast("Gelöscht");
        }, "rottext")), btn(fresh ? "Zur Liste" : "Zurück", back, "text"), bar());
  }

  // ---------------------------------------------------------------- Liste
  const texts = r => [date(r.date), r.name, r.email, r.number, kind(r), r.expires ? date(r.expires) : "–", mods(r), K.status(r)[0], r.note, r.code];
  function viewList() {
    const box = h("div", {className: "liste"}), info = h("p", {className: "hinweis"});
    const fill = () => {
      const w = query.toLowerCase().split(/\s+/).filter(Boolean);
      const rows = S.rows.filter(r => (!filter || K.status(r)[1] === filter) && w.every(x => texts(r).slice(0, 9).join(" ").toLowerCase().includes(x))).reverse();
      box.replaceChildren(...rows.map(r => { const st = K.status(r); return h("button", {type: "button", className: "eintrag", onclick: () => detail(r)},
        h("b", {}, r.name || "ohne Namen"), h("span", {className: "st " + st[1]}, st[0]), h("small", {}, [kind(r), mods(r) !== "–" && mods(r), r.note].filter(Boolean).join(" · "))); }));
      info.textContent = !S.rows.length ? "Noch keine Lizenz ausgegeben. Jede neue Lizenz erscheint hier von selbst." : rows.length ? `${rows.length} von ${S.rows.length} Lizenzen` : "Nichts gefunden.";
    };
    fill();
    return [head("Liste"), h("input", {type: "search", placeholder: "Suchen: Name, E-Mail, Notiz …", value: query, "aria-label": "Suchen", oninput: e => { query = e.target.value; fill(); }}),
      h("div", {className: "wahl", role: "group", "aria-label": "Filter"}, [["", "Alle"], ["bald", "Bald"], ["aus", "Abgelaufen"], ["ok", "Gültig"]].map(([k, t]) => h("button", {type: "button", className: k === filter ? "an" : "",
        "aria-pressed": String(k === filter), onclick: () => { filter = k; main(); }}, t))), box, info];
  }

  // ---------------------------------------------------------------- Sicherung, Abgleich, Schlüssel
  function viewSafe() {
    const state = h("p", {className: "hinweis"}, " ");
    digest().then(d => { state.textContent = d === localStorage.getItem(BACK) ? "✓ Alles gesichert." : "Es gibt Änderungen, die noch nicht gesichert sind."; });
    const face = h("div", {className: "karte"}, h("h2", {}, FACE));
    if (bio(S.salt)) face.append(h("p", {}, "✓ Eingeschaltet auf diesem Gerät. Das Passwort bleibt als Ersatz nötig, auch für neue Geräte."),
      btn("Ausschalten", () => { localStorage.removeItem(BIO); main(); toast(FACE + " ist ausgeschaltet"); }));
    else K.bioPossible().then(y => face.append(...(y ? [h("p", {}, "Die App ohne Passworteingabe öffnen. Je Gerät einmal einschalten."), btn(FACE + " einschalten …", bioOn)]
      : [h("p", {}, "Auf diesem Gerät nicht verfügbar oder nicht eingerichtet.")])));
    const line = "Öffentlicher Schlüssel: " + S.pub;
    return [head("Sicherung"),
      h("div", {className: "karte"}, h("h2", {}, "Sichern"), h("p", {}, "Speichert Schlüssel und Liste verschlüsselt in einer Datei. Am besten in iCloud Drive ablegen."), state,
        btn("Sicherung speichern …", backup, "haupt")),
      h("div", {className: "karte"}, h("h2", {}, "Mac und iPhone abgleichen"), h("p", {}, "Die Sicherung vom anderen Gerät öffnen. Beide Listen werden zusammengeführt, nichts geht verloren."), btn("Sicherung einlesen …", bringIn)),
      face, h("div", {className: "karte"}, h("h2", {}, "Öffentlicher Schlüssel"), h("p", {}, "Nicht geheim. Diese Zeile kommt in das Programm."), h("code", {}, line), btn("Zeile kopieren", () => copy(line, "Zeile"))),
      h("div", {className: "karte"}, h("h2", {}, "Mehr"),
        btn("Liste für Excel speichern …", () => giveFile("Lizenzliste.csv", "text/csv", K.csv(S.rows, texts, HEADS))),
        btn("Code nachtragen …", async () => {
          const i = h("textarea", {rows: 4, placeholder: "SD1-…", "aria-label": "Lizenzcode"});
          const v = await dialog("Code nachtragen", i, [["Eintragen", () => i.value], ["Abbrechen", () => null]]);
          if (!v || !S) return;
          const r = K.entry(v, await K.readCode(v, S.pub));
          if (S.rows.some(x => x.code === r.code)) return toast("Steht schon in der Liste");
          delete S.gone[r.code]; S.rows.push(r); await save(); toast("Eingetragen"); main();
        }),
        btn("Passwort ändern …", () => newPassword("Neues Passwort", "Gilt für dieses Gerät und neue Sicherungen.", "Bitte danach eine neue Sicherung speichern. Alte Sicherungen öffnen weiter nur mit dem alten Passwort.", async pw => {
          await save();
          const salt = K.newSalt(), key = await K.derive(pw, salt, K.ITER);
          localStorage.setItem(STORE, await K.lock(key, salt, K.ITER, {priv: S.priv, rows: S.rows, gone: S.gone}));
          Object.assign(S, {key, salt, iter: K.ITER}); localStorage.removeItem(BACK);
          const had = localStorage.getItem(BIO); localStorage.removeItem(BIO); main(); toast("Passwort geändert" + (had ? " – bitte " + FACE + " neu einschalten" : ""));
        }, main)),
        btn("Schlüssel für USB-Stick …", async () => {
          if (await ask("Ungeschützte Schlüsseldatei", "Diese Datei hat kein Passwort. Wer sie hat, kann Lizenzen erzeugen. Nur auf einen USB-Stick legen – nicht in iCloud, nicht per E-Mail.", "Trotzdem speichern", "rot") && S)
            await giveFile("privat_schluessel.pem", "application/x-pem-file", K.toPem(S.priv));
        })),
      btn("Jetzt sperren", lockNow, "text")];
  }
  async function backup() {
    const d = await digest(), z = new Date(), time = String(z.getHours()).padStart(2, "0") + String(z.getMinutes()).padStart(2, "0");
    await giveFile(`StepDraw-Lizenzen_${K.today()}_${time}.json`, "application/json", await K.lock(S.key, S.salt, S.iter, {priv: S.priv, rows: S.rows, gone: S.gone}));
    localStorage.setItem(BACK, d); if (S) main();
  }
  async function bringIn() {
    const t = await pick(); if (t == null || !S) return;
    let add, bad = 0, win = false;
    if (/"lizenzen"/.test(t.slice(0, 200))) { const w = await K.fromWindows(t, S.pub); add = {rows: w.rows, gone: {}}; bad = w.bad; win = true; }
    else {
      const box = K.parseBox(t); let key = S.key;
      if (box.salt !== S.salt || box.iter !== S.iter) {
        const pw = await askPassword("Sicherung öffnen", "Passwort, mit dem die Sicherung erstellt wurde:");
        if (!pw || !S) return;
        key = await K.derive(pw, box.salt, box.iter);
      }
      add = await K.unlock(key, box);
      if (await K.publicOf(add.priv) !== S.pub) throw Error("Diese Sicherung gehört zu einem anderen Schlüsselpaar. Es wurde nichts geändert.");
    }
    const n = S.rows.length, mine = await digest();
    const theirs = {rows: add.rows || [], gone: add.gone || {}};
    Object.assign(S, K.merge(S, theirs)); await save();
    const d = await digest(), same = d === await digest(theirs);
    if (same && !win) localStorage.setItem(BACK, d);          // die Datei enthält schon alles
    main();
    const text = `Vorher ${n}, jetzt ${S.rows.length} Lizenzen.` + (bad ? ` ${bad} Einträge passen nicht zu Ihrem Schlüssel und wurden ausgelassen.` : "");
    if (win) return tell("Übernommen", text);
    if (same) return tell("Abgeglichen", text + (d === mine ? " Beide Geräte waren schon gleich." : " Beide Geräte sind jetzt gleich."));
    const go = await dialog("Abgeglichen", h("p", {}, text + " Dieses Gerät hat Einträge, die dem anderen noch fehlen. Bitte neu sichern und die Datei dort einlesen."),
      [["Jetzt sichern", () => true], ["Später", () => null]]);
    if (go && S) await backup();
  }

  // ---------------------------------------------------------------- Sperre, Aktualisierung
  for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { lastUse = Date.now(); }, {passive: true});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now(); else if (S && hiddenAt && Date.now() - hiddenAt > 3e5) lockNow();
  });
  setInterval(() => { if (S && Date.now() - lastUse > 9e5) lockNow(); }, 20000);
  if ("serviceWorker" in navigator) {
    const had = !!navigator.serviceWorker.controller; let once = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !once) { once = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then(reg => {
      const offer = async w => { if (w && had && await ask("Neue Fassung der App", "Ihre Daten bleiben erhalten.", "Aktualisieren")) w.postMessage("neu"); };
      if (reg.waiting) offer(reg.waiting);
      reg.addEventListener("updatefound", () => { const w = reg.installing; w.addEventListener("statechange", () => { if (w.state === "installed") offer(w); }); });
    }).catch(() => {});
  }
  start();
})();
