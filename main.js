gsap.registerPlugin(ScrollTrigger);

/* ---------- CONFIG ---------- */
const FRAME_COUNT = 362;
const FRAME_W = 1920;   // base aspect 16:9
const FRAME_H = 1080;
const framePath = i => `frames/frame_${String(i).padStart(4, '0')}.jpg`;

const canvas = document.getElementById('sequence');
const ctx = canvas.getContext('2d');
const poster = document.getElementById('poster');

/* ---------- CANVAS SIZE (cover, keep 16:9) ---------- */
function resizeCanvas() {
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const winRatio = winW / winH;
  const imgRatio = FRAME_W / FRAME_H;
  let w, h;
  if (winRatio > imgRatio) {
    // window wider -> match width, overflow height
    w = winW;
    h = winW / imgRatio;
  } else {
    // window taller -> match height, overflow width
    h = winH;
    w = winH * imgRatio;
  }
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  // internal resolution = native frame size
  canvas.width = FRAME_W;
  canvas.height = FRAME_H;
  renderFrame(state.frame);
}

/* ---------- PRELOAD ---------- */
const images = [];
let loaded = 0;
const state = { frame: 0 };

const plFill = document.getElementById('plFill');
const plPct  = document.getElementById('plPct');
const preloader = document.getElementById('preloader');

function renderFrame(idx) {
  const img = images[idx];
  if (!img || !img.complete || !img.naturalWidth) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
}

function onImgLoad() {
  loaded++;
  const pct = Math.round((loaded / FRAME_COUNT) * 100);
  plFill.style.width = pct + '%';
  plPct.textContent = pct + '%';
  if (loaded === FRAME_COUNT) onAllLoaded();
}

for (let i = 1; i <= FRAME_COUNT; i++) {
  const img = new Image();
  img.onload = onImgLoad;
  img.onerror = onImgLoad; // don't block on a missing frame
  img.src = framePath(i);
  images.push(img);
}

function onAllLoaded() {
  resizeCanvas();
  renderFrame(0);
  preloader.classList.add('hidden');
  initAnimations();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/* ---------- ANIMATIONS ---------- */
function initAnimations() {

  // hide poster once sequence is ready (first frame already on canvas)
  gsap.to(poster, { opacity: 0, duration: 0.4 });

  // frame scrubbing
  gsap.to(state, {
    frame: FRAME_COUNT - 1,
    snap: 'frame',
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: '+=600%',
      pin: true,
      scrub: 1
    },
    onUpdate: () => renderFrame(state.frame)
  });

  // lamponi: exit trajectories, revealed after scroll progress ~0.6
  const traj = {
    lamp1: { x: -600, y: -400, rotation: 200,  scale: 1   },
    lamp2: { x:  600, y: -400, rotation: -150, scale: 1   },
    lamp3: { x: -500, y:  200, rotation: 90,   scale: 1.2 },
    lamp4: { x:  500, y:  200, rotation: -90,  scale: 1.2 },
    lamp5: { x:    0, y: -500, rotation: 30,   scale: 2.5 },
    lamp6: { x:    0, y:  500, rotation: 180,  scale: 1   }
  };
  const lampEls = {};
  Object.keys(traj).forEach(k => lampEls[k] = document.getElementById(k));

  // scrubbed timeline over the whole hero (total units = 1)
  //  0.00 -> 0.60 : nothing (lamponi hidden, centered)
  //  0.60 -> 0.85 : fly out to target, opacity 0 -> 1
  //  0.85 -> 1.00 : keep moving out, opacity 1 -> 0
  const lampTL = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: '+=600%',
      scrub: 1
    }
  });

  // spacer so the action starts at 60% of the scroll
  lampTL.to({}, { duration: 0.6 });

  Object.keys(traj).forEach(k => {
    const t = traj[k];
    const el = lampEls[k];
    // start: centered, invisible, no scale
    lampTL.fromTo(el,
      { x: 0, y: 0, rotation: 0, scale: 0, opacity: 0, xPercent: -50, yPercent: -50 },
      { x: t.x, y: t.y, rotation: t.rotation, scale: t.scale, opacity: 1, duration: 0.25 },
      0.6
    );
    // fade back out while leaving the screen
    lampTL.to(el,
      { x: t.x * 1.6, y: t.y * 1.6, rotation: t.rotation * 1.4, opacity: 0, duration: 0.15 },
      0.85
    );
  });

  // section fade-ins
  gsap.utils.toArray('.fade-section').forEach(sec => {
    gsap.to(sec, {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: sec,
        start: 'top 80%'
      }
    });
  });

  ScrollTrigger.refresh();
}

/* ---------- NAVBAR SCROLL ---------- */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 40) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});
