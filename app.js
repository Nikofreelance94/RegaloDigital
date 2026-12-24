/* =================================================
   CONFIGURACIÓN PRINCIPAL (edita solo estas líneas)
   ================================================= */
const YOUTUBE_VIDEO_ID = 'ID_DE_TU_VIDEO'; // Ej: 'dQw4w9WgXcQ'
const YOUTUBE_START_SECONDS = 45;          // Segundo exacto donde arranca la canción
const TARGET_DATE = new Date('2026-12-25T00:00:00-05:00').getTime();

const params = new URLSearchParams(window.location.search);
const isPreview = params.get('preview') === '1';

const lockedView = document.getElementById('locked-view');
const revealedView = document.getElementById('revealed-view');
const giftScene = document.getElementById('gift-scene');
const emergedTimer = document.getElementById('emerged-timer');
const timerDigits = document.getElementById('timer-digits');
const unwrapBtn = document.getElementById('unwrap-btn');
const btnLabel = document.getElementById('btn-label');
const countdownEl = document.getElementById('countdown');
const statusSubtitle = document.getElementById('status-subtitle');
const footnote = document.getElementById('footnote');
const soundToggle = document.getElementById('sound-toggle');

let isBroken = false;
let isRevealed = false;
let timerId = null;

/* =================================================
   YOUTUBE IFRAME API (Arranque con audio + segundo inicial)
   ================================================= */
let ytPlayer = null;
let isYtReady = false;
let isAudioEnabled = true;

function updateSoundIcon() {
  soundToggle.textContent = isAudioEnabled ? '🔊' : '🔇';
}

window.onYouTubeIframeAPIReady = function () {
  ytPlayer = new YT.Player('yt-player', {
    videoId: YOUTUBE_VIDEO_ID,
    playerVars: {
      autoplay: 1,
      start: YOUTUBE_START_SECONDS,
      controls: 0,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
      loop: 1,
      modestbranding: 1,
      mute: 0, // Intenta arrancar sin silencio desde el inicio
      playlist: YOUTUBE_VIDEO_ID,
      playsinline: 1,
      rel: 0
    },
    events: {
      onReady: (event) => {
        isYtReady = true;
        event.target.seekTo(YOUTUBE_START_SECONDS, true);
        event.target.setVolume(80);
        event.target.playVideo();

        // Si el celular bloquea el autoplay con audio, asegura el video en movimiento
        // y deja listo el audio para dispararse en el primer toque
        setTimeout(() => {
          const state = ytPlayer.getPlayerState();
          if (state !== YT.PlayerState.PLAYING) {
            ytPlayer.mute();
            ytPlayer.playVideo();
            isAudioEnabled = false;
          } else {
            isAudioEnabled = !ytPlayer.isMuted();
          }
          updateSoundIcon();
        }, 650);
      },
      onStateChange: (event) => {
        // Al terminar el video, vuelve al segundo configurado
        if (event.data === YT.PlayerState.ENDED) {
          ytPlayer.seekTo(YOUTUBE_START_SECONDS, true);
          ytPlayer.playVideo();
        }
      }
    }
  });
};

function ensureAudioPlaying() {
  if (!isYtReady || !ytPlayer) return;
  if (!isAudioEnabled || ytPlayer.isMuted()) {
    ytPlayer.unMute();
    ytPlayer.setVolume(80);
    ytPlayer.playVideo();
    isAudioEnabled = true;
    updateSoundIcon();
  }
}

soundToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!isYtReady || !ytPlayer) return;
  if (isAudioEnabled) {
    ytPlayer.mute();
    isAudioEnabled = false;
  } else {
    ytPlayer.unMute();
    ytPlayer.setVolume(80);
    ytPlayer.playVideo();
    isAudioEnabled = true;
  }
  updateSoundIcon();
});

// Respaldo invisible si el navegador móvil bloqueó el sonido inicial
document.addEventListener('pointerdown', ensureAudioPlaying, { once: true });

/* =================================================
   LÓGICA: ROMPER REGALO -> CONTADOR -> COMPROBANTE
   ================================================= */
function pad(num) {
  return String(num).padStart(2, '0');
}

function isTimeReached() {
  return isPreview || Date.now() >= TARGET_DATE;
}

function showReceiptView() {
  if (isRevealed) return;
  isRevealed = true;
  clearInterval(timerId);

  lockedView.classList.remove('is-visible');
  lockedView.setAttribute('aria-hidden', 'true');

  revealedView.classList.add('is-visible');
  revealedView.setAttribute('aria-hidden', 'false');
}

function renderCountdown() {
  const diff = TARGET_DATE - Date.now();

  if (diff <= 0 || isPreview) {
    clearInterval(timerId);
    timerDigits.textContent = '00d : 00h : 00m : 00s';
    unwrapBtn.disabled = false;
    unwrapBtn.classList.add('is-unlocked');
    btnLabel.textContent = '¡Ya es Navidad!';
    countdownEl.textContent = 'Ver mi comprobante';
    statusSubtitle.textContent = '¡El tiempo llegó a cero! Toca el botón para ver tu regalo.';
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  timerDigits.textContent = `${pad(days)}d : ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
}

function breakGift() {
  if (isBroken) return;
  isBroken = true;

  giftScene.classList.remove('is-ready');
  giftScene.classList.add('is-broken');
  spawnConfettiBurst();

  // Si ya es Navidad (o estás en ?preview=1), rompe el regalo y revela el comprobante
  if (isTimeReached()) {
    unwrapBtn.disabled = true;
    setTimeout(showReceiptView, 820);
    return;
  }

  // Si aún falta tiempo, emerge el contador regresivo desde adentro de la caja rota
  emergedTimer.classList.add('is-visible');
  emergedTimer.setAttribute('aria-hidden', 'false');
  footnote.classList.remove('is-hidden');

  statusSubtitle.textContent = '¡Casi! Tu regalo se liberará cuando el reloj llegue a cero.';
  unwrapBtn.disabled = true;
  btnLabel.textContent = 'Regalo en cuenta regresiva';
  countdownEl.textContent = 'Vuelve en Navidad';

  renderCountdown();
  timerId = setInterval(renderCountdown, 1000);
}

function handleAction() {
  ensureAudioPlaying();

  if (!isBroken) {
    breakGift();
    return;
  }

  // Si ya había roto el regalo y el contador llegó a cero, revela el comprobante
  if (isTimeReached()) {
    spawnConfettiBurst();
    showReceiptView();
  }
}

if (isTimeReached()) {
  unwrapBtn.classList.add('is-unlocked');
  giftScene.classList.add('is-ready');
}

unwrapBtn.addEventListener('click', handleAction);
giftScene.addEventListener('click', handleAction);
giftScene.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    handleAction();
  }
});

/* =================================================
   MOTOR DE NIEVE CINEMATOGRÁFICA (3 CAPAS + BOKEH)
   ================================================= */
const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');
let width = 0;
let height = 0;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function createFlakeSprite(radius, isBokeh) {
  const size = Math.ceil(radius * 4);
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const cx = size / 2;
  const grad = octx.createRadialGradient(cx, cx, 0, cx, cx, radius * 2);

  if (isBokeh) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.4, 'rgba(248, 250, 252, 0.55)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0)');
  } else {
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.65, 'rgba(241, 245, 249, 0.65)');
    grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
  }

  octx.fillStyle = grad;
  octx.beginPath();
  octx.arc(cx, cx, radius * 2, 0, Math.PI * 2);
  octx.fill();
  return off;
}

const sprites = {
  far: createFlakeSprite(1.4, false),
  mid: createFlakeSprite(2.6, false),
  near: createFlakeSprite(5.2, true)
};

const SNOW_LAYERS = [
  { count: 55, sprite: sprites.far,  speedMin: 0.35, speedMax: 0.75, sway: 0.35, alphaMin: 0.25, alphaMax: 0.5 },
  { count: 38, sprite: sprites.mid,  speedMin: 0.85, speedMax: 1.55, sway: 0.75, alphaMin: 0.5,  alphaMax: 0.85 },
  { count: 16, sprite: sprites.near, speedMin: 1.65, speedMax: 2.65, sway: 1.25, alphaMin: 0.45, alphaMax: 0.8 }
];

const snowflakes = [];
for (const layer of SNOW_LAYERS) {
  for (let i = 0; i < layer.count; i++) {
    snowflakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      sprite: layer.sprite,
      half: layer.sprite.width / 2,
      speedY: layer.speedMin + Math.random() * (layer.speedMax - layer.speedMin),
      swayAmp: layer.sway * (0.6 + Math.random() * 0.8),
      swayFreq: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: layer.alphaMin + Math.random() * (layer.alphaMax - layer.alphaMin)
    });
  }
}

const confetti = [];
const CONFETTI_COLORS = ['#FDE68A', '#E5C158', '#F8FAFC', '#DC2626', '#22C55E'];

function spawnConfettiBurst() {
  const rect = giftScene.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < 120; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 8 + 2.5;
    confetti.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      size: Math.random() * 6 + 4,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      vRot: Math.random() * 12 - 6,
      alpha: 1
    });
  }
}

let frame = 0;

function animate() {
  frame += 1;
  ctx.clearRect(0, 0, width, height);

  const globalWind = Math.sin(frame * 0.004) * 0.45 + Math.cos(frame * 0.0017) * 0.25;

  for (const s of snowflakes) {
    s.y += s.speedY;
    s.x += globalWind + Math.sin(frame * s.swayFreq + s.phase) * s.swayAmp;

    if (s.y > height + s.half) {
      s.y = -s.half;
      s.x = Math.random() * width;
    }
    if (s.x > width + s.half) s.x = -s.half;
    if (s.x < -s.half) s.x = width + s.half;

    ctx.globalAlpha = s.alpha;
    ctx.drawImage(s.sprite, s.x - s.half, s.y - s.half);
  }

  ctx.globalAlpha = 1;

  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.x += c.vx;
    c.y += c.vy;
    c.vy += 0.15;
    c.vx *= 0.99;
    c.rotation += c.vRot;
    c.alpha -= 0.009;

    if (c.alpha <= 0) {
      confetti.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate((c.rotation * Math.PI) / 180);
    ctx.globalAlpha = c.alpha;
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
    ctx.restore();
  }

  requestAnimationFrame(animate);
}

animate();
