const pick = (list) => list[Math.floor(Math.random() * list.length)];

const commands = {
  погода: {
    description: "случайный прогноз погоды: температура и осадки",
    run: () => {
      const t = Math.round(Math.random() * 40 - 15);
      const sky = pick([
        "ясно ☀️",
        "облачно ☁️",
        "дождь 🌧️",
        "снег ❄️",
        "гроза ⛈️",
        "туман 🌫️",
      ]);
      return `Погода: ${t > 0 ? "+" : ""}${t}°C, ${sky}`;
    },
  },
  время: {
    description: "текущее время по Москве",
    run: () =>
      `Сейчас ${new Date().toLocaleTimeString("ru-RU", { timeZone: "Europe/Moscow" })} (МСК)`,
  },
  дата: {
    description: "сегодняшняя дата и день недели",
    run: () =>
      `Сегодня ${new Date().toLocaleDateString("ru-RU", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}`,
  },
  монетка: {
    description: "подбросить монетку: орёл или решка",
    run: () => `Выпало: ${pick(["орёл 🦅", "решка 🪙"])}`,
  },
  кубик: {
    description: "бросить игральный кубик, выпадет число от 1 до 6",
    run: () => `На кубике: ${1 + Math.floor(Math.random() * 6)} 🎲`,
  },
  совет: {
    description: "случайный совет на день",
    run: () =>
      pick([
        "Сделай перерыв и выпей воды",
        "Разбей большую задачу на маленькие",
        "Запиши идею, пока не забыл",
        "Начни с самого неприятного дела",
        "Проверь, не горит ли дедлайн",
      ]),
  },
  шутка: {
    description: "рассказать шутку",
    run: () =>
      [
        "Отец помогает сыну делать уроки.",
        "- Ты даже таблицу умножения не знаешь!",
        "Сын достаёт телефон. Батя думает: «Сейчас откроет калькулятор и скажет, что таблица умножения нафиг не нужна».",
        "Сын: ИИ, что такое таблица умножения?",
      ].join("\n"),
  },
  помощь: {
    description: "показать этот список команд",
    run: () =>
      [
        "Я понимаю такие команды:",
        ...Object.entries(commands).map(
          ([name, { description }]) => `@chaos: ${name} — ${description}`,
        ),
      ].join("\n"),
  },
};

function runCommand(text) {
  const match = text.match(/^@chaos:\s*(.+)$/i);
  if (!match) return null;
  const command = commands[match[1].trim().toLowerCase()];
  return command
    ? command.run()
    : "Не знаю такой команды. Напиши «@chaos: помощь»";
}

function listCommands() {
  return Object.entries(commands).map(([name, { description }]) => ({
    name,
    description,
  }));
}

module.exports = { runCommand, listCommands };
