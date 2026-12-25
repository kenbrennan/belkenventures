/* Visitor counter for the public pages (app/routers/visits.py keeps the daily totals).
   No cookie, and nothing is saved in the browser. It sends the page, the site that
   linked here, and the link's utm_source tag if it had one. privacy.html says the same.

   Not counted: anyone signed in, a refresh or the back button, a move between our own
   pages, coming back from a sign-in or payment page, and automated browsers.
   The same file is used on belken.ai, which reports to Studio. */
(function () {
  "use strict";
  var RETURNS = ["accounts.google.com", "checkout.stripe.com", "buy.stripe.com", "billing.stripe.com"];

  // What to send for this page load, or null when it isn't a visit.
  function visitOf(at) {
    if (at.signedIn || at.automated || /[#&]auth_token=/.test(at.hash || "")) return null;
    if (at.navigation && at.navigation !== "navigate") return null;
    var ref = "";
    try { ref = new URL(at.referrer).hostname; } catch (e) { /* opened directly */ }
    var bare = function (h) { return h.replace(/^www\./, ""); };
    if (ref && (bare(ref) === bare(at.host) || RETURNS.indexOf(ref) >= 0)) return null;
    return { page: at.path, ref: ref, tag: new URLSearchParams(at.search || "").get("utm_source") || "" };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { visitOf: visitOf }; return; }

  function count() {
    var signedIn = false, nav = null;
    try { signedIn = !!localStorage.getItem("cf_token"); } catch (e) { /* storage blocked */ }
    try { nav = performance.getEntriesByType("navigation")[0]; } catch (e) { /* old browser */ }
    var visit = visitOf({ host: location.hostname, path: location.pathname, search: location.search,
      hash: location.hash, referrer: document.referrer, navigation: nav && nav.type,
      signedIn: signedIn, automated: navigator.webdriver === true });
    if (!visit) return;
    var away = /^(www\.)?belken\.ai$/.test(location.hostname);
    fetch((away ? "https://studio.belken.ai" : "") + "/api/v1/public/visit",
      { method: "POST", body: JSON.stringify(visit), credentials: "omit", keepalive: true,
        mode: away ? "no-cors" : "same-origin" }).catch(function () { /* never bother the visitor */ });
  }
  // A page the browser loads ahead of time counts only if the person really opens it.
  if (document.prerendering) document.addEventListener("prerenderingchange", count, { once: true });
  else count();
})();
