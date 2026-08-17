import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { fetchImageSettings } from "./hooks/useImageSettings";
import { prefetchAllRoutes } from "./lib/prefetchAll";

// Warm the settings cache so upload compressors have the admin values.
fetchImageSettings().catch(() => {});

createRoot(document.getElementById("root")!).render(<App />);

// Once the first page is interactive, pull every other page's code into the
// browser cache so route switches are instant and never re-load from scratch.
if (document.readyState === "complete") prefetchAllRoutes();
else window.addEventListener("load", prefetchAllRoutes, { once: true });
