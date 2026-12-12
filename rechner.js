// StepDraw CAD – Ersparnis-Rechner: rechnet nur im Browser, speichert und sendet nichts.
(function () {
  const f = document.getElementById("calc");
  if (!f) return;
  const en = f.dataset.lang === "en";
  const PRICE_YEAR = 290;                                   // Jahresabo netto
  const num = id => Math.max(0, parseFloat(document.getElementById(id).value.replace(",", ".")) || 0);
  const eur = v => en ? "€" + Math.round(v).toLocaleString("en-GB")
                      : Math.round(v).toLocaleString("de-DE") + " €";
  const hrs = v => (Math.round(v * 10) / 10).toLocaleString(en ? "en-GB" : "de-DE");
  function update() {
    const saved = num("c-n") * (num("c-before") - num("c-after")) / 60;   // Stunden pro Monat
    const month = saved * num("c-rate");
    document.getElementById("c-hours").textContent = hrs(Math.max(saved, 0));
    document.getElementById("c-month").textContent = eur(Math.max(month, 0));
    document.getElementById("c-year").textContent = eur(Math.max(month * 12, 0));
    const pay = document.getElementById("c-pay");
    if (month <= 0) {
      pay.textContent = en ? "With these values there is no time saving." : "Mit diesen Werten ergibt sich keine Ersparnis.";
      return;
    }
    const weeks = PRICE_YEAR / (month * 12 / 52);
    pay.textContent = weeks < 1
      ? (en ? "The annual subscription would pay for itself in less than a week."
            : "Das Jahresabo wäre in weniger als einer Woche bezahlt.")
      : weeks > 52
        ? (en ? "The saving is smaller than the annual subscription."
              : "Die Ersparnis ist kleiner als das Jahresabo.")
        : (en ? `The annual subscription would pay for itself after about ${Math.ceil(weeks)} week${Math.ceil(weeks) > 1 ? "s" : ""}.`
              : `Das Jahresabo wäre nach etwa ${Math.ceil(weeks)} Woche${Math.ceil(weeks) > 1 ? "n" : ""} bezahlt.`);
  }
  f.addEventListener("input", update);
  update();
})();
