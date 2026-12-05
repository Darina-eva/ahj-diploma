const PLAY =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z" /></svg>';
const PAUSE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1.2" /><rect x="14" y="4.5" width="4" height="15" rx="1.2" /></svg>';

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

export function renderAudioPlayer({ src, name, size, download }) {
  return `<div class="file player">
    <audio src="${src}" preload="metadata"></audio>
    <button class="player-toggle" type="button" title="Воспроизвести">${PLAY}</button>
    <span class="file-info">
      <span class="file-name player-name"><span class="player-name-text">${name}</span></span>
      <span class="player-line">
        <input class="player-progress" type="range" min="0" max="1000" step="1" value="0" aria-label="Перемотка" />
        <span class="player-time">${size}</span>
      </span>
    </span>
    ${download}
  </div>`;
}

export function initAudioPlayer(player) {
  const audio = player.querySelector("audio");
  const toggle = player.querySelector(".player-toggle");
  const progress = player.querySelector(".player-progress");
  const time = player.querySelector(".player-time");
  const name = player.querySelector(".player-name");
  let seeking = false;

  player.addEventListener("mouseenter", () => {
    if (name.classList.contains("player-name-scrolling")) return;
    const distance = name.scrollWidth - name.clientWidth;
    if (distance <= 0) return;
    name.style.setProperty("--marquee-distance", `${distance}px`);
    name.style.setProperty("--marquee-duration", `${2 + distance / 30}s`);
    name.classList.add("player-name-scrolling");
  });
  player.addEventListener("mouseleave", () => {
    name.classList.remove("player-name-scrolling");
  });

  const setProgress = (ratio) => {
    progress.value = String(Math.round(ratio * 1000));
    progress.style.setProperty("--progress", `${ratio * 100}%`);
  };

  const update = () => {
    const { duration, currentTime } = audio;
    if (!seeking) {
      setProgress(
        Number.isFinite(duration) && duration ? currentTime / duration : 0,
      );
    }
    time.textContent =
      audio.paused && !currentTime
        ? formatTime(duration)
        : `${formatTime(currentTime)} / ${formatTime(duration)}`;
  };

  const setPlaying = (playing) => {
    toggle.innerHTML = playing ? PAUSE : PLAY;
    toggle.title = playing ? "Пауза" : "Воспроизвести";
    player.classList.toggle("player-playing", playing);
  };

  toggle.addEventListener("click", () => {
    if (audio.paused) {
      document.querySelectorAll(".player audio").forEach((other) => {
        if (other !== audio) other.pause();
      });
      audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  });

  progress.addEventListener("input", () => {
    seeking = true;
    const ratio = Number(progress.value) / 1000;
    progress.style.setProperty("--progress", `${ratio * 100}%`);
    if (Number.isFinite(audio.duration)) {
      time.textContent = `${formatTime(ratio * audio.duration)} / ${formatTime(audio.duration)}`;
    }
  });

  progress.addEventListener("change", () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (Number(progress.value) / 1000) * audio.duration;
    }
    seeking = false;
    update();
  });

  audio.addEventListener("loadedmetadata", update);
  audio.addEventListener("timeupdate", update);
  audio.addEventListener("play", () => setPlaying(true));
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    setPlaying(false);
    update();
  });
}
