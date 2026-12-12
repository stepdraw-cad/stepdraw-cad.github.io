// StepDraw CAD – Shop-Einstellungen der Website (Kauflinks, Rabattcode, Download)
// Kauflinks aus Polar (polar.sh → Products → Checkout Links). Je Produktfamilie ein Link; dort wählt der
// Kunde Monatsabo, Jahresabo oder Kauf. Angelegt mit tools/polar_einrichten.py (privates Repository).
const SHOP = {
  // Offene Beta: Preise sichtbar, Vorabkauf aktiv. Die Kaufknöpfe werden erst klickbar,
  // wenn der Kunde die Beta-Hinweise per Häkchen bestätigt hat (#beta-ok).
  sale: true,                        // false = Preise ausblenden, keine Kaufknöpfe
  checkout: false,                   // false = Preise sichtbar, aber noch kein Kauf ("In Kürze erhältlich");
                                     // true erst, wenn Polar das Konto freigegeben hat (kein Testmodus mehr)
  founderCode: "GRUENDER25",         // Rabattcode in Polar (Gründerpreis −25 %, nur StepDraw CAD); "" = keiner
  founderFor: ["monthly", "yearly", "perpetual"],   // nur bei diesen Knöpfen wird der Code mitgegeben
  buy: {
    // Hauptprogramm StepDraw CAD
    monthly:   "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI",
    yearly:    "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI",
    perpetual: "https://buy.polar.sh/polar_cl_lZodqmRpJw4Es8DhSWRcA9PnGeaMZ7MHyxzk531ADRI",
    // Zusatzmodule und Pakete
    pp_kauf:  "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq",   // Prüfplan & Erstbemusterung
    pp_monat: "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq",
    pp_jahr:  "https://buy.polar.sh/polar_cl_cB7JQMjZOP9zqXGshRI0dudTJxhkesmw14S4222Gefq",
    kk_kauf:  "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA",   // Angebotskalkulation
    kk_monat: "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA",
    kk_jahr:  "https://buy.polar.sh/polar_cl_sPzgmN7twi5UMNbkNAYsTg9IdYAvIpwdHDU8u1PdIHA",
    paket_kauf:  "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI",   // Duo-Paket Prüfplan + Kalkulation
    paket_monat: "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI",
    paket_jahr:  "https://buy.polar.sh/polar_cl_afZrDaK1uE9IDRabRWXfXzB1rBqjL9rILaVIX2CajjI",
    ws_kauf:  "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO",   // Werkstatt & Fertigungsplanung
    ws_monat: "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO",
    ws_jahr:  "https://buy.polar.sh/polar_cl_JEiyaTELOxaSiEtvGo7Tj2F4vUggJ7HWJqQxa4SV4bO",
    komplett_kauf:  "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2",   // Komplettpaket
    komplett_monat: "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2",
    komplett_jahr:  "https://buy.polar.sh/polar_cl_urTOyLYRi0dDo4VDROWDj61wxQuYyuTFNC3lv4FKHJ2",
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
        else a.title = en ? "Please confirm the beta notes above first" : "Bitte zuerst die Beta-Hinweise oben bestätigen";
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
  // Klick auf einen gesperrten Kaufknopf führt zu den Beta-Hinweisen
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
    body: "Download the free beta on your Windows PC:\n" + url
  } : {
    head: "StepDraw CAD läuft auf Windows-PCs.",
    text: "Schicken Sie sich den Link und öffnen Sie ihn später am Computer:",
    mail: "Link an mich senden", copy: "Link kopieren", done: "Link kopiert",
    subj: "StepDraw CAD – Download für Windows",
    body: "Kostenlose Beta am Windows-PC herunterladen:\n" + url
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
