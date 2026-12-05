import api from "./api";
import { WS_URL } from "./config";
import { createMessageElement, previewText } from "./render";
import CommandSuggest from "./CommandSuggest";

export default class Organizer {
  constructor(root) {
    this.root = root;
    this.oldestId = null;
    this.hasMore = true;
    this.loading = false;
    this.pinned = null;
    this.dragCounter = 0;
    this.historyIndex = -1;
    this.el = {};
    root.querySelectorAll("[data-id]").forEach((node) => {
      this.el[node.dataset.id] = node;
    });
  }

  init() {
    this.suggest = new CommandSuggest(this.el["text-input"], this.el.composer);
    this.safe(
      api.commands().then((commands) => this.suggest.setCommands(commands)),
    );
    this.bindEvents();
    this.connect();
    this.loadPinned();
    this.loadMore(true);
  }

  bindEvents() {
    const { el } = this;
    el.composer.addEventListener("submit", (e) => this.onSubmit(e));
    el["text-input"].addEventListener("keydown", (e) => this.onHistoryKey(e));
    el["text-input"].addEventListener("input", () => {
      this.historyIndex = -1;
    });
    el.attach.addEventListener("click", () => el["file-input"].click());
    el["file-input"].addEventListener("change", () => {
      this.upload(el["file-input"].files);
      el["file-input"].value = "";
    });
    el.geo.addEventListener("click", () => this.sendGeo());
    el.feed.addEventListener("scroll", () => this.onScroll());
    el.messages.addEventListener("click", (e) => this.onAction(e));
    el.unpin.addEventListener("click", () => this.safe(api.unpin()));
    el["search-form"].addEventListener("submit", (e) => {
      e.preventDefault();
      this.search(el["search-input"].value);
    });
    el["search-input"].addEventListener("search", () => {
      if (!el["search-input"].value) this.closePanel();
    });
    el["favorites-button"].addEventListener("click", () =>
      this.showFavorites(),
    );
    el["panel-close"].addEventListener("click", () => this.closePanel());
    el["pinned-text"].addEventListener("click", () => this.scrollToPinned());

    el.chat.addEventListener("dragenter", (e) => {
      e.preventDefault();
      this.dragCounter += 1;
      el["drop-zone"].classList.remove("hidden");
    });
    el.chat.addEventListener("dragleave", () => {
      this.dragCounter -= 1;
      if (this.dragCounter <= 0) this.hideDropZone();
    });
    el.chat.addEventListener("dragover", (e) => e.preventDefault());
    el.chat.addEventListener("drop", (e) => {
      e.preventDefault();
      this.hideDropZone();
      if (e.dataTransfer.files.length) this.upload(e.dataTransfer.files);
    });
  }

  hideDropZone() {
    this.dragCounter = 0;
    this.el["drop-zone"].classList.add("hidden");
  }

  connect() {
    this.ws = new WebSocket(WS_URL);
    this.ws.addEventListener("open", () => this.setStatus("онлайн"));
    this.ws.addEventListener("close", () => {
      this.setStatus("нет соединения с сервером");
      setTimeout(() => this.connect(), 3000);
    });
    this.ws.addEventListener("message", (e) => {
      const { event, data } = JSON.parse(e.data);
      if (event === "message") this.addMessage(data, true);
      if (event === "update") this.updateMessage(data);
      if (event === "pin") this.setPinned(data);
    });
  }

  setStatus(text) {
    this.el.status.textContent = text;
  }

  safe(promise) {
    return promise.catch((error) => this.setStatus(error.message));
  }

  async loadMore(initial = false) {
    if (this.loading || !this.hasMore) return;
    this.loading = true;
    this.el.loader.classList.remove("hidden");
    try {
      const { messages, hasMore } = await api.load(this.oldestId);
      this.hasMore = hasMore;
      if (messages.length) this.oldestId = messages[0].id;
      const { feed } = this.el;
      const previousHeight = feed.scrollHeight;
      const elements = messages
        .filter((m) => !this.findElement(m.id))
        .map((m) => createMessageElement(m));
      this.el.messages.prepend(...elements);
      if (initial) {
        this.scrollToBottom();
      } else {
        feed.scrollTop += feed.scrollHeight - previousHeight;
        elements.forEach((element) => this.keepPositionOnResize(element));
      }
    } catch (error) {
      this.setStatus(error.message);
    } finally {
      this.loading = false;
      this.el.loader.classList.add("hidden");
    }
    if (
      this.hasMore &&
      this.el.feed.scrollHeight <= this.el.feed.clientHeight
    ) {
      this.loadMore(initial);
    }
  }

  keepPositionOnResize(element) {
    const { feed } = this.el;
    let height = element.offsetHeight;
    element.querySelectorAll("img, video").forEach((media) => {
      media.addEventListener(
        media.tagName === "IMG" ? "load" : "loadedmetadata",
        () => {
          const delta = element.offsetHeight - height;
          height = element.offsetHeight;
          const above =
            element.getBoundingClientRect().top <
            feed.getBoundingClientRect().top;
          if (delta && above) feed.scrollTop += delta;
        },
        { once: true },
      );
    });
  }

  onScroll() {
    if (this.el.feed.scrollTop < 40) this.loadMore();
  }

  findElement(id) {
    return this.el.messages.querySelector(`[data-id="${id}"]`);
  }

  addMessage(message, scroll) {
    if (this.findElement(message.id)) return;
    if (!this.oldestId) this.oldestId = message.id;
    this.el.messages.append(createMessageElement(message));
    if (scroll) this.scrollToBottom();
  }

  updateMessage(message) {
    this.root
      .querySelectorAll(`[data-id="${message.id}"] .action-favorite`)
      .forEach((button) => {
        button.classList.toggle("active", message.favorite);
      });
  }

  scrollToBottom() {
    const { feed } = this.el;
    feed.scrollTop = feed.scrollHeight;
    feed.querySelectorAll("img, video").forEach((media) => {
      media.addEventListener(
        media.tagName === "IMG" ? "load" : "loadedmetadata",
        () => {
          feed.scrollTop = feed.scrollHeight;
        },
        { once: true },
      );
    });
  }

  onSubmit(e) {
    e.preventDefault();
    const input = this.el["text-input"];
    const text = input.value.trim();
    if (!text) return;
    this.setInput("");
    this.safe(api.send(text).then((message) => this.addMessage(message, true)));
  }

  upload(files) {
    if (!files || !files.length) return;
    this.setStatus("загрузка файлов…");
    this.safe(
      api.upload(files).then((messages) => {
        messages.forEach((m) => this.addMessage(m, true));
        this.setStatus("онлайн");
      }),
    );
  }

  sendGeo() {
    if (!navigator.geolocation) {
      this.setStatus("геолокация не поддерживается браузером");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.safe(
          api
            .sendGeo(coords.latitude, coords.longitude)
            .then((message) => this.addMessage(message, true)),
        );
      },
      () => this.setStatus("не удалось получить геолокацию"),
    );
  }

  setInput(text) {
    const input = this.el["text-input"];
    input.value = text;
    if (!text) this.historyIndex = -1;
    this.suggest.update();
    input.focus();
    input.setSelectionRange(text.length, text.length);
  }

  sentTexts() {
    return [
      ...this.el.messages.querySelectorAll(
        '.message-own[data-type="text"] .text',
      ),
    ]
      .map((node) => node.textContent)
      .reverse();
  }

  onHistoryKey(e) {
    if (e.defaultPrevented || this.suggest.isOpen()) return;
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    const input = this.el["text-input"];
    if (this.historyIndex === -1 && (e.key === "ArrowDown" || input.value)) {
      return;
    }
    const texts = this.sentTexts();
    const index =
      e.key === "ArrowUp"
        ? Math.min(this.historyIndex + 1, texts.length - 1)
        : this.historyIndex - 1;
    if (index < 0 && e.key === "ArrowUp") return;
    e.preventDefault();
    const text = index < 0 ? "" : texts[index];
    this.setInput(text);
    this.historyIndex = index;
  }

  onAction(e) {
    const command = e.target.closest(".command");
    if (command) {
      this.setInput(command.textContent);
      return;
    }
    const button = e.target.closest("[data-action]");
    if (!button) return;
    const { id } = button.closest(".message").dataset;
    if (button.dataset.action === "pin") this.safe(api.pin(id));
    if (button.dataset.action === "favorite") {
      this.safe(api.toggleFavorite(id).then((m) => this.updateMessage(m)));
    }
  }

  async loadPinned() {
    try {
      const { message } = await api.pinned();
      this.setPinned(message);
    } catch (error) {
      this.setStatus(error.message);
    }
  }

  setPinned(message) {
    this.pinned = message;
    this.el.pinned.classList.toggle("hidden", !message);
    const { feed } = this.el;
    const { scrollTop, scrollHeight } = feed;
    feed.classList.toggle("feed-pinned", !!message);
    feed.scrollTop = scrollTop + feed.scrollHeight - scrollHeight;
    this.el["pinned-text"].textContent = message ? previewText(message) : "";
  }

  scrollToPinned() {
    if (!this.pinned) return;
    const element = this.findElement(this.pinned.id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("highlight");
      setTimeout(() => element.classList.remove("highlight"), 1500);
    }
  }

  async search(query) {
    if (!query.trim()) {
      this.closePanel();
      return;
    }
    try {
      const results = await api.search(query);
      this.openPanel(`Поиск: «${query.trim()}»`, results);
    } catch (error) {
      this.setStatus(error.message);
    }
  }

  async showFavorites() {
    try {
      this.openPanel("Избранное", await api.favorites());
    } catch (error) {
      this.setStatus(error.message);
    }
  }

  openPanel(title, messages) {
    const body = this.el["panel-body"];
    this.el["panel-title"].textContent = title;
    body.innerHTML = "";
    if (!messages.length) {
      body.innerHTML = '<div class="empty">Ничего не найдено</div>';
    }
    messages.forEach((m) => body.append(createMessageElement(m, false)));
    this.el.panel.classList.remove("hidden");
  }

  closePanel() {
    this.el.panel.classList.add("hidden");
  }
}
