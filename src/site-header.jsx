import { createRoot } from "react-dom/client";
import Header from "./components/Header";

const host = document.getElementById("site-header");
createRoot(host).render(<Header />);

if (import.meta.env.PROD && host.dataset.worker && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(host.dataset.worker).catch(console.warn);
}
