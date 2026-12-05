import "./css/style.css";
import Organizer from "./js/Organizer";
import { applyStoredTheme, initThemeToggle } from "./js/theme";

applyStoredTheme();

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle(document.querySelector('[data-id="theme-button"]'));
  new Organizer(document.querySelector(".app")).init();
});
