/* K@P Service – collegamento con il sistema appuntamenti (Google Apps Script)
   API_URL: indirizzo della web app, quello che termina con /exec. */
window.KAP = {
  API_URL: "https://script.google.com/macros/s/AKfycby96ofIvJL1tTMVCvd_3FvN_gPzpXJ1KJmu7_0etcq_uWOhmcULALgmrfdmGsetADpqQw/exec"
};

/* Chiama una funzione dello script e restituisce una Promise con il risultato. */
window.KAP.chiama = function (fn) {
  var args = Array.prototype.slice.call(arguments, 1);
  var corpo = JSON.stringify({ fn: fn, args: args });
  function tentativo(n) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 45000) : null;
    // Content-Type text/plain e nessuna credenziale: la richiesta non porta con sé
    // gli account Google del browser, quindi funziona per chiunque.
    return fetch(window.KAP.API_URL, {
      method: "POST",
      body: corpo,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      credentials: "omit",
      redirect: "follow",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.text();
    }).then(function (testo) {
      var dati;
      try { dati = JSON.parse(testo); }
      catch (e) { throw new Error("Il sistema di prenotazione non ha risposto correttamente. Riprovi tra qualche istante."); }
      if (!dati.ok) { var err = new Error(dati.error || "Errore sconosciuto."); err.applicativo = true; throw err; }
      return dati.data;
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.applicativo) throw e;
      if (n < 1 && fn !== "inviaRichiesta" && fn !== "eseguiAzione" && fn !== "adminAzione") return tentativo(n + 1);
      if (e && e.name === "AbortError") throw new Error("Il sistema di prenotazione non risponde. Riprovi tra qualche istante.");
      if (e && /JSON|correttamente/.test(e.message)) throw e;
      throw new Error("Collegamento non riuscito. Controlli la connessione a internet e riprovi.");
    });
  }
  return tentativo(0);
};
