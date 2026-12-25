import "./navigation";
const host = document.getElementById("site-header");
if (
  import.meta.env.PROD &&
  host.dataset.worker &&
  "serviceWorker" in navigator
) {
  const updates = document.querySelector("#updates");
  // Only the tab that accepts an update should reload. Other tabs may have drafts.
  let accepted = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (accepted) location.reload();
  });
  navigator.serviceWorker
    .register(host.dataset.worker)
    .then((reg) => {
      function offer() {
        if (!updates || !reg.waiting || !navigator.serviceWorker.controller)
          return;
        updates.hidden = false;
        updates.querySelector("button").onclick = () => {
          if (!reg.waiting) return location.reload();
          accepted = true;
          reg.waiting.postMessage("activate");
        };
      }
      function watch() {
        reg.installing?.addEventListener("statechange", offer);
      }
      reg.addEventListener("updatefound", watch);
      watch();
      offer();
    })
    .catch(console.warn);
}
