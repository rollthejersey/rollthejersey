import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { fetchImageSettings } from "./hooks/useImageSettings";

// Warm the settings cache so upload compressors have the admin values.
fetchImageSettings().catch(() => {});

createRoot(document.getElementById("root")!).render(<App />);
