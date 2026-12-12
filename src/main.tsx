import "@fontsource-variable/big-shoulders/wght.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { App } from "./App";
import { Quick } from "./ui/Quick";

const quick = isTauri() && getCurrentWindow().label === "quick";

createRoot(document.getElementById("root")!).render(quick ? <Quick /> : <App />);
