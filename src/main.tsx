import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FieldGuide } from "./FieldGuide";
import "./styles.css";

const root = document.getElementById("root");

if (!root) throw new Error("Application root is unavailable.");

createRoot(root).render(
  <StrictMode>
    <FieldGuide />
  </StrictMode>,
);
