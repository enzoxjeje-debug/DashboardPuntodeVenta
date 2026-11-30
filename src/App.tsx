import { useEffect, useState } from "react";
import GlassyDashboard from "@/components/ui/glassy-dashboard";

function useWorkspaceTheme() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const preferred = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      if (html.classList.contains("dark") || html.dataset.theme === "dark") setDark(true);
      else if (html.classList.contains("light") || html.dataset.theme === "light") setDark(false);
      else setDark(preferred.matches);
    };
    const changes = new MutationObserver(update);
    changes.observe(html, { attributes: true, attributeFilter: ["class", "data-theme"] });
    preferred.addEventListener("change", update);
    update();
    return () => {
      changes.disconnect();
      preferred.removeEventListener("change", update);
    };
  }, []);

  return dark;
}

export default function App() {
  const dark = useWorkspaceTheme();
  return <GlassyDashboard workspaceName="NEXO" panelFrost={12} initialTheme={dark ? "dark" : "light"} />;
}
