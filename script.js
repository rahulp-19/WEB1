const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none)').matches;
const lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('in-view');
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// 3D tilt cards with performance guards
if (!reduceMotion && !lowPower) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (isTouch && e.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * 10;
      const rotateX = (0.5 - py) * 10;
      card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(0)`;
      card.style.boxShadow = `${-rotateY * 1.3}px ${rotateX * 1.3}px 35px rgba(37,255,138,.22)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
      card.style.boxShadow = '';
    });
  });
}

// Flip on click for touch
if (isTouch) {
  document.querySelectorAll('.flip-card').forEach((card) => {
    card.addEventListener('click', () => card.classList.toggle('flipped'));
  });
}

// Magnetic buttons (desktop)
if (!isTouch && !reduceMotion) {
  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.15;
      const y = (e.clientY - r.top - r.height / 2) * 0.15;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener('mouseleave', () => (btn.style.transform = 'translate(0,0)'));
  });
}

// Ripple effect
for (const btn of document.querySelectorAll('.ripple')) {
  btn.addEventListener('click', (e) => {
    const ripple = document.createElement('span');
    const size = Math.max(btn.clientWidth, btn.clientHeight);
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - btn.getBoundingClientRect().left - size / 2}px`;
    ripple.style.top = `${e.clientY - btn.getBoundingClientRect().top - size / 2}px`;
    ripple.className = 'ripple-dot';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 500);
  });
}

const style = document.createElement('style');
style.textContent = `.ripple-dot{position:absolute;border-radius:50%;background:rgba(255,255,255,.35);transform:scale(0);animation:rip .5s ease-out;pointer-events:none;}@keyframes rip{to{transform:scale(3);opacity:0;}}`;
document.head.appendChild(style);

// Parallax glow
const orb = document.querySelector('.hero-orb');
if (orb && !reduceMotion && !lowPower) {
  window.addEventListener('scroll', () => {
    orb.style.transform = `translateY(${window.scrollY * 0.1}px)`;
  }, { passive: true });
}

// Track visitor and page views
(function trackVisitor() {
  const endpoint = window.TRACKING_ENDPOINT || 'http://localhost:4000';
  const key = 'emerald_visitor_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    localStorage.setItem(key, id);
  }
  fetch(`${endpoint}/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      visitorId: id,
      path: location.pathname.replace('/', '') || 'index.html',
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    })
  }).catch(() => {});
})();

// Mock submit
const form = document.querySelector('.contact-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Thanks! We will reach out shortly.');
    form.reset();
  });
}
