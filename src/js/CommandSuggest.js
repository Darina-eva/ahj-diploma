import { escapeHtml } from "./render";

const PREFIX = "@chaos:";

export default class CommandSuggest {
  constructor(input, container, onSelect) {
    this.input = input;
    this.onSelect = onSelect;
    this.commands = [];
    this.items = [];
    this.active = 0;
    this.list = document.createElement("ul");
    this.list.className = "suggest hidden";
    container.append(this.list);

    input.addEventListener("input", () => this.update());
    input.addEventListener("focus", () => this.update());
    input.addEventListener("blur", () => this.hide());
    input.addEventListener("keydown", (e) => this.onKeyDown(e));
    this.list.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const item = e.target.closest("[data-index]");
      if (item) this.select(Number(item.dataset.index));
    });
  }

  setCommands(commands) {
    this.commands = commands;
    this.update();
  }

  static isCommand(value) {
    return value.toLowerCase().startsWith(PREFIX);
  }

  match(value) {
    const lower = value.toLowerCase();
    if (!lower.startsWith("@")) return [];
    if (PREFIX.startsWith(lower) && lower.length < PREFIX.length) {
      return this.commands.map((c) => ({ ...c, marked: lower.length }));
    }
    if (!lower.startsWith(PREFIX)) return [];
    const typed = lower.slice(PREFIX.length).trimStart();
    const found = this.commands.filter((c) => c.name.startsWith(typed));
    if (found.length === 1 && found[0].name === typed.trim()) return [];
    const marked = typed ? PREFIX.length + 1 + typed.length : PREFIX.length;
    return found.map((c) => ({ ...c, marked }));
  }

  update() {
    const value = this.input.value;
    this.input.classList.toggle(
      "composer-input-command",
      CommandSuggest.isCommand(value),
    );
    this.items = this.match(value);
    if (!this.items.length) {
      this.hide();
      return;
    }
    this.active = Math.min(this.active, this.items.length - 1);
    this.render();
    this.list.classList.remove("hidden");
  }

  render() {
    this.list.innerHTML = this.items
      .map((c, i) => {
        const full = `${PREFIX} ${c.name}`;
        return `<li class="suggest-item${i === this.active ? " active" : ""}" data-index="${i}">
          <span class="suggest-command"><mark>${escapeHtml(full.slice(0, c.marked))}</mark>${escapeHtml(full.slice(c.marked))}</span>
          <span class="suggest-description">${escapeHtml(c.description)}</span>
        </li>`;
      })
      .join("");
  }

  isOpen() {
    return !this.list.classList.contains("hidden");
  }

  hide() {
    this.list.classList.add("hidden");
    this.active = 0;
  }

  onKeyDown(e) {
    if (!this.isOpen()) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      this.active =
        (this.active + step + this.items.length) % this.items.length;
      this.render();
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      this.select(this.active);
    } else if (e.key === "Escape") {
      this.hide();
    }
  }

  select(index) {
    const command = this.items[index];
    if (!command) return;
    this.input.value = `${PREFIX} ${command.name}`;
    this.hide();
    this.input.classList.add("composer-input-command");
    this.input.focus();
    if (this.onSelect) this.onSelect(command);
  }
}
