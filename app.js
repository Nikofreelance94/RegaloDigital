// Fecha objetivo fija en zona horaria de Colombia (UTC-5)
const TARGET_DATE = new Date('2026-12-24T12:00:00-05:00').getTime();

// Modo prueba: abre tu sitio con ?preview=1 para probar el destape antes del 24
const params = new URLSearchParams(window.location.search);
const isPreview = params.get('preview') === '1';

const lockedView = document.getElementById('locked-view');
const revealedView = document.getElementById('revealed-view');
const giftScene = document.getElementById('gift-scene');
const unwrapBtn = document.getElementById('unwrap-btn');
const btnLabel = document.getElementById('btn-label');
const countdownEl = document.getElementById('countdown');
const statusSubtitle = document.getElementById('status-subtitle');

let isUnlocked = false;
let isOpened = false;
let timerId = null;

function pad(num) {
  return String(num).padStart(2, '0');
}

function unlockGift() {
  if (isUnlocked) return;
  isUnlocked = true;
  clearInterval(timerId);

  unwrapBtn.disabled = false;
  unwrapBtn.classList.remove('is-locked');
  unwrapBtn.classList.add('is-unlocked');
  giftScene.classList.add('is-ready');

  btnLabel.textContent = '¡Ya llegó el momento!';
  countdownEl.textContent = 'Destapar regalo';
  statusSubtitle.textContent = 'Tu regalo de Navidad ya está listo para abrirse.';
}

function updateCountdown() {
  if (isPreview) {
    unlockGift();
    return;
  }

  const now = Date.now();
  const diff = TARGET_DATE - now;

  if (diff <= 0) {
    unlockGift();
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  countdownEl.textContent = `${pad(days)}d : ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
}

unwrapBtn.addEventListener('click', () => {
  if (!isUnlocked || isOpened) return;
  isOpened = true;

  giftScene.classList.remove('is-ready');
  giftScene.classList.add('is-opening');
  unwrapBtn.disabled = true;

  spawnConfettiBurst();

  // Transición suave tras la apertura de la tapa y el destello
  setTimeout(() => {
    lockedView.classList.remove('is-visible');
    lockedView.setAttribute('aria-hidden', 'true');

    revealedView.classList.add('is-visible');
    revealedView.setAttribute('aria-hidden', 'false');
  }, 780);
});

updateCountdown();
timerId = setInterval(updateCountdown, 1000);

/* ========================
   CANVAS 2D: NIEVE + CONFETI
   ======================== */
const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');
let width = (canvas.width = window.innerWidth);
let height = (canvas.height = window.innerHeight);

window.addEventListener('resize', () => {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
});

const snowflakes = Array.from({ length: 55 }, () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  r: Math.random() * 2.2 + 0.8,
  speedY: Math.random() * 0.65 + 0.25,
  drift: Math.random() * 0.6 - 0.3,
  alpha: Math.random() * 0.55 + 0.2
}));

const confetti = [];
const CONFETTI_COLORS = ['#FDE68A', '#E5C158', '#F8FAFC', '#DC2626', '#22C55E'];

function spawnConfettiBurst() {
  const cx = width / 2;
  const cy = height / 2 - 20;

  for (let i = 0; i < 95; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 7 + 2.5;
    confetti.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.5,
      size: Math.random() * 6 + 4,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      vRot: Math.random() * 10 - 5,
      alpha: 1
    });
  }
}

function animate() {
  ctx.clearRect(0, 0, width, height);

  // Nieve ambiental
  for (const s of snowflakes) {
    s.y += s.speedY;
    s.x += s.drift;
    if (s.y > height) {
      s.y = -5;
      s.x = Math.random() * width;
    }
    if (s.x > width) s.x = 0;
    if (s.x < 0) s.x = width;

    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(248, 250, 252, ${s.alpha})`;
    ctx.fill();
  }

  // Confeti festivo
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.x += c.vx;
    c.y += c.vy;
    c.vy += 0.14; // gravedad
    c.vx *= 0.99;
    c.rotation += c.vRot;
    c.alpha -= 0.008;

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
