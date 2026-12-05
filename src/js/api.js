import { API_URL } from "./config";

async function request(url, options = {}) {
  const response = await fetch(`${API_URL}${url}`, options);
  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function json(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export default {
  load(before) {
    const query = before ? `?before=${encodeURIComponent(before)}` : "";
    return request(`/messages${query}`);
  },
  search(query) {
    return request(`/messages/search?q=${encodeURIComponent(query)}`);
  },
  favorites() {
    return request("/messages/favorites");
  },
  commands() {
    return request("/bot/commands");
  },
  pinned() {
    return request("/messages/pinned");
  },
  send(text) {
    return request("/messages", json("POST", { text }));
  },
  sendGeo(latitude, longitude) {
    return request("/messages/geo", json("POST", { latitude, longitude }));
  },
  upload(files) {
    const data = new FormData();
    Array.from(files).forEach((file) => data.append("file", file));
    return request("/upload", { method: "POST", body: data });
  },
  pin(id) {
    return request(`/messages/${id}/pin`, { method: "POST" });
  },
  unpin() {
    return request("/messages/pinned", { method: "DELETE" });
  },
  toggleFavorite(id) {
    return request(`/messages/${id}/favorite`, { method: "POST" });
  },
  fileUrl(file, download = false) {
    return `${API_URL}/files/${encodeURIComponent(file.stored)}${download ? "?download" : ""}`;
  },
};
