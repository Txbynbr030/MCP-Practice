document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Theme toggle (persists like the original site)
const root = document.documentElement;
// Storage can be blocked in embedded previews (e.g. Figma code layers), so never let it break the page
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const savedTheme = store.get("txby-theme");
if (savedTheme) root.dataset.theme = savedTheme;
document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
  const sync = () => btn.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  sync();
  btn.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    store.set("txby-theme", root.dataset.theme);
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"));
  });
});

// Language switch: UI state only until the DE copy exists
document.querySelectorAll(".lang").forEach((group) => {
  group.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-lang]");
    if (!btn) return;
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === btn.dataset.lang)));
    root.lang = btn.dataset.lang;
  });
});

// Mobile menu: moves language + theme controls into "Preferences" while open
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("menu");
const prefs = menu.querySelector(".menu__prefs");
const actions = document.querySelector(".actions");
const prefControls = [actions.querySelector(".lang"), actions.querySelector("[data-theme-toggle]")];
const prefsWrap = document.createElement("div");
prefsWrap.style.cssText = "display:flex;gap:8px;align-items:center";
prefs.append(prefsWrap);
function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menuBtn.innerHTML = open
    ? '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>'
    : '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor"><circle cx="4" cy="4" r="1.6"/><circle cx="10" cy="4" r="1.6"/><circle cx="16" cy="4" r="1.6"/><circle cx="4" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="16" cy="10" r="1.6"/><circle cx="4" cy="16" r="1.6"/><circle cx="10" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/></svg>';
  menuBtn.style.background = open ? "var(--fill-subtle)" : "";
  prefControls.forEach((c) => (open ? prefsWrap.append(c) : actions.insertBefore(c, actions.firstChild && actions.querySelector(".cta-desktop"))));
  document.body.style.overflow = open ? "hidden" : "";
}
menuBtn.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });
window.matchMedia("(min-width: 1024px)").addEventListener("change", (m) => { if (m.matches) setMenu(false); });

// Story indicator driver: fills bar i over `dur`, marks earlier bars done
function runStory(story, index, dur) {
  [...story.children].forEach((bar, i) => {
    bar.classList.remove("run", "done");
    bar.style.setProperty("--dur", dur + "ms");
    if (i < index) bar.classList.add("done");
  });
  const bar = story.children[index];
  void bar.offsetWidth; // restart the CSS animation
  bar.classList.add("run");
}

// Hero carousel: one set of three images per step, timer bars below
document.querySelectorAll("[data-carousel]").forEach((el) => {
  const sets = [...el.querySelectorAll(".carousel__set")];
  const story = el.querySelector(".story");
  const dur = 5000;
  let i = 0;
  let timer;
  const show = (n) => {
    sets.forEach((s, k) => s.classList.toggle("is-active", k === n));
    runStory(story, n, dur);
    clearTimeout(timer);
    if (!reduceMotion) timer = setTimeout(() => show((i = (n + 1) % sets.length)), dur);
  };
  show(0);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) show(i); });
});

// Case study media: three slides per card, started when the card scrolls into view
const slideObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const el = entry.target;
    if (entry.isIntersecting && !el._running) {
      el._running = true;
      const story = el.querySelector(".story");
      const dur = 4000;
      let n = 0;
      const step = () => {
        el.dataset.slide = String(n);
        runStory(story, n, dur);
        n = (n + 1) % 3;
        if (!reduceMotion) el._t = setTimeout(step, dur);
      };
      step();
    } else if (!entry.isIntersecting && el._running) {
      el._running = false;
      clearTimeout(el._t);
    }
  });
}, { threshold: 0.35 });
document.querySelectorAll("[data-slides]").forEach((el) => slideObserver.observe(el));

// Logo roll: cells swap to the next logo one after another (DesignMe roll)
const extraLogos = [
  ["reziprok", 80], ["wolfson", 169], ["freiheit", 78], ["johannesstift", 125],
  ["ebay", 52], ["joom", 71], ["novamind", 97], ["terrainq", 82],
];
const roll = document.querySelector("[data-roll]");
if (roll && !reduceMotion) {
  let next = 0;
  let cell = 0;
  setInterval(() => {
    const cells = [...roll.children].filter((li) => li.offsetParent !== null);
    if (!cells.length) return;
    const li = cells[cell % cells.length];
    const visible = cells.map((c) => c.querySelector(".logo").style.getPropertyValue("--src"));
    let pick = extraLogos[next % extraLogos.length];
    for (let k = 0; k < extraLogos.length && visible.includes(`url(assets/logos/${pick[0]}.svg)`); k++) {
      next++;
      pick = extraLogos[next % extraLogos.length];
    }
    next++;
    cell++;
    const logo = li.querySelector(".logo");
    logo.classList.add("out");
    setTimeout(() => {
      logo.style.setProperty("--src", `url(assets/logos/${pick[0]}.svg)`);
      logo.style.setProperty("--w", pick[1] + "px");
      logo.classList.remove("out");
      logo.classList.remove("in");
      void logo.offsetWidth;
      logo.classList.add("in");
    }, 450);
  }, 2200);
}

// Tools marquee: duplicate the list so translateX(-50%) loops seamlessly
document.querySelectorAll(".marquee__track").forEach((track) => {
  track.append(...[...track.children].map((li) => { const c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); return c; }));
});

// Accordions: only one item open at a time
document.querySelectorAll("[data-accordion]").forEach((group) => {
  group.querySelectorAll("details").forEach((d) => {
    d.addEventListener("toggle", () => {
      if (d.open) group.querySelectorAll("details").forEach((o) => { if (o !== d) o.open = false; });
    });
  });
});

// Scroll reveal with a small stagger for siblings entering together
const revealObserver = new IntersectionObserver((entries) => {
  let k = 0;
  entries.filter((e) => e.isIntersecting).forEach((entry) => {
    entry.target.style.setProperty("--rv-d", `${k++ * 60}ms`);
    entry.target.classList.add("is-in");
    entry.target.addEventListener("animationend", () => entry.target.classList.add("is-done"), { once: true });
    revealObserver.unobserve(entry.target);
    entry.target.querySelectorAll("[data-count]").forEach(countUp);
  });
}, { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll("[data-reveal]").forEach((el) => revealObserver.observe(el));

function countUp(el) {
  if (reduceMotion) return;
  const to = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  const start = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - start) / 900);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(to * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Footer clock (Berlin time)
const clock = document.querySelector("[data-clock]");
const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const updateClock = () => { if (clock) clock.textContent = fmt.format(new Date()); };
updateClock();
setInterval(updateClock, 15000);
