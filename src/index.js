import React, { useEffect, useMemo, useState } from "react";
import ReactDOM from "react-dom";
import "./styles/tokens.css";
import "./styles/base.css";
import App from "./App";
import ColorModeContext from "./ColorModeContext";

function Root() {
  const [mode, setMode] = useState(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  const colorMode = useMemo(
    () => ({ mode, toggleColorMode: () => {
      const next = mode === "dark" ? "light" : "dark";
      setMode(next);
      try { localStorage.setItem("color-theme", next); } catch (error) { /* storage can be blocked */ }
    } }),
    [mode]
  );
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);
  return (
    <ColorModeContext.Provider value={colorMode}>
      <App />
    </ColorModeContext.Provider>
  );
}

ReactDOM.render(<React.StrictMode><Root /></React.StrictMode>, document.getElementById("root"));
