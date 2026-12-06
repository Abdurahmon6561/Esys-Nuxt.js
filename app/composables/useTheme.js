// Site theme (dark brand default / light). The initial value is applied before
// first paint by the inline script in nuxt.config (app.head), which reads the
// same storage key; this composable only mirrors and switches it on the client.
const STORAGE_KEY = "esys-theme";
const SWITCH_CLASS = "theme-switching";

export const THEME_EVENT = "esys-theme-change";

function readDomTheme() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.add(SWITCH_CLASS);
  root.setAttribute("data-theme", theme);
  root.style.background = theme === "light" ? "#f3f5f9" : "#05051a";
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode: the choice lasts for this page view only.
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
  window.setTimeout(() => root.classList.remove(SWITCH_CLASS), 400);
}

export function useTheme() {
  // SSR renders "dark"; the real value is read once mounted. UI that depends
  // on it should style through html[data-theme] so markup never mismatches.
  const theme = useState("site-theme", () => "dark");

  onMounted(() => {
    theme.value = readDomTheme();
  });

  function setTheme(next) {
    if (next !== "light" && next !== "dark") return;
    theme.value = next;
    applyTheme(next);
  }

  function toggleTheme() {
    setTheme(readDomTheme() === "light" ? "dark" : "light");
  }

  return { theme, setTheme, toggleTheme };
}

// For canvas/WebGL scenes that cannot read CSS variables per frame.
export function currentTheme() {
  if (typeof document === "undefined") return "dark";
  return readDomTheme();
}
