const KEY = "chaos-theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

const ICONS = {
  dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>',
  light:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>',
};

function readStored() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function store(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    return;
  }
}

function current() {
  return (
    document.documentElement.dataset.theme || (media.matches ? "dark" : "light")
  );
}

export function applyStoredTheme() {
  const stored = readStored();
  if (stored === "light" || stored === "dark") {
    document.documentElement.dataset.theme = stored;
  }
}

export function initThemeToggle(button) {
  const render = () => {
    const theme = current();
    button.innerHTML = ICONS[theme];
    button.title =
      theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
  };
  button.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store(next);
    render();
  });
  media.addEventListener("change", render);
  render();
}
