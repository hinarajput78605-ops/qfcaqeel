/* ==========================================================================
   NutriBite – Advanced Premium Animations & Interactive Effects Engine
   1. Scroll-Reactive 3D-Styled Falling Fruits Rain (Canvas @ 60 FPS)
   2. Advanced Split-Text / 3D / Blur-to-Clear Title Animations (GSAP)
   3. GSAP ScrollTrigger Section, Card, Image & Parallax Animations
   4. Custom Magnetic Cursor, Mouse Particles, Magnetic Buttons & 3D Tilt
   5. Ambient Bubbles/Sparkles, Ripple Effects & Scroll Progress Bar
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches || 'ontouchstart' in window;
  const cleanupTasks = [];

  // =========================================================================
  // 0. Dark Mode Toggle (Persisted in localStorage)
  // =========================================================================
  function initDarkMode() {
    const THEME_KEY = 'nutribite_theme_v1';
    const root = document.documentElement;
    const toggleBtn = document.getElementById('themeToggleBtn');

    function applyTheme(theme, animate = false) {
      if (animate) {
        root.classList.add('nb-theme-transition');
        setTimeout(() => root.classList.remove('nb-theme-transition'), 400);
      }
      if (theme === 'dark') {
        root.setAttribute('data-theme', 'dark');
        if (toggleBtn) {
          toggleBtn.setAttribute('aria-pressed', 'true');
          toggleBtn.setAttribute('title', 'Switch to Light Mode');
        }
      } else {
        root.removeAttribute('data-theme');
        if (toggleBtn) {
          toggleBtn.setAttribute('aria-pressed', 'false');
          toggleBtn.setAttribute('title', 'Switch to Dark Mode');
        }
      }
    }

    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') {
        applyTheme(saved, false);
      }
    } catch {
      // Ignore storage errors
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          // Ignore storage errors
        }
      });
    }
  }

  // Always initialize Dark Mode even when reduced-motion is enabled
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDarkMode);
  } else {
    initDarkMode();
  }

  if (prefersReducedMotion) {
    // Ensure all reveal elements remain cleanly visible
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
    return;
  }

  // =========================================================================
  // 1. Scroll Progress Bar
  // =========================================================================
  function initScrollProgress() {
    const wrapper = document.createElement('div');
    wrapper.className = 'nb-scroll-progress';
    wrapper.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('div');
    bar.className = 'nb-scroll-progress-bar';
    wrapper.appendChild(bar);
    document.body.appendChild(wrapper);

    let rafId = null;
    const update = () => {
      rafId = null;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    cleanupTasks.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    });
  }

  // =========================================================================
  // 2. AMAZING SCROLL-REACTIVE FALLING FRUITS ANIMATION (60 FPS Canvas)
  // =========================================================================
  function initFallingFruits() {
    const canvas = document.createElement('canvas');
    canvas.className = 'nb-fruit-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const ALL_FRUITS = [
      { key: 'apple', emoji: '🍎', tint: '#E63946' },
      { key: 'banana', emoji: '🍌', tint: '#F7D454' },
      { key: 'strawberry', emoji: '🍓', tint: '#E63956' },
      { key: 'mango', emoji: '🥭', tint: '#FF9F1C' },
      { key: 'orange', emoji: '🍊', tint: '#F77F00' },
      { key: 'pineapple', emoji: '🍍', tint: '#F4C430' },
      { key: 'grapes', emoji: '🍇', tint: '#7B2CBF' },
      { key: 'cherries', emoji: '🍒', tint: '#D62828' },
      { key: 'watermelon', emoji: '🍉', tint: '#2A9D8F' },
      { key: 'blueberry', emoji: '🫐', tint: '#3A5BA0' }
    ];

    // Section-specific fruit mixes & motion styles
    const SECTION_PROFILES = {
      home:       { keys: ['apple', 'strawberry', 'mango', 'orange', 'watermelon', 'blueberry'], style: 'cascade' },
      featured:   { keys: ['strawberry', 'cherries', 'blueberry', 'orange', 'mango'],            style: 'bouncy' },
      categories: { keys: ALL_FRUITS.map((f) => f.key),                                          style: 'rainbow' },
      menu:       { keys: ['apple', 'mango', 'pineapple', 'grapes', 'strawberry', 'orange'],     style: 'cascade' },
      nutrition:  { keys: ['blueberry', 'strawberry', 'apple', 'orange', 'watermelon'],          style: 'floaty' },
      offers:     { keys: ['pineapple', 'mango', 'banana', 'orange', 'strawberry'],              style: 'bouncy' },
      about:      { keys: ['apple', 'grapes', 'cherries', 'watermelon', 'banana'],               style: 'floaty' },
      reviews:    { keys: ['strawberry', 'blueberry', 'cherries', 'orange', 'mango'],            style: 'floaty' },
      contact:    { keys: ['apple', 'orange', 'strawberry', 'blueberry', 'pineapple'],           style: 'floaty' }
    };

    // Pre-render crisp 3D-shaded glossy fruit sprites to offscreen canvases
    const spriteCache = new Map();
    const SPRITE_SIZE = 96;

    function buildFruitSprite(fruit) {
      const off = document.createElement('canvas');
      off.width = SPRITE_SIZE;
      off.height = SPRITE_SIZE;
      const octx = off.getContext('2d');
      const c = SPRITE_SIZE / 2;

      // Soft 3D ambient aura glow
      const aura = octx.createRadialGradient(c, c, 8, c, c, c - 4);
      aura.addColorStop(0, `${fruit.tint}33`);
      aura.addColorStop(0.65, `${fruit.tint}12`);
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      octx.fillStyle = aura;
      octx.beginPath();
      octx.arc(c, c, c - 4, 0, Math.PI * 2);
      octx.fill();

      // 3D drop shadow under fruit
      octx.save();
      octx.shadowColor = 'rgba(17, 67, 42, 0.24)';
      octx.shadowBlur = 10;
      octx.shadowOffsetX = 3;
      octx.shadowOffsetY = 6;
      octx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(fruit.emoji, c, c + 3);
      octx.restore();

      // Specular 3D gloss highlight
      const gloss = octx.createRadialGradient(c - 12, c - 14, 2, c - 10, c - 10, 20);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      octx.fillStyle = gloss;
      octx.beginPath();
      octx.arc(c - 10, c - 10, 20, 0, Math.PI * 2);
      octx.fill();

      return off;
    }

    ALL_FRUITS.forEach((f) => spriteCache.set(f.key, buildFruitSprite(f)));

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const particles = [];
    const MAX_PARTICLES = vw < 768 ? 22 : 42;
    let lastScrollY = window.scrollY;
    let scrollEnergy = 0;
    let lastScrollTime = 0;
    let rafId = null;
    let lastFrameTime = performance.now();
    let pointerX = -999;
    let pointerY = -999;

    const sections = Array.from(document.querySelectorAll('main section[id]'));

    function getCurrentSectionProfile() {
      const mid = window.scrollY + vh * 0.42;
      let activeId = 'home';
      for (let i = 0; i < sections.length; i++) {
        if (mid >= sections[i].offsetTop) {
          activeId = sections[i].id;
        }
      }
      return SECTION_PROFILES[activeId] || SECTION_PROFILES.home;
    }

    // Bias spawn positions toward left/right edges so main content stays clear
    function pickSpawnX() {
      const r = Math.random();
      if (vw < 768) {
        return r < 0.4 ? Math.random() * vw * 0.22 : r < 0.8 ? vw - Math.random() * vw * 0.22 : vw * (0.25 + Math.random() * 0.5);
      }
      if (r < 0.38) return 18 + Math.random() * (vw * 0.19);
      if (r < 0.76) return vw - 18 - Math.random() * (vw * 0.19);
      return vw * (0.22 + Math.random() * 0.56);
    }

    function spawnFruit(speedFactor) {
      if (particles.length >= MAX_PARTICLES) return;
      const profile = getCurrentSectionProfile();
      const key = profile.keys[Math.floor(Math.random() * profile.keys.length)];
      const x = pickSpawnX();
      const inCenter = x > vw * 0.22 && x < vw * 0.78;

      const depth = 0.6 + Math.random() * 0.55; // 3D depth layer
      const baseSize = (vw < 640 ? 28 : 36) + Math.random() * (vw < 640 ? 16 : 22);
      const size = baseSize * depth;

      const isBouncer = profile.style === 'bouncy' ? Math.random() < 0.55 : Math.random() < 0.28;
      const isFloater = profile.style === 'floaty' ? Math.random() < 0.6 : Math.random() < 0.3;

      particles.push({
        key,
        x,
        y: -size - Math.random() * 40,
        vx: (Math.random() - 0.5) * (isFloater ? 1.8 : 1.1),
        vy: (1.6 + Math.random() * 2.2 + Math.min(speedFactor * 0.08, 2.8)) * depth,
        gravity: (isFloater ? 0.032 : 0.068) * depth,
        maxVy: (isFloater ? 4.4 : 7.8) * depth,
        size,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.065,
        tiltPhase: Math.random() * Math.PI * 2,
        tiltSpeed: 0.025 + Math.random() * 0.035,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: isFloater ? 1.15 : 0.55,
        bouncesLeft: isBouncer ? 1 : 0,
        bounceLine: vh * (0.55 + Math.random() * 0.22),
        baseAlpha: inCenter ? 0.42 * depth : Math.min(0.88, 0.72 * depth),
        alpha: 0
      });
    }

    function startLoop() {
      if (!rafId) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      const dt = Math.min(2, (now - lastFrameTime) / 16.667);
      lastFrameTime = now;

      ctx.clearRect(0, 0, vw, vh);

      // Gradually decay scroll energy when user stops scrolling
      const timeSinceScroll = now - lastScrollTime;
      if (timeSinceScroll > 140) {
        scrollEnergy *= Math.pow(0.88, dt);
        if (scrollEnergy < 0.05) scrollEnergy = 0;
      }

      // Spawn new fruits while scroll energy is active
      if (scrollEnergy > 0.45 && Math.random() < Math.min(0.55, scrollEnergy * 0.09)) {
        spawnFruit(scrollEnergy);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Gravity & gentle sway
        p.vy = Math.min(p.maxVy, p.vy + p.gravity * dt);
        p.swayPhase += 0.03 * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;

        // Gentle cursor wind interaction
        if (pointerX > 0) {
          const dx = p.x - pointerX;
          const dy = p.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 16000 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const push = (1 - dist / 126) * 0.55 * dt;
            p.vx += (dx / dist) * push;
          }
        }
        p.vx *= Math.pow(0.99, dt);

        // Mid-air gentle playful bounce for bouncy fruits
        if (p.bouncesLeft > 0 && p.y >= p.bounceLine && p.vy > 2.2) {
          p.vy = -p.vy * 0.46;
          p.vx += (Math.random() - 0.5) * 1.4;
          p.rotSpeed *= -1.15;
          p.bouncesLeft--;
        }

        // 3D tumble rotation & perspective flip
        p.rotation += p.rotSpeed * dt;
        p.tiltPhase += p.tiltSpeed * dt;
        const scaleX = 0.76 + Math.abs(Math.cos(p.tiltPhase)) * 0.24;

        // Smooth fade-in near top & fade-out near bottom
        const fadeIn = Math.min(1, (p.y + p.size) / 90);
        const bottomStart = vh * 0.8;
        const fadeOut = p.y > bottomStart ? Math.max(0, 1 - (p.y - bottomStart) / (vh * 0.22)) : 1;
        p.alpha = p.baseAlpha * fadeIn * fadeOut;

        if (p.y > vh + p.size || p.alpha <= 0.005) {
          particles.splice(i, 1);
          continue;
        }

        const sprite = spriteCache.get(p.key);
        if (!sprite) continue;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(scaleX, 1);
        ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      if (particles.length > 0 || scrollEnergy > 0.05) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null; // 0% CPU when idle!
      }
    }

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;

      // Trigger fruit rain primarily on scrolling down (and light burst on fast scroll)
      if (delta > 1.5) {
        lastScrollTime = performance.now();
        scrollEnergy = Math.min(14, scrollEnergy + Math.min(delta * 0.14, 4.5));
        const burstCount = delta > 50 ? 2 : 1;
        for (let b = 0; b < burstCount; b++) {
          if (Math.random() < 0.72) spawnFruit(delta);
        }
        startLoop();
      }
    };

    const onPointerMove = (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    if (!isTouchDevice) {
      window.addEventListener('mousemove', onPointerMove, { passive: true });
    }

    cleanupTasks.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
      canvas.remove();
    });
  }

  // =========================================================================
  // 3. Ambient Background Bubbles & Sparkles
  // =========================================================================
  function initAmbientBackground() {
    const layer = document.createElement('div');
    layer.className = 'nb-ambient-layer';
    layer.setAttribute('aria-hidden', 'true');

    const bubbleCount = window.innerWidth < 768 ? 5 : 9;
    for (let i = 0; i < bubbleCount; i++) {
      const b = document.createElement('span');
      b.className = 'nb-bubble';
      const size = 24 + Math.random() * 58;
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 94}%`;
      b.style.top = `${Math.random() * 94}%`;
      b.style.setProperty('--dur', `${14 + Math.random() * 14}s`);
      b.style.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
      b.style.setProperty('--dy', `${-20 - Math.random() * 60}px`);
      layer.appendChild(b);
    }

    const sparkleCount = window.innerWidth < 768 ? 8 : 16;
    for (let i = 0; i < sparkleCount; i++) {
      const s = document.createElement('span');
      s.className = 'nb-sparkle';
      s.style.left = `${4 + Math.random() * 92}%`;
      s.style.top = `${4 + Math.random() * 92}%`;
      s.style.setProperty('--sz', `${5 + Math.random() * 6}px`);
      s.style.setProperty('--dur', `${3.2 + Math.random() * 3.8}s`);
      s.style.setProperty('--delay', `${Math.random() * 4}s`);
      layer.appendChild(s);
    }

    document.body.prepend(layer);
    cleanupTasks.push(() => layer.remove());
  }

  // =========================================================================
  // 4. Custom Magnetic Cursor & Subtle Mouse-Following Particles
  // =========================================================================
  function initCustomCursor() {
    if (isTouchDevice) return;

    const dot = document.createElement('div');
    dot.className = 'nb-cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'nb-cursor-ring';
    document.body.append(dot, ring);

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let rafId = null;
    let lastParticleTime = 0;

    const colors = ['#27965D', '#35B071', '#F7D454', '#1F7A4C'];

    function spawnTrailParticle(x, y) {
      const p = document.createElement('span');
      p.className = 'nb-mouse-particle';
      const sz = 4 + Math.random() * 5;
      p.style.width = `${sz}px`;
      p.style.height = `${sz}px`;
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.transform = `translate3d(${x - sz / 2}px, ${y - sz / 2}px, 0)`;
      p.style.opacity = '0.75';
      document.body.appendChild(p);

      const dx = (Math.random() - 0.5) * 28;
      const dy = (Math.random() - 0.5) * 28 - 10;

      const anim = p.animate(
        [
          { transform: `translate3d(${x - sz / 2}px, ${y - sz / 2}px, 0) scale(1)`, opacity: 0.72 },
          { transform: `translate3d(${x + dx}px, ${y + dy}px, 0) scale(0)`, opacity: 0 }
        ],
        { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
      anim.onfinish = () => p.remove();
    }

    function animateCursor() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      rafId = requestAnimationFrame(animateCursor);
    }

    const interactiveSelector = 'a, button, input, select, textarea, .product-card, .category-card, .mini-dish-card, .offer-card, .promo-code-chip';

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
        document.body.classList.add('nb-cursor-visible');
        rafId = requestAnimationFrame(animateCursor);
      }

      const now = performance.now();
      if (now - lastParticleTime > 65) {
        lastParticleTime = now;
        spawnTrailParticle(mouseX, mouseY);
      }

      const hovered = e.target && e.target.closest(interactiveSelector);
      document.body.classList.toggle('nb-cursor-hover', Boolean(hovered));
    };

    const onDown = () => document.body.classList.add('nb-cursor-down');
    const onUp = () => document.body.classList.remove('nb-cursor-down');
    const onLeave = () => {
      visible = false;
      document.body.classList.remove('nb-cursor-visible', 'nb-cursor-hover', 'nb-cursor-down');
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    cleanupTasks.push(() => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
      dot.remove();
      ring.remove();
    });
  }

  // =========================================================================
  // 5. Magnetic Buttons, Button Ripples & 3D Card Tilt
  // =========================================================================
  function bindInteractiveCardsAndButtons(root = document) {
    // Ripple host tagging
    root.querySelectorAll('.btn, .btn-card-add, .btn-card-details, .cat-pill, .cart-trigger, .slider-btn').forEach((btn) => {
      btn.classList.add('nb-ripple-host');
    });

    if (isTouchDevice) return;

    // Magnetic Buttons
    root.querySelectorAll('.btn, .cart-trigger, .slider-btn, .back-to-top').forEach((btn) => {
      if (btn.dataset.nbMagneticBound) return;
      btn.dataset.nbMagneticBound = '1';
      btn.classList.add('nb-magnetic');

      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - rect.left - rect.width / 2) * 0.22;
        const relY = (e.clientY - rect.top - rect.height / 2) * 0.26;
        btn.style.transform = `translate3d(${relX.toFixed(1)}px, ${relY.toFixed(1)}px, 0)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });

    // 3D Card Tilt + Dynamic Sheen
    root.querySelectorAll('.product-card, .category-card, .nutrition-card, .offer-card, .dotd-card, .info-card').forEach((card) => {
      if (card.dataset.nbTiltBound) return;
      card.dataset.nbTiltBound = '1';
      card.classList.add('nb-tilt-card');

      const sheen = document.createElement('span');
      sheen.className = 'nb-tilt-sheen';
      sheen.setAttribute('aria-hidden', 'true');
      card.appendChild(sheen);

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 11;
        const rotateX = (0.5 - y) * 11;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-5px)`;
        sheen.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        sheen.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  function initGlobalRippleAndDynamicObserver() {
    const onClick = (e) => {
      const host = e.target.closest('.nb-ripple-host');
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'nb-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      host.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    };

    document.addEventListener('click', onClick);
    cleanupTasks.push(() => document.removeEventListener('click', onClick));

    // Re-bind tilt & ripple whenever menuGrid or featuredMiniGrid re-renders on filter/search
    const observedContainers = ['menuGrid', 'featuredMiniGrid', 'categoriesGrid', 'offersGrid'];
    const observers = [];

    observedContainers.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const mo = new MutationObserver(() => {
        bindInteractiveCardsAndButtons(el);
        animateCardTitlesIn(el);
      });
      mo.observe(el, { childList: true });
      observers.push(mo);
    });

    cleanupTasks.push(() => observers.forEach((mo) => mo.disconnect()));
  }

  // =========================================================================
  // 6. Hero Mouse-Reactive Parallax
  // =========================================================================
  function initHeroMouseParallax() {
    if (isTouchDevice) return;
    const hero = document.getElementById('home');
    if (!hero) return;

    const floatItems = hero.querySelectorAll('.float-item');
    const floatCards = hero.querySelectorAll('.hero-float-card');
    const blobs = hero.querySelectorAll('.hero-bg-shapes .blob');

    const onMove = (e) => {
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      floatItems.forEach((el, idx) => {
        const depth = (idx % 3 + 1) * 12;
        el.style.marginLeft = `${(nx * depth).toFixed(1)}px`;
        el.style.marginTop = `${(ny * depth).toFixed(1)}px`;
      });

      floatCards.forEach((el, idx) => {
        const depth = (idx + 1) * 8;
        el.style.marginLeft = `${(-nx * depth).toFixed(1)}px`;
        el.style.marginTop = `${(-ny * depth).toFixed(1)}px`;
      });

      blobs.forEach((el, idx) => {
        const depth = (idx + 1) * 18;
        el.style.transform = `translate3d(${(nx * depth).toFixed(1)}px, ${(ny * depth).toFixed(1)}px, 0)`;
      });
    };

    hero.addEventListener('mousemove', onMove, { passive: true });
    cleanupTasks.push(() => hero.removeEventListener('mousemove', onMove));
  }

  // =========================================================================
  // 7. Split-Text Helper (Preserves child tags like <br> and .text-gradient)
  // =========================================================================
  function splitElementText(el, mode = 'words') {
    if (!el || el.dataset.nbSplitDone) return [];
    el.dataset.nbSplitDone = '1';
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.classList.add('nb-split-wrap');

    const tokens = [];

    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue;
        if (!text || !text.trim()) return;
        const frag = document.createDocumentFragment();
        const parts = text.split(/(\s+)/);

        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          if (mode === 'chars') {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'nb-word';
            wordSpan.setAttribute('aria-hidden', 'true');
            for (const ch of part) {
              const charSpan = document.createElement('span');
              charSpan.className = 'nb-char nb-char-interactive';
              charSpan.textContent = ch;
              wordSpan.appendChild(charSpan);
              tokens.push(charSpan);
            }
            frag.appendChild(wordSpan);
          } else {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'nb-word';
            wordSpan.setAttribute('aria-hidden', 'true');
            wordSpan.textContent = part;
            frag.appendChild(wordSpan);
            tokens.push(wordSpan);
          }
        });

        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
        Array.from(node.childNodes).forEach(walk);
      }
    }

    Array.from(el.childNodes).forEach(walk);
    return tokens;
  }

  // =========================================================================
  // 8. GSAP + ScrollTrigger Advanced Title & Section Animations
  // =========================================================================
  function initGSAPAnimations() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Override CSS .reveal opacity so GSAP owns smooth scroll choreography
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));

    // --- HERO ENTRANCE CHOREOGRAPHY ---
    const heroTitle = document.querySelector('.hero-title');
    const heroChars = splitElementText(heroTitle, 'chars');

    const heroTl = gsap.timeline({ delay: 0.35, defaults: { ease: 'power3.out' } });

    heroTl
      .from('.hero-eyebrow', { y: 20, opacity: 0, filter: 'blur(6px)', duration: 0.6 })
      .from(
        heroChars,
        {
          y: 44,
          opacity: 0,
          rotateX: -75,
          scale: 0.85,
          filter: 'blur(8px)',
          stagger: 0.032,
          duration: 0.72,
          ease: 'back.out(1.6)'
        },
        '-=0.3'
      )
      .from('.hero-subtitle', { y: 24, opacity: 0, filter: 'blur(5px)', duration: 0.65 }, '-=0.4')
      .from('.hero-actions > *', { y: 22, opacity: 0, scale: 0.94, stagger: 0.12, duration: 0.55 }, '-=0.35')
      .from('.hero-trust', { y: 24, opacity: 0, duration: 0.6 }, '-=0.35')
      .from('.hero-image-frame', { scale: 0.84, opacity: 0, rotate: -6, duration: 0.9, ease: 'expo.out' }, 0.3)
      .from('.hero-float-card', { scale: 0.75, opacity: 0, y: 22, stagger: 0.14, duration: 0.65, ease: 'back.out(1.7)' }, 0.65)
      .from('.daily-tip-bar', { y: 26, opacity: 0, duration: 0.65 }, 0.85);

    // Hero Bowl Subtle Scroll Parallax
    gsap.to('.hero-image-frame', {
      yPercent: -8,
      ease: 'none',
      scrollTrigger: {
        trigger: '#home',
        start: 'top top',
        end: 'bottom top',
        scrub: 1.2
      }
    });

    // --- ADVANCED TITLE ANIMATIONS ACROSS ALL SECTIONS ---
    const titleStyles = ['3d-flip', 'blur-rise', 'wave-scale', 'slide-rotate'];
    document.querySelectorAll('.section-title, .section-title-sm, .newsletter-box h3').forEach((title, idx) => {
      const style = titleStyles[idx % titleStyles.length];
      const words = splitElementText(title, 'words');
      if (!words.length) return;

      const fromVars = {
        '3d-flip':      { y: 36, opacity: 0, rotateX: -70, transformOrigin: '50% 100%' },
        'blur-rise':    { y: 28, opacity: 0, filter: 'blur(10px)' },
        'wave-scale':   { y: 32, opacity: 0, scale: 0.82 },
        'slide-rotate': { y: 34, opacity: 0, rotateZ: 4, filter: 'blur(4px)' }
      }[style];

      gsap.from(words, {
        ...fromVars,
        duration: 0.75,
        stagger: 0.065,
        ease: 'power3.out',
        clearProps: 'filter',
        scrollTrigger: {
          trigger: title,
          start: 'top 88%',
          once: true
        }
      });
    });

    // Section tags & descriptions smooth slide-up
    document.querySelectorAll('.section-tag').forEach((tag) => {
      gsap.from(tag, {
        y: 18,
        scale: 0.9,
        opacity: 0,
        duration: 0.55,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: tag, start: 'top 90%', once: true }
      });
    });

    document.querySelectorAll('.section-desc').forEach((desc) => {
      gsap.from(desc, {
        y: 20,
        opacity: 0,
        duration: 0.65,
        ease: 'power2.out',
        scrollTrigger: { trigger: desc, start: 'top 90%', once: true }
      });
    });

    // --- SPOTLIGHT SECTION (#featured) ---
    gsap.from('#dishOfTheDayCard', {
      x: -44,
      opacity: 0,
      rotateY: 8,
      duration: 0.85,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#featured', start: 'top 82%', once: true }
    });

    gsap.from('.featured-side', {
      x: 44,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#featured', start: 'top 82%', once: true }
    });

    // --- CATEGORIES (10 Cards Staggered 3D Entrance) ---
    gsap.from('#categoriesGrid .category-card', {
      y: 40,
      opacity: 0,
      scale: 0.9,
      rotateX: 16,
      stagger: { each: 0.055, from: 'start' },
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: '#categoriesGrid', start: 'top 84%', once: true }
    });

    // --- MENU TOOLBAR & PRODUCT CARDS ---
    gsap.from('.menu-toolbar', {
      y: -22,
      opacity: 0,
      duration: 0.65,
      ease: 'power2.out',
      scrollTrigger: { trigger: '.menu-toolbar', start: 'top 88%', once: true }
    });

    gsap.from('#menuGrid .product-card', {
      y: 44,
      opacity: 0,
      scale: 0.94,
      stagger: { amount: 0.65, from: 'start' },
      duration: 0.6,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: '#menuGrid', start: 'top 86%', once: true }
    });

    // --- NUTRITION SECTION (Alternating 3D & Slide Entrances) ---
    document.querySelectorAll('.nutrition-card').forEach((card, i) => {
      const col = i % 3;
      gsap.from(card, {
        x: col === 0 ? -36 : col === 2 ? 36 : 0,
        y: col === 1 ? 42 : 20,
        opacity: 0,
        scale: 0.94,
        duration: 0.72,
        delay: (i % 3) * 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: card, start: 'top 88%', once: true }
      });
    });

    // --- SPECIAL OFFERS (3D Flip / Scale Rise) ---
    gsap.from('#offersGrid .offer-card', {
      y: 48,
      opacity: 0,
      rotateX: 14,
      scale: 0.93,
      stagger: 0.1,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: '#offersGrid', start: 'top 84%', once: true }
    });

    // --- ABOUT US (Clip-Path Image Reveal + Parallax + Staggered Highlights) ---
    const aboutImgWrap = document.querySelector('.about-img-wrap');
    if (aboutImgWrap) {
      gsap.from(aboutImgWrap, {
        clipPath: 'inset(12% 12% 12% 12% round 34px)',
        opacity: 0,
        scale: 0.94,
        duration: 0.95,
        ease: 'expo.out',
        scrollTrigger: { trigger: '#about', start: 'top 80%', once: true }
      });

      gsap.from('.about-badge-card', {
        scale: 0.65,
        opacity: 0,
        rotate: -8,
        duration: 0.7,
        delay: 0.3,
        ease: 'back.out(1.8)',
        scrollTrigger: { trigger: '#about', start: 'top 80%', once: true }
      });
    }

    gsap.from('.about-highlights li', {
      x: 32,
      opacity: 0,
      stagger: 0.12,
      duration: 0.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: '.about-highlights', start: 'top 88%', once: true }
    });

    gsap.from('.stats-grid .stat-box', {
      y: 28,
      scale: 0.88,
      opacity: 0,
      stagger: 0.09,
      duration: 0.6,
      ease: 'back.out(1.5)',
      scrollTrigger: { trigger: '.stats-grid', start: 'top 88%', once: true }
    });

    // --- CUSTOMER REVIEWS ---
    gsap.from('.reviews-slider-viewport', {
      y: 36,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#reviews', start: 'top 84%', once: true }
    });

    // --- CONTACT & FOOTER ---
    gsap.from('.contact-info .info-card, .btn-whatsapp', {
      x: -36,
      opacity: 0,
      stagger: 0.1,
      duration: 0.65,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#contact', start: 'top 82%', once: true }
    });

    gsap.from('.contact-form', {
      x: 36,
      opacity: 0,
      scale: 0.96,
      duration: 0.75,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#contact', start: 'top 82%', once: true }
    });

    gsap.from('.newsletter-box', {
      y: 34,
      opacity: 0,
      scale: 0.96,
      duration: 0.8,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.newsletter-box', start: 'top 90%', once: true }
    });

    // --- CARD TITLE SCROLL ANIMATIONS (All Cards Across Website) ---
    const cardTitleSelector = '.product-title, .category-body h3, .nutrition-card h3, .offer-body h3, .dotd-title, .mini-dish-info h4, .info-card h3, .contact-form h3';
    document.querySelectorAll(cardTitleSelector).forEach((title, idx) => {
      const words = splitElementText(title, 'words');
      if (!words.length) return;
      gsap.from(words, {
        y: 18,
        opacity: 0,
        filter: 'blur(5px)',
        rotateX: -35,
        duration: 0.55,
        stagger: 0.045,
        delay: (idx % 4) * 0.04,
        ease: 'power3.out',
        clearProps: 'filter,transform',
        scrollTrigger: {
          trigger: title,
          start: 'top 92%',
          once: true
        }
      });
    });

    cleanupTasks.push(() => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    });
  }

  function animateCardTitlesIn(container) {
    if (!container) return;
    const titles = container.querySelectorAll('.product-title, .category-body h3, .offer-body h3, .mini-dish-info h4');
    titles.forEach((t, i) => {
      t.classList.remove('nb-card-title-anim');
      t.style.animationDelay = `${Math.min(i * 45, 320)}ms`;
      void t.offsetWidth;
      t.classList.add('nb-card-title-anim');
    });
  }

  // =========================================================================
  // Bootstrap & Cleanup
  // =========================================================================
  function boot() {
    initScrollProgress();
    initAmbientBackground();
    initFallingFruits();
    initCustomCursor();
    bindInteractiveCardsAndButtons(document);
    initGlobalRippleAndDynamicObserver();
    initHeroMouseParallax();
    initGSAPAnimations();
  }

  if (document.readyState === 'complete') {
    boot();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      requestAnimationFrame(boot);
    });
  }

  window.addEventListener('pagehide', () => {
    cleanupTasks.forEach((fn) => {
      try { fn(); } catch { /* noop */ }
    });
  });
})();
