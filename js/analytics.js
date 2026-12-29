/* ==========================================================================
   ANALYTICS + CONSENT
   Google Analytics (GA4) and Cloudflare Web Analytics load ONLY after the
   visitor accepts. The choice is remembered in localStorage ("wbdConsent":
   granted | denied). Withdrawing consent removes the GA cookies and reloads
   the page so that nothing keeps running. The IDs live here once.

   Any element with [data-consent-reset] (e.g. on privacy.html) clears the
   saved choice and shows the banner again.
   ========================================================================== */

(function () {
  var GA_MEASUREMENT_ID = "G-FDRKDMXT3K";
  var CF_BEACON_TOKEN = "56e27ca935cc48388c661148da7f215c"; // public site token
  var STORAGE_KEY = "wbdConsent";
  var loaded = false;

  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function saveChoice(value) {
    try {
      if (value === null) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, value);
    } catch (e) { /* storage unavailable — choice applies to this page view only */ }
  }

  function clearAnalyticsCookies() {
    var parts = window.location.hostname.split(".");
    var domains = [""];
    for (var i = 0; i < parts.length - 1; i++) domains.push("; domain=." + parts.slice(i).join("."));
    document.cookie.split(";").forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (name.indexOf("_ga") !== 0) return;
      domains.forEach(function (domain) {
        document.cookie = name + "=; Max-Age=0; path=/" + domain;
      });
    });
  }

  function stopAnalytics() {
    window["ga-disable-" + GA_MEASUREMENT_ID] = true;
    clearAnalyticsCookies();
  }

  function loadAnalytics() {
    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    if (loaded) return;
    loaded = true;

    var beacon = document.createElement("script");
    beacon.type = "module";
    beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
    beacon.setAttribute("data-cf-beacon", JSON.stringify({ token: CF_BEACON_TOKEN }));
    document.head.appendChild(beacon);

    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID;
    document.head.appendChild(gaScript);

    window.dataLayer = window.dataLayer || [];
    function gtag() { dataLayer.push(arguments); }
    window.gtag = gtag;

    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID);
  }

  function removeBanner() {
    var existing = document.getElementById("consent-banner");
    if (existing) existing.remove();
  }

  function showBanner() {
    removeBanner();

    var banner = document.createElement("div");
    banner.id = "consent-banner";
    banner.className = "consent-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Cookie and analytics consent");
    banner.innerHTML =
      '<p class="consent-banner__text">We use Google and Cloudflare analytics to see how the site is used. ' +
      'They only run if you accept. <a href="privacy.html">Privacy details</a></p>' +
      '<div class="consent-banner__actions">' +
      '<button type="button" class="btn btn--outline consent-banner__btn" data-consent="denied">Decline</button>' +
      '<button type="button" class="btn btn--primary consent-banner__btn" data-consent="granted">Accept</button>' +
      '</div>';

    banner.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-consent]");
      if (!btn) return;
      var choice = btn.getAttribute("data-consent");
      saveChoice(choice);
      if (choice === "granted") loadAnalytics();
      else if (loaded) window.location.reload();
      removeBanner();
    });

    document.body.appendChild(banner);
  }

  function init() {
    var choice = readChoice();
    if (choice === "granted") loadAnalytics();
    else if (choice !== "denied") showBanner();

    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-consent-reset]")) {
        saveChoice(null);
        stopAnalytics();
        showBanner();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
