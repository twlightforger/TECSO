import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { installMockApi } from "./demo/mockApi";
import "./index.css";

installMockApi();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
