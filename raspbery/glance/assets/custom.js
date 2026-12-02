// Glance extras: live clock, Aurora/Paper toggle (Glance theme presets), plug button, Runway blur.
// Widgets are server-rendered once per cache period, so this script only adds behaviour.
(() => {
  // clock
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Kyiv" });
  const tick = () => document.querySelectorAll("[data-clock]").forEach((el) => {
    const t = fmt.format(new Date()).replace(", ", ", ").replace(" at ", " at ");
    if (el.textContent !== t) el.textContent = t;
  });
  setInterval(tick, 10000);

  // Runway blur, remembered per browser
  const blurKey = "runway-hidden";
  const applyBlur = () => {
    let on = false;
    try { on = localStorage.getItem(blurKey) === "1"; } catch {}
    document.querySelectorAll("[data-blur-toggle]").forEach((el) => el.classList.toggle("blurred", on));
  };

  document.addEventListener("click", async (e) => {
    const blur = e.target.closest("[data-blur-toggle]");
    if (blur) {
      try { localStorage.setItem(blurKey, blur.classList.contains("blurred") ? "0" : "1"); } catch {}
      applyBlur();
      return;
    }
    // theme: Glance stores the chosen preset; click its picker entry for "paper" / default
    if (e.target.closest("[data-theme-toggle]")) {
      const light = document.documentElement.dataset.scheme === "light";
      const target = document.querySelector(`.theme-preset[data-key="${light ? "default" : "paper"}"]`); // presets from glance.yml
      if (target) target.click();
      return;
    }
    // plug: HA webhook (LAN only); no-cors because HA sends no CORS headers
    const plug = e.target.closest("[data-hook]");
    if (plug && !plug.disabled) {
      const wasOn = plug.classList.contains("plug-on");
      plug.disabled = true;
      plug.classList.add("pending");
      const label = plug.querySelector("span");
      if (label) label.textContent = "switching…";
      try { await fetch(`${location.protocol}//${location.hostname}:8123/api/webhook/${plug.dataset.hook}`, { method: "POST", mode: "no-cors" }); } catch {}
      // widgets are server-rendered: re-fetch the page content and swap in only the new plug button
      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 1200));
        try {
          const html = await (await fetch("/api/pages/home/content/", { cache: "no-store" })).text();
          const fresh = new DOMParser().parseFromString(html, "text/html").querySelector("[data-hook]");
          if (fresh && fresh.classList.contains("plug-on") !== wasOn) {
            document.querySelector("[data-hook]")?.replaceWith(fresh);
            return;
          }
        } catch {}
      }
      // no change seen: put the old button back
      plug.disabled = false;
      plug.classList.remove("pending");
      if (label) label.textContent = wasOn ? "ON" : "OFF";
    }
  });

  // Live refresh: Glance renders widgets on the server, so while the tab is open re-fetch the page
  // content every 20 s and swap in only these widgets (alerts, Home Assistant, Beszel).
  const LIVE = [".live-header", ".icon-ha", ".icon-beszel"];
  async function refresh() {
    if (document.hidden || document.querySelector("[data-hook].pending")) return;
    try {
      const html = await (await fetch("/api/pages/home/content/", { cache: "no-store" })).text();
      const fresh = new DOMParser().parseFromString(html, "text/html");
      for (const sel of LIVE) {
        const cur = document.querySelector(`${sel} .widget-content`);
        const next = fresh.querySelector(`${sel} .widget-content`);
        if (cur && next && cur.innerHTML !== next.innerHTML) cur.innerHTML = next.innerHTML;
      }
      tick();
    } catch {}
  }
  // Lazy cards: slow widgets sit on the hidden `lazy` page; Home shows a placeholder card with the same css-class.
  // Fetched after Home appears and again on each refresh, so a cold GitHub search never holds up the page.
  const LAZY = [".icon-github", ".icon-todoist"];
  let lazyBusy = false;
  async function loadLazy() {
    if (lazyBusy || !document.querySelector(LAZY.map((s) => `${s} .widget-content`).join(","))) return;
    lazyBusy = true;
    try {
      const html = await (await fetch("/api/pages/lazy/content/", { cache: "no-store" })).text();
      const fresh = new DOMParser().parseFromString(html, "text/html");
      for (const sel of LAZY) {
        const cur = document.querySelector(`${sel} .widget-content`);
        const next = fresh.querySelector(`${sel} .widget-content`);
        if (cur && next && cur.innerHTML !== next.innerHTML) cur.innerHTML = next.innerHTML;
      }
    } catch {}
    lazyBusy = false;
  }

  setInterval(() => { refresh(); loadLazy(); }, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { refresh(); loadLazy(); } });

  const ready = () => { tick(); applyBlur(); if (document.querySelector("[data-lazy]")) loadLazy(); };
  new MutationObserver(() => { if (document.querySelector("[data-clock]")) ready(); }).observe(document.documentElement, { childList: true, subtree: true });
  ready();
})();
