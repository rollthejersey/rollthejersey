import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { fetchImageSettings } from "./hooks/useImageSettings";
import { prefetchAllRoutes } from "./lib/prefetchAll";
import { registerServiceWorker } from "./lib/registerServiceWorker";

// Warm the settings cache so upload compressors have the admin values.
fetchImageSettings().catch(() => {});

createRoot(document.getElementById("root")!).render(<App />);

// Once the first page is interactive, warm the hot pages and install the
// offline cache so refreshes and page switches paint instantly.
const onReady = () => {
  prefetchAllRoutes();
  registerServiceWorker();
};

if (document.readyState === "complete") onReady();
else window.addEventListener("load", onReady, { once: true });
