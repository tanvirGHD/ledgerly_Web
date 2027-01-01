import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Dark is the default theme; the toggle persists the visitor's choice.
document.documentElement.dataset.theme = localStorage.getItem("ledgerly_theme_v3") || "dark";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
