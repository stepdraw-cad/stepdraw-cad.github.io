// StepDraw CAD – Shop-Einstellungen der Website (Kauflinks, Rabattcode, Download)
// Kauflinks aus Polar (polar.sh → Products → Checkout Links). Je Produktfamilie ein Link; product_id
// wählt Monatsabo, Jahresabo oder Kauf vor (ohne sie wäre immer das Monatsabo ausgewählt). Angelegt mit tools/polar_einrichten.py (privates Repository).
const SHOP = {
  // Die Kaufknöpfe werden erst klickbar,
  // wenn der Kunde die Hinweise zur automatischen Bemaßung per Häkchen bestätigt hat (#beta-ok).
  sale: true,                        // false = Preise ausblenden, keine Kaufknöpfe
  checkout: true,                    // false = Preise sichtbar, aber noch kein Kauf ("In Kürze erhältlich");
                                     // true erst, wenn Polar das Konto freigegeben hat (kein Testmodus mehr)
  founderCode: "GRUENDER25",         // Rabattcode in Polar (Gründerpreis −25 %, nur StepDraw CAD); "" = keiner
  founderFor: ["monthly", "yearly", "perpetual"],   // nur bei diesen Knöpfen wird der Code mitgegeben
  buy: {
    // Hauptprogramm StepDraw CAD
    monthly:   "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI?product_id=a8cd9956-8c25-44bf-9b94-a68ef4795ab1",
    yearly:    "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI?product_id=10ef8be1-8748-4cb2-a6d2-743e4182a3d2",
    perpetual: "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI?product_id=56b7c41d-eb04-4d82-a164-0508435a4c98",
    // Zusatzmodule und Pakete
    pp_kauf:  "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq?product_id=ff4878ac-820a-4e91-91b7-2059e91cf3a8",   // Prüfplan & Erstbemusterung
    pp_monat: "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq?product_id=fc056524-5985-48fa-98c1-5ecc802cd765",
    pp_jahr:  "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq?product_id=4f0f0273-317a-463b-b9e7-ef4865c93762",
    kk_kauf:  "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA?product_id=1bb2cf7a-eb40-485b-aa46-dc94d933e562",   // Angebotskalkulation
    kk_monat: "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA?product_id=68b6d415-9f32-4f0b-a6f5-201b7195a0d6",
    kk_jahr:  "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA?product_id=7bf86caf-e426-4575-920e-4614d8ec4aed",
    paket_kauf:  "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI?product_id=9653ea2e-9ef0-43a5-9d01-e1a8e93a8fcd",   // Duo-Paket Prüfplan + Kalkulation
    paket_monat: "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI?product_id=a3784c1e-048e-4c26-861d-3f876f44ff39",
    paket_jahr:  "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI?product_id=ae9ab4cd-c686-40a0-9654-7e3f435aa10b",
    ws_kauf:  "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO?product_id=10d3344e-a7b2-467e-a2a7-e8ed63d665e9",   // Werkstatt & Fertigungsplanung
    ws_monat: "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO?product_id=33df399e-b844-4b50-9161-6e47420c5c88",
    ws_jahr:  "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO?product_id=8cc43e4c-a092-426c-bab6-bfd75c0fd1c3",
    komplett_kauf:  "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2?product_id=19d5b664-42cc-41f9-a0fc-320c6f391c8f",   // Komplettpaket
    komplett_monat: "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2?product_id=8ce2c4a4-1160-4e8a-a787-75f1a269c706",
    komplett_jahr:  "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2?product_id=841353eb-419a-4306-9c39-e858c59129e8",
  },
  download: "https://github.com/stepdraw-cad/stepdraw-cad.github.io/releases/latest/download/StepDraw-Setup.exe",
  store: "",                         // Link zum Microsoft-Store-Eintrag
};

(function () {
  const en = document.documentElement.lang === "en";
  const live = SHOP.sale;
  if (live) document.documentElement.classList.add("live");   // Preise einblenden
  const checkout = live && SHOP.checkout;
  document.documentElement.classList.add(checkout ? "checkout" : "precheckout");
  const withCode = (url, which) => {
    if (!url || !SHOP.founderCode || !(SHOP.founderFor || []).includes(which)) return url;
    return url + (url.includes("?") ? "&" : "?") + "discount_code=" + encodeURIComponent(SHOP.founderCode);
  };
  thanks(en);
  const ok = document.getElementById("beta-ok");
  const big = [...document.querySelectorAll("[data-buy]")];
  const small = [...document.querySelectorAll("[data-buy-small]")];
  function update() {
    const on = checkout && (!ok || ok.checked);
    big.forEach(a => {
      const url = SHOP.buy[a.dataset.buy];
      if (on && url) {
        a.href = withCode(url, a.dataset.buy);
        a.classList.remove("disabled");
        a.classList.add("btn-primary");
        a.removeAttribute("aria-disabled");
        a.removeAttribute("title");
      } else {
        a.removeAttribute("href");
        a.classList.add("disabled");
        a.classList.remove("btn-primary");
        a.setAttribute("aria-disabled", "true");
        if (!checkout || !url) { a.textContent = en ? "Available soon" : "In Kürze erhältlich"; a.title = ""; }
        else a.title = en ? "Please confirm the notes above first" : "Bitte zuerst die Hinweise oben bestätigen";
      }
    });
    small.forEach(a => {
      const url = SHOP.buy[a.dataset.buySmall];
      if (on && url) { a.href = withCode(url, a.dataset.buySmall); a.classList.remove("disabled"); a.removeAttribute("aria-disabled"); }
      else { a.removeAttribute("href"); a.classList.add("disabled"); a.setAttribute("aria-disabled", "true"); }
    });
  }
  if (ok) ok.addEventListener("change", update);
  update();
  // Klick auf einen gesperrten Kaufknopf führt zu den Hinweisen
  big.concat(small).forEach(a => a.addEventListener("click", e => {
    if (a.classList.contains("disabled")) {
      e.preventDefault();
      if (!checkout) return;
      const box = document.getElementById("beta");
      if (box) { box.scrollIntoView({behavior: "smooth", block: "center"}); box.classList.add("attn"); setTimeout(() => box.classList.remove("attn"), 1600); }
    }
  }));
  const dl = document.getElementById("download-link");
  if (dl && SHOP.download) dl.href = SHOP.download;
  mobileHint(dl);
  const st = document.getElementById("store-link");
  if (st && SHOP.store) st.href = SHOP.store;
  else if (st && st.parentElement) st.parentElement.style.display = "none";   // noch kein Store-Eintrag
})();


// Rückkehr vom Bestellvorgang (Polar leitet auf „/?kauf=danke“): kurz sagen, wie es weitergeht
function thanks(en) {
  if (new URLSearchParams(location.search).get("kauf") !== "danke") return;
  const b = document.querySelector(".banner");
  if (!b) return;
  b.innerHTML = en
    ? "<b>Thank you for your order!</b> Your licence key arrives by email from Polar. In StepDraw CAD, enter it under Help → Licence … <a href='#download'>Download</a> · <a href='mailto:support@stepdraw.de'>Help</a>"
    : "<b>Vielen Dank für Ihre Bestellung!</b> Ihren Lizenzschlüssel erhalten Sie per E-Mail von Polar. In StepDraw CAD tragen Sie ihn unter Hilfe → Lizenz … ein. <a href='#download'>Download</a> · <a href='mailto:support@stepdraw.de'>Hilfe</a><br><small>Thank you! Your licence key arrives by email from Polar.</small>";
}


// Handy/Tablet: StepDraw läuft unter Windows – statt des Downloads den Link für später an sich selbst
// senden (öffnet das eigene Mailprogramm, nichts wird gespeichert) oder kopieren. Beide Klicks zählt
// GoatCounter als Ereignis („link-mail“, „link-copy“), ohne persönliche Daten.
function mobileHint(dl) {
  const ua = navigator.userAgent || "";
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
                 (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);      // iPad mit Desktop-Ansicht
  if (!mobile || !dl) return;
  const en = (document.documentElement.lang || "de").startsWith("en");
  const url = en ? "https://stepdraw.de/en/#download" : "https://stepdraw.de/#download";
  const t = en ? {
    head: "StepDraw CAD runs on Windows PCs.",
    text: "Send yourself the link and open it later on your computer:",
    mail: "Email link to me", copy: "Copy link", done: "Link copied",
    subj: "StepDraw CAD – download for Windows",
    body: "Download StepDraw CAD on your Windows PC:\n" + url
  } : {
    head: "StepDraw CAD läuft auf Windows-PCs.",
    text: "Schicken Sie sich den Link und öffnen Sie ihn später am Computer:",
    mail: "Link an mich senden", copy: "Link kopieren", done: "Link kopiert",
    subj: "StepDraw CAD – Download für Windows",
    body: "StepDraw CAD am Windows-PC herunterladen:\n" + url
  };
  const count = (path) => { try { window.goatcounter && window.goatcounter.count({path: path, event: true}); } catch (e) {} };
  const box = document.createElement("div");
  box.className = "mobile-hint";
  box.innerHTML = "<p><b></b><br><span></span></p><div class='mobile-actions'></div>";
  box.querySelector("b").textContent = t.head;
  box.querySelector("span").textContent = t.text;
  const acts = box.querySelector(".mobile-actions");
  const mail = document.createElement("a");
  mail.className = "btn btn-dark";
  mail.textContent = t.mail;
  mail.href = "mailto:?subject=" + encodeURIComponent(t.subj) + "&body=" + encodeURIComponent(t.body);
  mail.addEventListener("click", () => count("link-mail"));
  acts.appendChild(mail);
  if (navigator.clipboard) {
    const cp = document.createElement("button");
    cp.type = "button";
    cp.className = "btn btn-light";
    cp.textContent = t.copy;
    cp.addEventListener("click", () => {
      navigator.clipboard.writeText(url).then(() => { cp.textContent = t.done; count("link-copy"); }, () => {});
    });
    acts.appendChild(cp);
  }
  const row = dl.closest(".download-row");
  if (row) {
    row.style.display = "none";                        // Windows-Download am Handy ausblenden
    row.parentNode.insertBefore(box, row);
  }
}
