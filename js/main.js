/* =========================================================
   Phravin · Links — interactions
   ========================================================= */
(() => {
  "use strict";

  /* ✏️ Settings ------------------------------------------------ */

  // The address the QR code points to. Set this to your live URL once
  // deployed (e.g. "https://phravin.dev"). Empty = the current page URL.
  const SITE_URL = "";

  // Words cycled by the typewriter under your name.
  const ROLES = ["developer", "builder", "writer", "lifelong learner"];

  /* ------------------------------------------------------------ */

  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Entrance ---------- */
  if (!reduceMotion) {
    [".topbar", ".portrait", ".name", ".tagline", ".bio", ".hero .spec",
     ".channels > section:nth-child(1)", ".channels > section:nth-child(2)",
     ".channels > section:nth-child(3)", ".footer"]
      .map((s) => $(s))
      .filter(Boolean)
      .forEach((el, i) => { el.classList.add("reveal"); el.style.setProperty("--r", i); });
  }

  /* ---------- Toast ---------- */
  const toast = $("#toast");
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
  };

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { return false; }
  };

  /* ---------- Theme ---------- */
  const themeBtn = $("#theme-btn");
  const themeMeta = $('meta[name="theme-color"]');
  const syncThemeUI = () => {
    const t = root.getAttribute("data-theme");
    const other = t === "dark" ? "light" : "dark";
    themeBtn.textContent = other;
    themeBtn.setAttribute("aria-label", `Switch to ${other} theme`);
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#0a0a0a" : "#ecebe6");
  };
  syncThemeUI();
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncThemeUI();
    Sky.paint();
    Portrait.paint();
  });

  /* ---------- Share ---------- */
  const pageUrl = () => SITE_URL || location.href.split("#")[0];

  $("#share-btn").addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: pageUrl() }); return; }
      catch (err) { if (err && err.name === "AbortError") return; }
    }
    showToast((await copyText(pageUrl())) ? "link copied" : "copy the URL from the address bar");
  });

  /* ---------- Mail (assembled here to deter scrapers) ---------- */
  $$("a[data-user]").forEach((a) => {
    const addr = `${a.dataset.user}@${a.dataset.domain}`;
    a.href = `mailto:${addr}`;
    const label = $("[data-addr]", a);
    if (label) label.textContent = addr;

    const btn = a.parentElement.querySelector("[data-copy]");
    if (btn) {
      btn.setAttribute("aria-label", `Copy ${addr}`);
      btn.addEventListener("click", async () => {
        const ok = await copyText(addr);
        showToast(ok ? `${addr} copied` : addr);
        btn.textContent = ok ? "copied" : "copy";
        btn.classList.toggle("done", ok);
        setTimeout(() => { btn.textContent = "copy"; btn.classList.remove("done"); }, 1600);
      });
    }
  });

  /* ---------- Typewriter ---------- */
  const typed = $("#typed");
  if (typed && !reduceMotion && ROLES.length > 1) {
    let r = 0, i = ROLES[0].length, deleting = true;
    const tick = () => {
      if (deleting) {
        typed.textContent = ROLES[r].slice(0, --i);
        if (i === 0) { deleting = false; r = (r + 1) % ROLES.length; return setTimeout(tick, 320); }
        return setTimeout(tick, 40);
      }
      typed.textContent = ROLES[r].slice(0, ++i);
      if (i === ROLES[r].length) { deleting = true; return setTimeout(tick, 2200); }
      setTimeout(tick, 80);
    };
    setTimeout(tick, 2600);
  }

  /* =========================================================
     QR code
     ========================================================= */
  const QR = (() => {
    const PAD = 3;          // quiet zone in modules
    const LIGHT = "#f4f3ee";
    const DARK = "#111110";
    let matrix = null;

    const build = (text) => {
      if (typeof window.qrcode !== "function") return null;
      const q = window.qrcode(0, "M");
      q.addData(text);
      q.make();
      return { n: q.getModuleCount(), dark: (r, c) => q.isDark(r, c), text };
    };

    const finders = (n) => [[0, 0], [0, n - 7], [n - 7, 0]];
    const inFinder = (n, r, c) => finders(n).some(([r0, c0]) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7);

    const svg = (m) => {
      const size = m.n + PAD * 2;
      let dots = "";
      for (let r = 0; r < m.n; r++) {
        for (let c = 0; c < m.n; c++) {
          if (m.dark(r, c) && !inFinder(m.n, r, c)) {
            dots += `<circle cx="${c + PAD + 0.5}" cy="${r + PAD + 0.5}" r="0.44"/>`;
          }
        }
      }
      const eyes = finders(m.n).map(([r0, c0]) => {
        const x = c0 + PAD, y = r0 + PAD;
        return `<rect x="${x}" y="${y}" width="7" height="7" rx="2.2" fill="${DARK}"/>` +
               `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="1.5" fill="${LIGHT}"/>` +
               `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${DARK}"/>`;
      }).join("");
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code for ${m.text}">` +
             `<rect width="${size}" height="${size}" fill="${LIGHT}"/><g fill="${DARK}">${dots}</g>${eyes}</svg>`;
    };

    const png = (m, px = 1024) => {
      const size = m.n + PAD * 2;
      const s = px / size;
      const cv = document.createElement("canvas");
      cv.width = cv.height = px;
      const ctx = cv.getContext("2d");
      const rr = (x, y, w, h, r) => {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x * s, y * s, w * s, h * s, r * s);
        else ctx.rect(x * s, y * s, w * s, h * s);
        ctx.fill();
      };
      ctx.fillStyle = LIGHT;
      ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = DARK;
      for (let r = 0; r < m.n; r++) {
        for (let c = 0; c < m.n; c++) {
          if (m.dark(r, c) && !inFinder(m.n, r, c)) {
            ctx.beginPath();
            ctx.arc((c + PAD + 0.5) * s, (r + PAD + 0.5) * s, 0.44 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      finders(m.n).forEach(([r0, c0]) => {
        const x = c0 + PAD, y = r0 + PAD;
        ctx.fillStyle = DARK;  rr(x, y, 7, 7, 2.2);
        ctx.fillStyle = LIGHT; rr(x + 1, y + 1, 5, 5, 1.5);
        ctx.fillStyle = DARK;  rr(x + 2, y + 2, 3, 3, 0.9);
      });
      return cv;
    };

    const render = () => {
      const url = pageUrl();
      $$("[data-qr-url]").forEach((el) => (el.textContent = url.replace(/^https?:\/\//, "")));
      matrix = build(url);
      const markup = matrix
        ? svg(matrix)
        : `<span class="qr-fallback">QR unavailable offline</span>`;
      $("#qr-inline").innerHTML = markup;
      $("#qr-big").innerHTML = markup;
    };

    const download = () => {
      if (!matrix) return showToast("QR unavailable offline");
      png(matrix).toBlob((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "phravin-qr.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
    };

    return { render, download };
  })();

  QR.render();

  const dialog = $("#qr-dialog");
  const openQR = () => (dialog.showModal ? dialog.showModal() : dialog.setAttribute("open", ""));
  const closeQR = () => (dialog.close ? dialog.close() : dialog.removeAttribute("open"));
  $("#qr-btn").addEventListener("click", openQR);
  $("#qr-inline").addEventListener("click", openQR);
  $("#qr-close").addEventListener("click", closeQR);
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeQR(); });
  $$("[data-qr-download]").forEach((b) => b.addEventListener("click", QR.download));

  /* =========================================================
     Stipple sky — fractal clouds, blue-noise dithered
     ========================================================= */
  const Sky = (() => {
    const canvas = $("#sky");
    const starsEl = $("#stars");
    const ctx = canvas.getContext("2d");
    const seed = (Math.random() * 0x7fffffff) | 0;

    // --- noise ---
    const hash = (x, y) => {
      let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
    const vnoise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const fbm = (x, y, oct) => {
      let s = 0, a = 0.5, n = 0;
      for (let i = 0; i < oct; i++) {
        s += a * vnoise(x, y);
        n += a;
        x = x * 2.03 + 17.1;
        y = y * 2.03 + 9.7;
        a *= 0.5;
      }
      return s / n;
    };
    const smooth = (e0, e1, x) => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    // Blue-noise threshold map (void-and-cluster), built once, tiled 64×64
    const BN = 64;
    let blue = null;
    const makeBlueNoise = () => {
      const N = BN, NN = N * N, R = 6, sig2 = 2 * 1.6 * 1.6;
      const ker = [];
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) ker.push(dx, dy, Math.exp(-(dx * dx + dy * dy) / sig2));
      const bits = new Uint8Array(NN), energy = new Float32Array(NN);
      const apply = (i, sign) => {
        const x = i % N, y = (i / N) | 0;
        for (let k = 0; k < ker.length; k += 3) {
          energy[((y + ker[k + 1] + N) % N) * N + ((x + ker[k] + N) % N)] += sign * ker[k + 2];
        }
      };
      const tightest = () => { let b = -1, bi = 0; for (let i = 0; i < NN; i++) if (bits[i] && energy[i] > b) { b = energy[i]; bi = i; } return bi; };
      const voidest = () => { let b = Infinity, bi = 0; for (let i = 0; i < NN; i++) if (!bits[i] && energy[i] < b) { b = energy[i]; bi = i; } return bi; };

      let s = 1234567;
      const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
      const ones = Math.floor(NN * 0.1);
      for (let n = 0; n < ones; ) { const i = (rnd() * NN) | 0; if (!bits[i]) { bits[i] = 1; apply(i, 1); n++; } }

      // Relax the initial pattern into an even distribution
      for (let it = 0; it < NN; it++) {
        const t = tightest(); bits[t] = 0; apply(t, -1);
        const v = voidest();
        bits[v] = 1; apply(v, 1);
        if (v === t) break;
      }
      const protoBits = bits.slice(), protoEnergy = energy.slice();
      const rank = new Float32Array(NN);
      for (let r = ones - 1; r >= 0; r--) { const t = tightest(); bits[t] = 0; apply(t, -1); rank[t] = r; }
      bits.set(protoBits); energy.set(protoEnergy);
      for (let r = ones; r < NN; r++) { const v = voidest(); bits[v] = 1; apply(v, 1); rank[v] = r; }
      for (let i = 0; i < NN; i++) rank[i] = (rank[i] + 0.5) / NN;
      return rank;
    };

    // --- state ---
    let st = null;   // { W, H, cssDot, G, CW, CH, field }
    let job = 0;
    let lastW = 0, lastH = 0;

    const calmRects = () =>
      $$("[data-calm]").map((el) => {
        const r = el.getBoundingClientRect();
        return { x0: r.left + scrollX, y0: r.top + scrollY, x1: r.right + scrollX, y1: r.bottom + scrollY };
      });

    const build = () => {
      const id = ++job;

      // Collapse first so our own height doesn't inflate the measurement
      canvas.style.height = starsEl.style.height = "0px";
      const docW = root.clientWidth;
      const docH = Math.max(root.scrollHeight, innerHeight);
      lastW = docW; lastH = docH;

      const dpr = window.devicePixelRatio || 1;
      const devDot = Math.max(1, Math.round(dpr));
      const cssDot = devDot / dpr;                  // one dither dot, in CSS px
      const W = Math.ceil(docW / cssDot);
      const H = Math.ceil(docH / cssDot);
      const G = Math.max(2, Math.round(3 / cssDot)); // density sampled every G dots
      const CW = Math.ceil(W / G) + 2, CH = Math.ceil(H / G) + 2;
      const field = new Float32Array(CW * CH);
      const rects = calmRects();
      const unit = 1 / 620;                         // noise scale (CSS px)
      const feather = 110;
      if (!blue) blue = makeBlueNoise();

      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${W * cssDot}px`;
      canvas.style.height = `${H * cssDot}px`;
      starsEl.style.height = `${docH}px`;

      st = { W, H, cssDot, G, CW, CH, field };
      placeStars(docW, docH, rects);

      let row = 0;
      const step = () => {
        if (id !== job) return;                      // superseded by a resize
        const t0 = performance.now();
        while (row < CH && performance.now() - t0 < 10) {
          const py = row * G * cssDot;
          for (let col = 0; col < CW; col++) {
            const px = col * G * cssDot;
            const x = px * unit, y = py * unit;

            // Domain-warped fbm → wispy cloud density
            const qx = fbm(x + 1.3, y + 4.1, 4);
            const qy = fbm(x + 7.7, y + 2.9, 4);
            let d = fbm(x + 1.4 * qx, y + 1.4 * qy, 7);
            d = Math.pow(smooth(0.36, 0.8, d), 1.25);

            // A soft diagonal drift of cloud from top-right towards bottom-left
            const u = px / docW + py / Math.max(docH, innerHeight * 1.1);
            const band = Math.max(0.05, 1 - smooth(0.0, 0.8, Math.abs(u - 1.0)));

            // Thin out behind text so it stays readable
            let calm = 1;
            for (let k = 0; k < rects.length; k++) {
              const r = rects[k];
              const dx = Math.max(r.x0 - px, 0, px - r.x1);
              const dy = Math.max(r.y0 - py, 0, py - r.y1);
              const c = smooth(0, feather, Math.hypot(dx, dy));
              if (c < calm) calm = c;
            }

            field[row * CW + col] = d * band * calm;
          }
          row++;
        }
        if (row < CH) requestAnimationFrame(step);
        else { paint(); canvas.classList.add("ready"); }
      };
      requestAnimationFrame(step);
    };

    const paint = () => {
      if (!st) return;
      const { W, H, G, CW, field } = st;
      const light = root.getAttribute("data-theme") === "light";
      const k = light ? 0.4 : 0.42;                 // overall cloud strength
      const [r, g, b] = light ? [17, 17, 16] : [242, 242, 239];
      const ink = ((235 << 24) | (b << 16) | (g << 8) | r) >>> 0;   // RGBA, little-endian
      const img = ctx.createImageData(W, H);
      const buf = new Uint32Array(img.data.buffer);

      for (let y = 0; y < H; y++) {
        const fy = y / G, cy = fy | 0, ty = fy - cy;
        const rowA = cy * CW, rowB = rowA + CW;
        for (let x = 0; x < W; x++) {
          const fx = x / G, cx = fx | 0, tx = fx - cx;
          const a = field[rowA + cx], b2 = field[rowA + cx + 1];
          const c = field[rowB + cx], d = field[rowB + cx + 1];
          const v = k * ((a + (b2 - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty);
          if (v > blue[(y % BN) * BN + (x % BN)] || hash(x, y) > 0.99985) buf[y * W + x] = ink;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    const placeStars = (docW, docH, rects) => {
      starsEl.innerHTML = "";
      const count = Math.max(6, Math.min(20, Math.round((docW * docH) / 120000)));
      const avoid = [...rects, ...[".name", ".portrait", ".topbar"].map((s) => $(s)).filter(Boolean).map((el) => {
        const r = el.getBoundingClientRect();
        return { x0: r.left + scrollX, y0: r.top + scrollY, x1: r.right + scrollX, y1: r.bottom + scrollY };
      })];
      const blocked = (x, y) => avoid.some((r) => x > r.x0 - 28 && x < r.x1 + 28 && y > r.y0 - 28 && y < r.y1 + 28);

      let placed = 0, tries = 0;
      while (placed < count && tries++ < 400) {
        const x = 16 + Math.random() * (docW - 32);
        const y = 16 + Math.random() * (docH - 32);
        if (blocked(x, y)) continue;
        const big = Math.random() < 0.18;
        const s = big ? 20 + Math.random() * 12 : 7 + Math.random() * 9;
        const el = document.createElement("span");
        el.className = "star";
        el.style.cssText =
          `left:${x}px;top:${y}px;--s:${s.toFixed(1)}px;` +
          `--d:${(3 + Math.random() * 4).toFixed(2)}s;--delay:${(-Math.random() * 6).toFixed(2)}s`;
        el.innerHTML = '<svg><use href="#i-spark"/></svg>';
        starsEl.appendChild(el);
        placed++;
      }
    };

    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        // Ignore the small height jitter from mobile browser toolbars
        const w = root.clientWidth;
        const h = Math.max(root.scrollHeight, innerHeight);
        if (w !== lastW || Math.abs(h - lastH) > 160) build();
      }, 250);
    };

    return {
      start() {
        const go = () => build();
        (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() =>
          setTimeout(go, reduceMotion ? 0 : 1800)  // let the entrance settle so text rects are final
        );
        addEventListener("resize", onResize);
      },
      paint,
      blueNoise: () => (blue || (blue = makeBlueNoise())),
      BN,
    };
  })();

  /* =========================================================
     Portrait — your photo, re-drawn with the same blue-noise
     stipple as the sky. Hover (or tap) to develop the real photo.
     ========================================================= */
  const Portrait = (() => {
    const fig = $("#portrait");
    const img = $("#photo");
    const canvas = $("#portrait-dots");
    if (!fig || !img || !canvas) return { paint() {} };
    const ctx = canvas.getContext("2d");
    let lum = null, N = 0, lastSize = 0;

    const smooth = (e0, e1, x) => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    // Read the photo once at the current size → normalised luminance grid
    const sample = () => {
      const size = fig.clientWidth;
      if (!size) return false;
      const dpr = window.devicePixelRatio || 1;
      const cssDot = Math.max(1, Math.round(dpr)) / dpr;
      N = Math.round(size / cssDot);
      lastSize = size;

      const off = document.createElement("canvas");
      off.width = off.height = N;
      const o = off.getContext("2d", { willReadFrequently: true });
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      o.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N);
      const px = o.getImageData(0, 0, N, N).data;   // throws if the canvas is tainted

      lum = new Float32Array(N * N);
      const hist = new Uint32Array(256);
      for (let i = 0, j = 0; i < lum.length; i++, j += 4) {
        const l = (0.2126 * px[j] + 0.7152 * px[j + 1] + 0.0722 * px[j + 2]) | 0;
        lum[i] = l;
        hist[l]++;
      }
      // Auto-levels: stretch between the 2nd and 98th percentile
      const pct = (p) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= lum.length * p) return v; } return 255; };
      const lo = pct(0.02), hi = Math.max(lo + 1, pct(0.98));
      for (let i = 0; i < lum.length; i++) lum[i] = smooth(lo, hi, lum[i]);
      return true;
    };

    const paint = () => {
      if (!lum) return;
      const blue = Sky.blueNoise(), BN = Sky.BN;
      const light = root.getAttribute("data-theme") === "light";
      const [r, g, b] = light ? [17, 17, 16] : [242, 242, 239];
      const ink = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      canvas.width = canvas.height = N;
      const out = ctx.createImageData(N, N);
      const buf = new Uint32Array(out.data.buffer);
      const c = (N - 1) / 2;

      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const i = y * N + x;
          // Soft circular vignette so the portrait melts into the page
          const rr = Math.hypot(x - c, y - c) / (N / 2);
          const mask = 1 - smooth(0.55, 1.0, rr);
          if (!mask) continue;
          // Dark theme: light = ink. Light theme: dark = ink.
          const tone = light ? 1 - lum[i] : lum[i];
          if (tone * mask * 0.94 > blue[(y % BN) * BN + (x % BN)]) buf[i] = ink;
        }
      }
      ctx.putImageData(out, 0, 0);
    };

    const render = () => {
      try {
        if (!sample()) return;
        paint();
        fig.classList.add("dithered");
      } catch (e) {
        fig.classList.add("plain");   // e.g. opened via file:// — just show the photo
      }
    };

    const ready = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(render);
    if (img.complete && img.naturalWidth) ready();
    else if (img.complete) fig.classList.add("no-photo");
    else {
      img.addEventListener("load", ready, { once: true });
      img.addEventListener("error", () => fig.classList.add("no-photo"), { once: true });
    }

    // Tap / click to develop the real photo (hover does it on desktop)
    fig.addEventListener("click", () => fig.classList.toggle("developed"));

    let t;
    addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => { if (lum && fig.clientWidth !== lastSize) render(); }, 200);
    });

    return { paint };
  })();

  Sky.start();
})();
