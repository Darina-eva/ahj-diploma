const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Koa = require("koa");
const Router = require("@koa/router");
const cors = require("@koa/cors");
const { koaBody } = require("koa-body");
const WebSocket = require("ws");
const { runCommand, listCommands } = require("./bot");

const PORT = process.env.PORT || 7070;
const UPLOADS = path.join(__dirname, "uploads");
const PAGE_SIZE = 10;

const messages = [];
let pinnedId = null;

function createMessage(data) {
  const message = {
    id: crypto.randomUUID(),
    created: Date.now(),
    favorite: false,
    text: "",
    ...data,
  };
  messages.push(message);
  return message;
}

function fileType(mime) {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "file";
}

function seed() {
  const start = Date.now() - 1000 * 60 * 60 * 26;
  const texts = [
    "Привет! Это Chaos Organizer — сюда можно складывать всё подряд",
    "Полезная документация: https://developer.mozilla.org/ru/",
    "Купить молоко, хлеб и сыр",
    "Идея: сделать зарядку утром",
    "Статья про WebSocket https://learn.javascript.ru/websocket",
    "Встреча с командой в 15:00",
    "Пароль от Wi-Fi в офисе спросить у администратора",
    "Посмотреть фильм «Интерстеллар»",
    "Позвонить в сервис по поводу машины",
    "Книга на выходные — «Мастер и Маргарита»",
    "Рецепт блинов: мука, молоко, яйца, сахар, щепотка соли",
    "Не забыть оплатить интернет до 10 числа",
    "Записаться к стоматологу",
    "Хочу выучить TypeScript в следующем месяце",
    "Ссылка на трансляцию http://example.com/stream",
    "Подарок на день рождения: настольная игра",
    "Сделать бэкап фотографий",
    "Купить билеты на поезд",
    "Прочитать главу про Service Workers",
  ];
  texts.forEach((text, i) => {
    const m = createMessage({ type: "text", text });
    m.created = start + i * 1000 * 60 * 60;
  });
  [
    ["demo-kitten.jpg", "image/jpeg", "Котик"],
    ["demo-notes.txt", "text/plain", ""],
  ].forEach(([name, mime, text], i) => {
    const m = createMessage({
      type: fileType(mime),
      text,
      file: {
        name,
        stored: name,
        mime,
        size: fs.statSync(path.join(UPLOADS, name)).size,
      },
    });
    m.created = start + (texts.length + i) * 1000 * 60 * 60;
  });
}

seed();

const app = new Koa();
const router = new Router();
const server = http.createServer(app.callback());
const wss = new WebSocket.Server({ server });

function broadcast(event, data) {
  const payload = JSON.stringify({ event, data });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(payload);
  });
}

function publish(message) {
  broadcast("message", message);
  return message;
}

function findMessage(id) {
  return messages.find((m) => m.id === id);
}

router.get("/messages", (ctx) => {
  const { before } = ctx.query;
  let end = messages.length;
  if (before) {
    const index = messages.findIndex((m) => m.id === before);
    if (index !== -1) end = index;
  }
  const startIndex = Math.max(0, end - PAGE_SIZE);
  ctx.body = {
    messages: messages.slice(startIndex, end),
    hasMore: startIndex > 0,
  };
});

router.get("/messages/search", (ctx) => {
  const query = String(ctx.query.q || "")
    .trim()
    .toLowerCase();
  ctx.body = query
    ? messages.filter(
        (m) =>
          m.text.toLowerCase().includes(query) ||
          (m.file && m.file.name.toLowerCase().includes(query)),
      )
    : [];
});

router.get("/bot/commands", (ctx) => {
  ctx.body = listCommands();
});

router.get("/messages/favorites", (ctx) => {
  ctx.body = messages.filter((m) => m.favorite);
});

router.get("/messages/pinned", (ctx) => {
  ctx.body = { message: findMessage(pinnedId) || null };
});

router.delete("/messages/pinned", (ctx) => {
  pinnedId = null;
  broadcast("pin", null);
  ctx.status = 204;
});

router.post("/messages", (ctx) => {
  const text = String(ctx.request.body.text || "").trim();
  if (!text) {
    ctx.status = 400;
    ctx.body = { error: "Пустое сообщение" };
    return;
  }
  const message = publish(createMessage({ type: "text", text }));
  const answer = runCommand(text);
  if (answer) publish(createMessage({ type: "bot", text: answer }));
  ctx.status = 201;
  ctx.body = message;
});

router.post("/messages/geo", (ctx) => {
  const latitude = Number(ctx.request.body.latitude);
  const longitude = Number(ctx.request.body.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    ctx.status = 400;
    ctx.body = { error: "Некорректные координаты" };
    return;
  }
  ctx.status = 201;
  ctx.body = publish(
    createMessage({ type: "geo", geo: { latitude, longitude } }),
  );
});

router.post("/messages/:id/pin", (ctx) => {
  const message = findMessage(ctx.params.id);
  if (!message) {
    ctx.status = 404;
    return;
  }
  pinnedId = message.id;
  broadcast("pin", message);
  ctx.body = message;
});

router.post("/messages/:id/favorite", (ctx) => {
  const message = findMessage(ctx.params.id);
  if (!message) {
    ctx.status = 404;
    return;
  }
  message.favorite = !message.favorite;
  broadcast("update", message);
  ctx.body = message;
});

router.post("/upload", (ctx) => {
  const { file } = ctx.request.files || {};
  const files = [].concat(file || []);
  if (!files.length) {
    ctx.status = 400;
    ctx.body = { error: "Файл не передан" };
    return;
  }
  ctx.status = 201;
  ctx.body = files.map((f) => {
    const stored = path.basename(f.filepath);
    const mime = f.mimetype || "application/octet-stream";
    return publish(
      createMessage({
        type: fileType(mime),
        file: {
          name: f.originalFilename || stored,
          stored,
          mime,
          size: f.size,
        },
      }),
    );
  });
});

router.get("/files/:stored", (ctx) => {
  const stored = path.basename(ctx.params.stored);
  const message = messages.find((m) => m.file && m.file.stored === stored);
  const filepath = path.join(UPLOADS, stored);
  if (!message || !fs.existsSync(filepath)) {
    ctx.status = 404;
    return;
  }
  const { size } = fs.statSync(filepath);
  ctx.type = message.file.mime;
  ctx.set("Accept-Ranges", "bytes");
  if (ctx.query.download !== undefined) {
    ctx.attachment(message.file.name);
  }
  const range = /^bytes=(\d*)-(\d*)$/.exec(ctx.get("Range"));
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - range[2]);
    const end =
      range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      ctx.status = 416;
      ctx.set("Content-Range", `bytes */${size}`);
      return;
    }
    ctx.status = 206;
    ctx.set("Content-Range", `bytes ${start}-${end}/${size}`);
    ctx.length = end - start + 1;
    ctx.body = fs.createReadStream(filepath, { start, end });
    return;
  }
  ctx.length = size;
  ctx.body = fs.createReadStream(filepath);
});

app.use(
  cors({
    exposeHeaders: ["Content-Disposition", "Content-Range", "Accept-Ranges"],
  }),
);
app.use(
  koaBody({
    multipart: true,
    formidable: {
      uploadDir: UPLOADS,
      keepExtensions: true,
      maxFileSize: 100 * 1024 * 1024,
    },
  }),
);
app.use(router.routes()).use(router.allowedMethods());

server.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
