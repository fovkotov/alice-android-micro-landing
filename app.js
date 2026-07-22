(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const titleEl = document.querySelector("[data-animate-title]");
  const phoneEl = document.querySelector("[data-phone]");
  const ctaEl = document.querySelector("[data-cta]");
  const brandEl = document.querySelector(".brand");
  const menuEl = document.querySelector(".icon-btn");

  // soft-blur-in (per-word adaptation of pixel-point/animate-text)
  const BLUR = {
    duration: 360,
    stagger: 48,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    fromY: 9, // 16 * 0.58 runtime multiplier
    fromBlur: 12,
  };

  // Designers Republic teleType pacing
  const TDR = {
    initialDelay: 60,
    interval: 62,
    accelerator: 0.988,
  };

  const PHONE_MS = 1200;
  const TEXT_START_AT = 0.41; // start words earlier (~1.5× sooner)

  const LINES = [
    {
      parts: [
        { type: "words", text: "Спросил — и сразу ответ." },
        { type: "icon", kind: "chat" },
      ],
    },
    {
      parts: [
        { type: "words", text: "Алиса AI стала встроенным ассистентом" },
        { type: "icon", kind: "android" },
        { type: "words", text: "Android:" },
      ],
    },
    {
      parts: [
        {
          type: "anchor",
          href: "#always",
          parts: [
            { type: "icon", kind: "arrow" },
            { type: "words", text: "всегда под рукой", accent: true },
          ],
        },
        { type: "words", text: "и отвечает на" },
        {
          type: "anchor",
          href: "#complex",
          parts: [
            { type: "icon", kind: "arrow" },
            { type: "words", text: "сложные вопросы", accent: true },
          ],
        },
      ],
    },
  ];

  function splitWords(text) {
    return text.match(/\S+|\s+/g) || [];
  }

  function createWord(token, accent) {
    const span = document.createElement("span");
    span.className = "word";
    if (accent) span.classList.add("is-accent");
    span.textContent = token;
    span.dataset.token = token;
    return span;
  }

  function createIcon(kind) {
    const wrap = document.createElement("span");
    wrap.className = "word-icon";
    wrap.setAttribute("aria-hidden", "true");

    if (kind === "chat") {
      const chip = document.createElement("span");
      chip.className = "chat-chip";
      chip.innerHTML =
        '<span class="chat-chip__bubble"></span>' +
        '<span class="chat-chip__line chat-chip__line--short"></span>' +
        '<span class="chat-chip__line"></span>';
      wrap.appendChild(chip);
    } else if (kind === "android") {
      const img = document.createElement("img");
      img.className = "android-chip";
      img.src = "assets/figma/android-bot.png";
      img.alt = "";
      wrap.appendChild(img);
    } else if (kind === "arrow") {
      const chip = document.createElement("span");
      chip.className = "arrow-chip";
      const img = document.createElement("img");
      img.src = "assets/figma/arrow-corner.svg";
      img.alt = "";
      chip.appendChild(img);
      wrap.appendChild(chip);
    }

    return wrap;
  }

  function appendPart(parent, part, units) {
    if (part.type === "anchor") {
      const link = document.createElement("a");
      link.className = "hero-anchor";
      link.href = part.href || "#";
      part.parts.forEach((inner) => appendPart(link, inner, units));
      parent.appendChild(link);
      return;
    }

    if (part.type === "icon") {
      const icon = createIcon(part.kind);
      parent.appendChild(icon);
      units.push(icon);
      return;
    }

    splitWords(part.text).forEach((token) => {
      if (/^\s+$/.test(token)) return;
      const word = createWord(token, Boolean(part.accent));
      parent.appendChild(word);
      units.push(word);
    });
  }

  function buildTitle() {
    if (!titleEl) return [];
    titleEl.textContent = "";
    const units = [];

    LINES.forEach((line) => {
      const row = document.createElement("span");
      row.className = "hero-line";

      line.parts.forEach((part) => appendPart(row, part, units));

      titleEl.appendChild(row);
    });

    return units;
  }

  function animateUnit(el, delay) {
    return new Promise((resolve) => {
      const isWord = el.classList.contains("word");

      // Designers Republic: current cursor is accent purple
      document.querySelectorAll(".word.is-cursor").forEach((prev) => {
        prev.classList.remove("is-cursor");
      });

      if (isWord) el.classList.add("is-cursor");

      const anim = el.animate(
        [
          {
            opacity: 0,
            transform: `translate3d(0, ${BLUR.fromY}px, 0)`,
            filter: `blur(${BLUR.fromBlur}px)`,
          },
          {
            opacity: 1,
            transform: "translate3d(0, 0, 0)",
            filter: "blur(0px)",
          },
        ],
        {
          delay,
          duration: BLUR.duration,
          easing: BLUR.easing,
          fill: "forwards",
        }
      );

      // Reveal color immediately when enter starts (TDR .show)
      window.setTimeout(() => {
        el.classList.add("is-show");
        const chat = el.querySelector?.(".chat-chip");
        if (chat) {
          // reflow then fly inner bits up from below
          void chat.offsetWidth;
          chat.classList.add("is-live");
        }
      }, delay);

      anim.finished.then(() => {
        el.style.opacity = "1";
        el.style.transform = "none";
        el.style.filter = "none";
        resolve();
      }).catch(() => resolve());
    });
  }

  async function runWordReveal(units) {
    let delay = TDR.initialDelay;
    let interval = TDR.interval;

    for (let i = 0; i < units.length; i += 1) {
      const unit = units[i];
      // kick off without awaiting full blur duration — stagger like TDR teleType
      animateUnit(unit, 0);

      // previous cursor settles when next appears (handled inside animateUnit)
      await sleep(interval);
      interval *= TDR.accelerator;
      delay += interval;
    }

    // wait for last blur to finish
    await sleep(BLUR.duration);

    document.querySelectorAll(".word.is-cursor").forEach((el) => {
      el.classList.remove("is-cursor");
    });

    // settle permanent accent phrases (as in Figma)
    document.querySelectorAll(".word.is-accent").forEach((el) => {
      el.classList.add("is-settled");
    });
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function showChrome() {
    brandEl?.classList.add("is-in");
    menuEl?.classList.add("is-in");
  }

  function showCta() {
    ctaEl?.classList.add("is-in");
  }

  function showPhone() {
    return new Promise((resolve) => {
      if (!phoneEl) {
        resolve();
        return;
      }

      // Force start pose: below + -8°, then fly to rest + -1°
      phoneEl.classList.remove("is-in");
      phoneEl.style.transition = "none";
      phoneEl.style.transform = "translateY(110%) rotate(-8deg)";
      void phoneEl.offsetWidth;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          phoneEl.style.transition = "";
          phoneEl.style.transform = "";
          phoneEl.classList.add("is-in");
          window.setTimeout(resolve, PHONE_MS);
        });
      });
    });
  }

  function settleInstant(units) {
    units.forEach((el) => {
      el.classList.add("is-show");
      if (el.classList.contains("is-accent")) el.classList.add("is-settled");
      el.style.opacity = "1";
      el.style.transform = "none";
      el.style.filter = "none";
      el.querySelector?.(".chat-chip")?.classList.add("is-live");
    });
    phoneEl?.classList.add("is-in");
    showChrome();
    showCta();
  }

  async function boot() {
    const units = buildTitle();

    if (reduceMotion) {
      settleInstant(units);
      return;
    }

    // 1) Phone floats up first — very smooth
    const phonePromise = showPhone();
    window.setTimeout(showChrome, 400);

    // start text once phone is mostly settled in frame
    await sleep(PHONE_MS * TEXT_START_AT);
    await runWordReveal(units);

    // ensure phone finished, then CTA
    await phonePromise;
    showCta();
  }

  function startWhenUnlocked() {
    const PASSWORD = "alice";
    const STORAGE_KEY = "alice-android-micro-auth";
    const body = document.body;
    const overlay = document.querySelector("[data-auth-overlay]");
    const form = document.querySelector("[data-auth-form]");
    const input = document.querySelector("[data-auth-input]");
    const error = document.querySelector("[data-auth-error]");

    const run = () => {
      boot();
    };

    if (!overlay || !form || !input || !error) {
      body.dataset.auth = "unlocked";
      run();
      return;
    }

    const unlock = () => {
      body.dataset.auth = "unlocked";
      overlay.setAttribute("aria-hidden", "true");
      error.textContent = "";
      input.value = "";
      sessionStorage.setItem(STORAGE_KEY, "ok");
      run();
    };

    if (sessionStorage.getItem(STORAGE_KEY) === "ok") {
      unlock();
      return;
    }

    body.dataset.auth = "locked";
    overlay.setAttribute("aria-hidden", "false");
    window.setTimeout(() => input.focus(), 0);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (input.value === PASSWORD) {
        unlock();
        return;
      }
      error.textContent = "Неверный пароль";
      input.select();
      input.focus();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWhenUnlocked);
  } else {
    startWhenUnlocked();
  }
})();
