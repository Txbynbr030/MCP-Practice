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
// Icon morphs like DesignMe: dots shrink (corners + center stay as the X's ends), then the X draws in
const dots = [[4, 4], [10, 4], [16, 4], [4, 10], [10, 10], [16, 10], [4, 16], [10, 16], [16, 16]]
  .map(([x, y], i) => `<circle class="${i % 2 ? "dot-off" : "dot-x"}" cx="${x}" cy="${y}" r="1.6"/>`).join("");
menuBtn.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true">${dots}<g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path class="x" d="M4 4l12 12"/><path class="x" d="M16 4L4 16"/></g></svg>`;
function restorePrefs() {
  prefControls.forEach((c) => actions.insertBefore(c, actions.querySelector(".cta-desktop")));
}
function setMenu(open) {
  const isOpen = !menu.hidden && !menu.classList.contains("is-closing");
  if (open === isOpen) return;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  root.classList.toggle("menu-open", open);
  if (open) {
    menu.classList.remove("is-closing");
    menu.style.setProperty("--menu-top", `${Math.round(menuBtn.closest(".bar").getBoundingClientRect().bottom)}px`);
    prefControls.forEach((c) => prefsWrap.append(c));
    menu.hidden = false;
    return;
  }
  // Sheet folds back up first; controls return to the header once it's gone
  if (reduceMotion) { menu.hidden = true; restorePrefs(); return; }
  menu.classList.add("is-closing");
  menu.addEventListener("animationend", function done(e) {
    if (e.target !== menu) return;
    menu.removeEventListener("animationend", done);
    if (!menu.classList.contains("is-closing")) return;
    menu.classList.remove("is-closing");
    menu.hidden = true;
    restorePrefs();
  });
}
menuBtn.addEventListener("click", () => setMenu(menu.hidden || menu.classList.contains("is-closing")));
// Page transition snapshot is taken right after this: close the menu instantly so the persistent header is captured clean
addEventListener("pageswap", () => {
  if (menu.hidden) return;
  menu.classList.remove("is-closing");
  menu.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  root.classList.remove("menu-open");
  restorePrefs();
});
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
  ["cert-rep", 79], ["sonotion", 126], ["reziprok", 113], ["wolfson", 169], ["freiheit", 78], ["johannesstift", 125],
  ["ebay", 52], ["joom", 71], ["novamind", 142], ["terrainq", 82],
];
const roll = document.querySelector("[data-roll]");
if (roll && !reduceMotion) {
  let next = 0;
  let last = [];
  const swap = (li, pick) => {
    // Old and new logo cross the cell at the same time, like DesignMe's roll
    const logo = li.querySelector(".logo:last-child");
    const incoming = logo.cloneNode();
    incoming.style.setProperty("--src", `url(assets/logos/${pick[0]}.svg?v=3)`);
    incoming.style.setProperty("--w", pick[1] + "px");
    li.append(incoming);
    const d = li.offsetHeight;
    const timing = { duration: 620, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "both" };
    logo.animate([{ transform: "translateY(0)", filter: "blur(0)", opacity: 1 }, { transform: `translateY(${-d}px)`, filter: "blur(3px)", opacity: 0 }], timing).finished.then(() => logo.remove());
    incoming.animate([{ transform: `translateY(${d}px)`, filter: "blur(3px)", opacity: 0 }, { transform: "translateY(0)", filter: "blur(0)", opacity: 1 }], timing);
  };
  setInterval(() => {
    const cells = [...roll.children].filter((li) => li.offsetParent !== null);
    if (cells.length < 2) return;
    // Two or three cells change per tick (never the same cells twice in a row)
    const count = cells.length > 3 && Math.random() < 0.4 ? 3 : 2;
    const pool = cells.filter((c) => !last.includes(c));
    const chosen = (pool.length >= count ? pool : cells).sort(() => Math.random() - 0.5).slice(0, count);
    last = chosen;
    const shown = cells.map((c) => c.querySelector(".logo:last-child").style.getPropertyValue("--src"));
    chosen.forEach((li, i) => {
      let pick = extraLogos[next % extraLogos.length];
      for (let k = 0; k < extraLogos.length && shown.some((v) => v.includes(`/${pick[0]}.svg`)); k++) pick = extraLogos[++next % extraLogos.length];
      next++;
      shown.push(`/${pick[0]}.svg`);
      setTimeout(() => swap(li, pick), i * 120);
    });
  }, 2600);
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

// Projects filter chips (All · Product · Identity · Web)
document.querySelectorAll("[data-filter]").forEach((group) => {
  const grid = document.querySelector("[data-filter-grid]");
  group.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter-value]");
    if (!chip) return;
    const value = chip.dataset.filterValue;
    group.querySelectorAll("[data-filter-value]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    grid.querySelectorAll("[data-tags]").forEach((card) => {
      card.hidden = value !== "All" && !card.dataset.tags.split(" ").includes(value);
    });
  });
  const preset = new URLSearchParams(location.search).get("filter");
  group.querySelector(`[data-filter-value="${preset}"]`)?.click();
});

// Contact form: step 1 (details) → step 2 (project) → opens a prefilled email
document.querySelectorAll("[data-contact-form]").forEach((form) => {
  const steps = form.querySelectorAll("[data-step]");
  const bars = form.querySelectorAll(".steps__bar i");
  const label = form.querySelector("[data-step-label]");
  const next = form.querySelector("[data-step-next]");
  let step = 1;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const current = form.querySelector(`[data-step="${step}"]`);
    const invalid = [...current.querySelectorAll("input, textarea")].find((f) => !f.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    if (step === 1) {
      step = 2;
      steps.forEach((s) => (s.hidden = s.dataset.step !== "2"));
      bars[1].classList.add("on");
      label.textContent = "Step 2 of 2";
      next.innerHTML = "Send&nbsp;&nbsp;→";
      form.querySelector("textarea").focus();
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    const body = `${d.project}\n\n${d.name}${d.company ? " · " + d.company : ""}\n${d.email}`;
    window.location.href = `mailto:tobias.neubauer.1@web.de?subject=${encodeURIComponent("New project · " + d.name)}&body=${encodeURIComponent(body)}`;
  });
});

// Booking calendar: pick an open day, switch 12h/24h, slots prefill an email
document.querySelectorAll("[data-cal]").forEach((cal) => {
  const dayLabel = cal.querySelector("[data-cal-day]");
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let day = 10;
  let fmt = "12";
  const to24 = (t) => {
    const [, h, m, ap] = t.match(/(\d+):(\d+)(am|pm)/);
    return `${String((+h % 12) + (ap === "pm" ? 12 : 0)).padStart(2, "0")}:${m}`;
  };
  const render = () => {
    dayLabel.innerHTML = `${names[new Date(2026, 11, day).getDay()]} <span>${day}</span>`;
    cal.querySelectorAll("[data-time]").forEach((a) => {
      const t = fmt === "24" ? to24(a.dataset.time) : a.dataset.time;
      a.textContent = t;
      a.href = `mailto:tobias.neubauer.1@web.de?subject=${encodeURIComponent(`Intro call · ${names[new Date(2026, 11, day).getDay()]} ${day} Dec, ${t} (Berlin)`)}`;
    });
  };
  cal.addEventListener("click", (e) => {
    const d = e.target.closest("[data-day]");
    if (d) {
      day = +d.dataset.day;
      cal.querySelectorAll("[data-day]").forEach((b) => b.setAttribute("aria-pressed", String(b === d)));
      render();
    }
    const f = e.target.closest("[data-fmt]");
    if (f) {
      fmt = f.dataset.fmt;
      cal.querySelectorAll("[data-fmt]").forEach((b) => b.setAttribute("aria-pressed", String(b === f)));
      render();
    }
  });
  render();
});
