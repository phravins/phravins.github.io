(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (t) => {
    root.dataset.theme = t;
    if (meta) meta.content = t === "light" ? "#ffffff" : "#000000";
  };
  apply(root.dataset.theme || "dark");
  document.getElementById("theme-btn").addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.classList.add("theming");
    apply(next);
    setTimeout(() => root.classList.remove("theming"), 400);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();
