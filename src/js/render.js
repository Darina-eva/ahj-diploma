import api from "./api";
import { fileIcon, fileKind } from "./fileIcon";
import { renderAudioPlayer, initAudioPlayer } from "./audioPlayer";

const LINK = /(https?:\/\/[^\s<]+)/g;

export function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function linkify(text) {
  return escapeHtml(text).replace(
    LINK,
    (url) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`,
  );
}

export function formatSize(size) {
  if (size < 1024) return `${size} Б`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} КБ`;
  return `${(size / 1024 / 1024).toFixed(1)} МБ`;
}

export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderMedia(message) {
  const { file } = message;
  const src = api.fileUrl(file);
  if (message.type === "image") {
    return `<a href="${src}" target="_blank" rel="noopener noreferrer"><img class="media" src="${src}" alt="${escapeHtml(file.name)}" loading="lazy" /></a>`;
  }
  if (message.type === "video") {
    return `<video class="media" src="${src}" controls preload="metadata"></video>`;
  }
  return "";
}

function renderDownload(file) {
  return `<a class="file-download" href="${api.fileUrl(file, true)}" download="${escapeHtml(file.name)}" title="Скачать"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12" /><path d="m6 11 6 6 6-6" /><path d="M5 20h14" /></svg></a>`;
}

function renderFile(message) {
  const { file } = message;
  if (message.type === "audio") {
    return renderAudioPlayer({
      src: api.fileUrl(file),
      name: escapeHtml(file.name),
      size: formatSize(file.size),
      download: renderDownload(file),
    });
  }
  return `
    ${renderMedia(message)}
    <div class="file">
      <span class="file-icon file-icon-${fileKind(file)}">${fileIcon(file)}</span>
      <span class="file-info">
        <span class="file-name">${escapeHtml(file.name)}</span>
        <span class="file-size">${formatSize(file.size)}</span>
      </span>
      ${renderDownload(file)}
    </div>`;
}

function renderGeo({ latitude, longitude }) {
  const lat = latitude.toFixed(5);
  const lon = longitude.toFixed(5);
  const url = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
  return `📍 Геолокация: <a href="${url}" target="_blank" rel="noopener noreferrer">[${lat}, ${lon}]</a>`;
}

export function renderContent(message) {
  let html = "";
  if (message.file) html += renderFile(message);
  if (message.geo) html += renderGeo(message.geo);
  if (message.text) {
    const text = linkify(message.text).replace(
      /^(@chaos:\s*[^\s<]+)/gim,
      `<span class="command">$1</span>`,
    );
    html += `<div class="text">${text}</div>`;
  }
  return html;
}

export function previewText(message) {
  if (message.text) return message.text;
  if (message.file) return `📎 ${message.file.name}`;
  if (message.geo) return "📍 Геолокация";
  return "";
}

export function createMessageElement(message, withActions = true) {
  const element = document.createElement("div");
  element.className = `message message-${message.type === "bot" ? "bot" : "own"}`;
  element.dataset.id = message.id;
  element.dataset.type = message.type;
  element.innerHTML = `
    ${
      withActions
        ? `<div class="actions">
        <button class="action action-pin" data-action="pin" type="button" title="Закрепить">📌</button>
        <button class="action action-favorite${message.favorite ? " active" : ""}" data-action="favorite" type="button" title="В избранное">★</button>
      </div>`
        : ""
    }
    <div class="bubble">
      ${message.type === "bot" ? '<div class="bot-name">🤖 Chaos Bot</div>' : ""}
      <div class="content">${renderContent(message)}</div>
      <div class="meta">
        <span class="date">${formatDate(message.created)}</span>
      </div>
    </div>`;
  element.querySelectorAll(".player").forEach(initAudioPlayer);
  return element;
}
