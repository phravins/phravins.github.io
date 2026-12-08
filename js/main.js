/* =========================================================
   Phravin · Links — interactions
   ========================================================= */
(() => {
  "use strict";

  /* ✏️ Settings ------------------------------------------------ */

  // The address the QR code points to. Set this to your live URL once
  // deployed (e.g. "https://phravins.github.io/"). Empty = the current page URL.
  const SITE_URL = "https://phravin.in/";

  /* ------------------------------------------------------------ */

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Photo fallback ---------- */
  const photo = $("#photo");
  if (photo) {
    const noPhoto = () => $("#avatar").classList.add("no-photo");
    photo.addEventListener("error", noPhoto);
    if (photo.complete && photo.naturalWidth === 0) noPhoto();
  }

  /* ---------- Entrance ---------- */
  if (!reduceMotion) {
    [".avatar", ".name", ".bio", ".page > section:nth-of-type(1)",
     ".page > section:nth-of-type(2)", ".page > section:nth-of-type(3)", ".footer"]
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

  /* ---------- Share ---------- */
  const pageUrl = () => SITE_URL || location.href.split("#")[0];

  $("#share-btn").addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: pageUrl() }); return; }
      catch (err) { if (err && err.name === "AbortError") return; }
    }
    showToast((await copyText(pageUrl())) ? "Link copied" : "Copy the URL from the address bar");
  });

  /* ---------- Email (assembled here to deter scrapers) ---------- */
  $$("a[data-user]").forEach((a) => {
    const addr = `${a.dataset.user}@${a.dataset.domain}`;
    a.href = `mailto:${addr}`;
    const label = $("[data-addr]", a);
    if (label) label.textContent = addr;

    const btn = a.parentElement.querySelector("[data-copy]");
    if (btn) {
      const icon = $("use", btn);
      btn.setAttribute("aria-label", `Copy ${addr}`);
      btn.addEventListener("click", async () => {
        const ok = await copyText(addr);
        showToast(ok ? `${addr} copied` : addr);
        if (!ok) return;
        icon.setAttribute("href", "#i-check");
        btn.classList.add("done");
        setTimeout(() => { icon.setAttribute("href", "#i-copy"); btn.classList.remove("done"); }, 1600);
      });
    }
  });

  /* =========================================================
     QR code
     ========================================================= */
  const QR = (() => {
    const PAD = 2;          // quiet zone in modules (the tile adds padding too)
    const LIGHT = "#ffffff";
    const DARK = "#141413";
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
      const quiet = PAD + 2;
      const size = m.n + quiet * 2;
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
            ctx.arc((c + quiet + 0.5) * s, (r + quiet + 0.5) * s, 0.44 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      finders(m.n).forEach(([r0, c0]) => {
        const x = c0 + quiet, y = r0 + quiet;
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

  /* ---------- Flip: QR <-> social logos ---------- */
  const flip = $("#flip");
  $("#flip-btn").addEventListener("click", (e) => {
    const flipped = flip.classList.toggle("flipped");
    $(".front", flip).inert = flipped;
    $(".back", flip).inert = !flipped;
    e.currentTarget.textContent = flipped ? "Back to QR" : "Show social logos";
    $("#scan-note").textContent = flipped ? "Tap a logo to open my profile" : "Scan to open this page on your phone";
  });

  const dialog = $("#qr-dialog");
  const openQR = () => (dialog.showModal ? dialog.showModal() : dialog.setAttribute("open", ""));
  const closeQR = () => (dialog.close ? dialog.close() : dialog.removeAttribute("open"));
  $("#qr-btn").addEventListener("click", openQR);
  $("#qr-inline").addEventListener("click", openQR);
  $("#qr-close").addEventListener("click", closeQR);
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeQR(); });
  $$("[data-qr-download]").forEach((b) => b.addEventListener("click", QR.download));
})();
