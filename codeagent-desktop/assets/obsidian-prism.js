(function () {
  const STORAGE_KEY = 'codeagent.obsidianPrism.v2';

  const DEFAULT_PALETTES = [
    { id: 'default-light', group: 'default', name: '默认浅色', short: '浅色', dark: false, prism: false, swatches: ['#F6F5F8', '#FFFFFF', '#6920DC'] },
    { id: 'default-dark', group: 'default', name: '默认深色', short: '深色', dark: true, prism: false, swatches: ['#19191C', '#101013', '#7B45E5'] },
  ];

  const PRISM_PALETTES = [
    { id: 'obsidian', group: 'prism', name: 'Obsidian Dark', short: '曜石暗', dark: true, prism: true, swatches: ['#09090B', '#141418', '#669DF6'] },
    { id: 'warm', group: 'prism', name: 'Warm Charcoal', short: '暖炭暗', dark: true, prism: true, swatches: ['#10100F', '#1B1A18', '#D97757'] },
    { id: 'crystal', group: 'prism', name: 'Daylight Crystal', short: '冷晶浅', dark: false, prism: true, swatches: ['#E8EEF6', '#FFFFFF', '#2563EB'] },
    { id: 'alabaster', group: 'prism', name: 'Warm Alabaster', short: '暖石浅', dark: false, prism: true, swatches: ['#EBE6DC', '#FFFFFF', '#C25934'] },
  ];

  const ALL_PALETTES = [...DEFAULT_PALETTES, ...PRISM_PALETTES];

  const ACCENTS = [
    { id: 'prism', name: 'Prism', bg: 'conic-gradient(from 140deg,#4285F4,#9B72CB 110deg,#EA4335 210deg,#FBBC04 300deg,#4285F4)' },
    { id: 'cobalt', name: 'Cobalt', bg: '#4F8BFF' },
    { id: 'iris', name: 'Iris', bg: '#9B72CB' },
    { id: 'amber', name: 'Amber', bg: '#F2B84B' },
    { id: 'mono', name: 'Mono', bg: 'linear-gradient(135deg,#94A3B8,#334155)' },
  ];

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('codeagent.obsidianPrism.v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (ALL_PALETTES.some((p) => p.id === parsed.palette)) {
          return {
            palette: parsed.palette,
            accent: ACCENTS.some((a) => a.id === parsed.accent) ? parsed.accent : 'prism',
          };
        }
      }
    } catch (_) {}
    return { palette: 'obsidian', accent: 'prism' };
  }

  let state = loadState();
  let appearanceOpen = false;
  let isSyncing = false;

  function currentPalette() {
    return ALL_PALETTES.find((p) => p.id === state.palette) || PRISM_PALETTES[0];
  }

  function applyTheme(next) {
    state = { ...state, ...next };
    const html = document.documentElement;
    const pal = currentPalette();

    if (pal.prism) {
      html.removeAttribute('data-codearts-theme');
      html.setAttribute('data-prism-palette', pal.id);
      html.setAttribute('data-prism-mode', pal.dark ? 'dark' : 'light');
      if (state.accent && state.accent !== 'prism') {
        html.setAttribute('data-prism-accent', state.accent);
      } else {
        html.removeAttribute('data-prism-accent');
      }
    } else {
      html.removeAttribute('data-prism-palette');
      html.removeAttribute('data-prism-mode');
      html.removeAttribute('data-prism-accent');
      html.setAttribute('data-codearts-theme', pal.dark ? 'dark' : 'light');
    }

    if (pal.dark) {
      if (html.getAttribute('data-mode') !== 'dark') html.setAttribute('data-mode', 'dark');
    } else {
      if (html.hasAttribute('data-mode')) html.removeAttribute('data-mode');
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    syncAccountPanel();
  }

  function renderPaletteButtons(list) {
    const grid = document.createElement('div');
    grid.className = 'op-palette-grid';
    list.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'op-pal-btn' + (state.palette === p.id ? ' on' : '');
      b.setAttribute('data-palette', p.id);
      b.setAttribute('aria-pressed', String(state.palette === p.id));
      b.innerHTML =
        `<span class="op-pal-swatch">` +
        `<i style="flex:1;background:${p.swatches[0]}"></i>` +
        `<i style="flex:1.4;background:${p.swatches[1]}"></i>` +
        `<i style="flex:0.55;background:${p.swatches[2]}"></i>` +
        `</span>` +
        `<span class="op-pal-name">${p.short}</span>`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        applyTheme({ palette: p.id, accent: 'prism' });
      });
      grid.appendChild(b);
    });
    return grid;
  }

  function buildAppearanceDrawer() {
    const pal = currentPalette();
    const drawer = document.createElement('div');
    drawer.className = 'op-acct-drawer';
    drawer.id = 'op-acct-appearance';
    drawer.setAttribute('popover','auto');
    drawer.addEventListener('toggle', () => {
      if (drawer.isConnected && !drawer.matches(':popover-open')) {
        appearanceOpen = false;
        syncAccountPanel();
      }
    });
    drawer.setAttribute('data-stop', '');
    drawer.addEventListener('click', (e) => e.stopPropagation());

    const defLabel = document.createElement('div');
    defLabel.className = 'op-pop-label op-pop-label--first';
    defLabel.textContent = '默认';
    drawer.appendChild(defLabel);
    drawer.appendChild(renderPaletteButtons(DEFAULT_PALETTES));

    const prismLabel = document.createElement('div');
    prismLabel.className = 'op-pop-label';
    prismLabel.textContent = 'Obsidian';
    drawer.appendChild(prismLabel);
    drawer.appendChild(renderPaletteButtons(PRISM_PALETTES));

    const accWrap = document.createElement('div');
    accWrap.className = 'op-accent-section op-accent-inline' + (pal.prism ? '' : ' is-muted');

    const accLabel = document.createElement('span');
    accLabel.className = 'op-pop-label op-pop-label--inline';
    accLabel.textContent = '强调色';
    accWrap.appendChild(accLabel);

    const row = document.createElement('div');
    row.className = 'op-accent-row';
    ACCENTS.forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'op-acc-btn' + (state.accent === a.id ? ' on' : '');
      b.setAttribute('data-accent', a.id);
      b.setAttribute('aria-pressed', String(state.accent === a.id));
      b.setAttribute('title', a.name);
      b.setAttribute('aria-label', a.name);
      b.innerHTML = `<i class="op-acc-dot" style="background:${a.bg}"></i>`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = pal.prism ? { accent: a.id } : { palette: pal.dark ? 'obsidian' : 'crystal', accent: a.id };
        applyTheme(next);
      });
      row.appendChild(b);
    });
    accWrap.appendChild(row);
    drawer.appendChild(accWrap);

    return drawer;
  }

  function syncAccountPanel() {
    if (isSyncing) return;
    isSyncing = true;
    try {
      const row = document.querySelector('.acctp .acct-row[data-act="theme"]');
      if (!row) {
        appearanceOpen = false;
        return;
      }

      const pal = currentPalette();
      row.classList.toggle('op-row-open', appearanceOpen);
      if (row.getAttribute('aria-expanded') !== String(appearanceOpen)) {
        row.setAttribute('aria-expanded', String(appearanceOpen));
      }

      const val = row.querySelector('.val');
      if (val && val.dataset.opSynced !== pal.id) {
        const dot = pal.prism
          ? '<i class="op-prism-dot op-prism-dot--sm"></i>'
          : `<i class="op-def-dot" style="background:${pal.swatches[2]}"></i>`;
        val.dataset.opSynced = pal.id;
        val.innerHTML = `<span class="op-val-pill">${dot}${pal.name}</span>`;
      }

      let drawer = document.getElementById('op-acct-appearance');
      if (appearanceOpen) {
        if (!drawer) {
          drawer = buildAppearanceDrawer();
          row.insertAdjacentElement('afterend', drawer);
          drawer.showPopover();
          const panel = row.closest('.acctp').getBoundingClientRect();
          drawer.style.left = Math.max(4, panel.right + drawer.offsetWidth + 6 <= innerWidth ? panel.right + 4 : panel.left - drawer.offsetWidth - 4) + 'px';
          drawer.style.top = Math.max(4, Math.min(row.getBoundingClientRect().top, innerHeight - drawer.offsetHeight - 4)) + 'px';
        } else {
          drawer.querySelectorAll('.op-pal-btn').forEach((el) => {
            el.classList.toggle('on', el.getAttribute('data-palette') === state.palette);
            el.setAttribute('aria-pressed', String(el.classList.contains('on')));
          });
          drawer.querySelectorAll('.op-acc-btn').forEach((el) => {
            el.classList.toggle('on', el.getAttribute('data-accent') === state.accent);
            el.setAttribute('aria-pressed', String(el.classList.contains('on')));
          });
          const accSec = drawer.querySelector('.op-accent-section');
          if (accSec) accSec.classList.toggle('is-muted', !pal.prism);
        }
      } else if (drawer) {
        drawer.remove();
      }
    } finally {
      isSyncing = false;
    }
  }

  // Intercept click on the "外观" row in Personal Center
  document.addEventListener(
    'click',
    (e) => {
      const themeRow = e.target.closest && e.target.closest('.acctp .acct-row[data-act="theme"]');
      if (!themeRow) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      appearanceOpen = true;
      syncAccountPanel();
    },
    true
  );

  document.addEventListener('pointerover', e => {
    const row=e.target.closest('.acctp .acct-row');
    if(!row)return;
    appearanceOpen=row.dataset.act==='theme';
    syncAccountPanel();
  });
  document.addEventListener('keydown', e => {
    const row=document.querySelector('.acctp .acct-row[data-act="theme"]');
    if(row && e.target===row && e.key==='ArrowRight'){
      e.preventDefault(); appearanceOpen=true; syncAccountPanel();
      document.querySelector('#op-acct-appearance button')?.focus();
    }else if(e.key==='ArrowLeft' && e.target.closest('#op-acct-appearance')){
      e.preventDefault(); appearanceOpen=false; syncAccountPanel(); row?.focus();
    }
  });

  // Apply theme immediately to prevent flash
  applyTheme(state);

  function init() {
    // Guard data-mode against legacy host scripts resetting it on route change
    const htmlObs = new MutationObserver(() => {
      const pal = currentPalette();
      const html = document.documentElement;
      if (pal.dark && html.getAttribute('data-mode') !== 'dark') {
        html.setAttribute('data-mode', 'dark');
      } else if (!pal.dark && html.hasAttribute('data-mode')) {
        html.removeAttribute('data-mode');
      }
      if (pal.prism) {
        const expectedMode = pal.dark ? 'dark' : 'light';
        if (html.getAttribute('data-prism-mode') !== expectedMode) {
          html.setAttribute('data-prism-mode', expectedMode);
        }
      }
    });
    htmlObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mode', 'data-prism-mode'],
    });

    // Enhance .acctp whenever Personal Center opens (debounced & guarded)
    let syncTimer = null;
    const bodyObs = new MutationObserver(() => {
      if (isSyncing) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        const row = document.querySelector('.acctp .acct-row[data-act="theme"]');
        if (row) {
          syncAccountPanel();
        } else {
          appearanceOpen = false;
        }
      }, 16);
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    syncAccountPanel();
  }

  // Living 60fps HiDPI Interactive Glyph Field on the New Task (.launch-surface) canvas
  document.documentElement.toggleAttribute('data-glyphs-off', localStorage.getItem('codeagent.glyphs') === 'off');

  const GLYPH_BASE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const GLYPH_ACTIVE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const CELL_X = 6.6;
  const CELL_Y = 10.8;
  let gfCanvas = null;
  let gfCtx = null;
  let gfRaf = 0;
  let gfW = 0;
  let gfH = 0;
  let gfCols = 0;
  let gfRows = 0;
  let gfSeeds = null;
  const gfPtr = { tx: -9999, ty: -9999, x: -9999, y: -9999, active: 0, targetActive: 0 };
  const gfRipples = [];

  function parseHexOrRgb(str, fallback) {
    if (!str) return fallback;
    const s = str.trim();
    if (s.startsWith('#')) {
      const h = s.slice(1);
      if (h.length === 3) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16)];
      if (h.length >= 6) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
    }
    const m = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (m) return [+m[1], +m[2], +m[3]];
    return fallback;
  }

  function ensureGlyphField() {
    if (document.documentElement.hasAttribute('data-glyphs-off') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (gfRaf) { cancelAnimationFrame(gfRaf); gfRaf = 0; }
      return;
    }
    const field = document.querySelector('.launch-surface .launch-glyphs');
    if (!field) {
      if (gfRaf) { cancelAnimationFrame(gfRaf); gfRaf = 0; }
      gfCanvas = null;
      gfCtx = null;
      return;
    }
    if (!gfCanvas || !gfCanvas.isConnected || gfCanvas.parentElement !== field) {
      gfCanvas = document.createElement('canvas');
      gfCanvas.className = 'launch-glyph-canvas';
      field.replaceChildren(gfCanvas);
      gfCtx = gfCanvas.getContext('2d', { alpha: true });
      gfW = 0;
    }
    if (!gfRaf) gfRaf = requestAnimationFrame(renderGlyphFrame);
  }

  function resizeGlyphCanvas(rect) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === gfW && h === gfH) return;
    gfW = w;
    gfH = h;
    gfCanvas.width = Math.round(w * dpr);
    gfCanvas.height = Math.round(h * dpr);
    gfCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cellX = CELL_X;
    const cellY = CELL_Y;
    gfCols = Math.ceil(w / cellX) + 1;
    gfRows = Math.ceil(h / cellY) + 1;
    const total = gfCols * gfRows;
    gfSeeds = new Uint32Array(total);
    let seed = 1337;
    for (let i = 0; i < total; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      gfSeeds[i] = seed;
    }
  }

  function renderGlyphFrame(now) {
    gfRaf = 0;
    if (!gfCanvas || !gfCanvas.isConnected || document.documentElement.hasAttribute('data-glyphs-off')) return;
    const rect = gfCanvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      gfRaf = requestAnimationFrame(renderGlyphFrame);
      return;
    }
    resizeGlyphCanvas(rect);

    const t = now * 0.001;
    // Silky damped pointer inertia
    if (gfPtr.targetActive > 0) {
      if (gfPtr.x < -1000) { gfPtr.x = gfPtr.tx; gfPtr.y = gfPtr.ty; }
      gfPtr.x += (gfPtr.tx - gfPtr.x) * 0.14;
      gfPtr.y += (gfPtr.ty - gfPtr.y) * 0.14;
    }
    gfPtr.active += (gfPtr.targetActive - gfPtr.active) * 0.09;

    // Theme-adaptive ink + brand accent
    const pal = currentPalette();
    const cs = getComputedStyle(document.documentElement);
    const accentRgb = parseHexOrRgb(
      cs.getPropertyValue('--op-primary') || cs.getPropertyValue('--md-brand-solid'),
      pal.dark ? [138, 180, 248] : [105, 32, 220]
    );
    const baseRgb = pal.dark ? [208, 214, 236] : [132, 124, 162];
    const baseMinA = pal.dark ? 0.014 : 0.018;
    const baseAmpA = pal.dark ? 0.068 : 0.072;
    const hotMaxA = pal.dark ? 0.42 : 0.34;

    // Prune finished ripples
    for (let i = gfRipples.length - 1; i >= 0; i--) {
      if (now - gfRipples[i].t0 > gfRipples[i].dur) gfRipples.splice(i, 1);
    }

    const ctx = gfCtx;
    ctx.clearRect(0, 0, gfW, gfH);

    // Subtle bottom-up atmospheric mist (light whisper of brand tint at bottom)
    const mist = ctx.createRadialGradient(gfW * 0.46, gfH * 1.08, 20, gfW * 0.46, gfH * 1.08, Math.max(gfW, gfH) * 0.62);
    mist.addColorStop(0, `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},${pal.dark ? 0.055 : 0.048})`);
    mist.addColorStop(0.45, `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},${pal.dark ? 0.018 : 0.016})`);
    mist.addColorStop(1, `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},0)`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, gfW, gfH);

    // Subtle silky optical halo under pointer
    if (gfPtr.active > 0.02) {
      const grad = ctx.createRadialGradient(gfPtr.x, gfPtr.y, 0, gfPtr.x, gfPtr.y, 185);
      grad.addColorStop(0, `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},${(0.075 * gfPtr.active).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(gfPtr.x - 190, gfPtr.y - 190, 380, 380);
    }

    ctx.font = '400 9px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cellX = CELL_X;
    const cellY = CELL_Y;
    const spotR = 175;
    const spotR2 = spotR * spotR;

    // Precompute quantized ambient alpha buckets for locked 60fps
    const ambientStyles = new Array(16);
    for (let b = 0; b < 16; b++) {
      const a = baseMinA + (b / 15) * baseAmpA;
      ambientStyles[b] = `rgba(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]},${a.toFixed(3)})`;
    }

    let lastStyle = '';
    for (let r = 0; r < gfRows; r++) {
      const y = r * cellY + cellY * 0.5;
      const yNorm = y / gfH;
      // Soft cloud-like interference waves (creates organic shimmering patches like silk mist)
      const rS1 = Math.sin(r * 0.09 - t * 0.38);
      const rC2 = Math.cos(r * 0.055 + t * 0.24) * 1.4;
      for (let c = 0; c < gfCols; c++) {
        const x = c * cellX + cellX * 0.5;
        const idx = r * gfCols + c;
        const s = gfSeeds[idx];

        const cloud = 0.5 + 0.5 * Math.sin(c * 0.068 + rC2 - t * 0.62) * Math.cos(c * 0.042 - r * 0.06 + t * 0.31 + rS1);
        const vertBoost = 0.55 + yNorm * 0.55;

        let energy = 0;
        if (gfPtr.active > 0.01) {
          const dx = x - gfPtr.x;
          const dy = y - gfPtr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < spotR2) {
            const k = 1 - Math.sqrt(d2) / spotR;
            energy = k * k * gfPtr.active * 0.9;
          }
        }

        for (let i = 0; i < gfRipples.length; i++) {
          const rp = gfRipples[i];
          const p = (now - rp.t0) / rp.dur;
          if (p < 0) continue;
          const ease = 1 - Math.pow(1 - p, 2.5);
          const curR = rp.maxR * ease;
          const dist = Math.hypot(x - rp.x, y - rp.y);
          const diff = Math.abs(dist - curR);
          if (diff < rp.band) {
            const env = Math.sin(p * Math.PI);
            const ring = Math.cos((diff / rp.band) * Math.PI * 0.5);
            const eVal = ring * ring * env * rp.strength;
            if (eVal > energy) energy = eVal;
          }
        }

        let ch;
        let style;
        if (energy > 0.03) {
          const alpha = (baseMinA + cloud * baseAmpA) * vertBoost + energy * hotMaxA;
          const mix = Math.min(1, energy * 1.15);
          const R = Math.round(baseRgb[0] + (accentRgb[0] - baseRgb[0]) * mix);
          const G = Math.round(baseRgb[1] + (accentRgb[1] - baseRgb[1]) * mix);
          const B = Math.round(baseRgb[2] + (accentRgb[2] - baseRgb[2]) * mix);
          style = `rgba(${R},${G},${B},${alpha.toFixed(3)})`;
          if (energy > 0.22) {
            const phase = Math.floor(t * (7 + (s & 3)) + (s >>> 8));
            ch = GLYPH_ACTIVE[phase % GLYPH_ACTIVE.length];
          } else {
            ch = GLYPH_BASE[s % GLYPH_BASE.length];
          }
        } else {
          const bucket = Math.max(0, Math.min(15, Math.round(cloud * vertBoost * 13)));
          style = ambientStyles[bucket];
          const slowDrift = (s & 31) === 0 ? Math.floor(t * 0.45 + (s >>> 5)) : s;
          ch = GLYPH_BASE[slowDrift % GLYPH_BASE.length];
        }

        if (style !== lastStyle) {
          ctx.fillStyle = style;
          lastStyle = style;
        }
        ctx.fillText(ch, x, y);
      }
    }

    gfRaf = requestAnimationFrame(renderGlyphFrame);
  }

  document.addEventListener('pointermove', (event) => {
    const surface = event.target.closest && event.target.closest('.launch-surface');
    if (!surface || !gfCanvas) {
      gfPtr.targetActive = 0;
      return;
    }
    const rect = gfCanvas.getBoundingClientRect();
    gfPtr.tx = event.clientX - rect.left;
    gfPtr.ty = event.clientY - rect.top;
    gfPtr.targetActive = 1;
  }, { passive: true });

  document.addEventListener('pointerleave', () => { gfPtr.targetActive = 0; });

  document.addEventListener('click', (event) => {
    const surface = event.target.closest && event.target.closest('.launch-surface');
    if (!surface || !gfCanvas || document.documentElement.hasAttribute('data-glyphs-off')) return;
    if (event.target.closest('button,a,input,textarea,select,label,[role=menu],.launch-composer,.launch-idea,h1,h2')) return;
    const rect = gfCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const maxR = Math.min(460, Math.hypot(rect.width, rect.height) * 0.44);
    gfRipples.push({ x, y, t0: performance.now(), dur: 1950, maxR, band: 76, strength: 1.0 });
    gfRipples.push({ x, y, t0: performance.now() + 140, dur: 2200, maxR: maxR * 0.78, band: 54, strength: 0.58 });
  }, true);

  // Subtle resonance pulse when typing inside the New Task composer
  let lastTypePulse = 0;
  document.addEventListener('input', (event) => {
    if (!gfCanvas || !event.target || !event.target.closest('.launch-composer')) return;
    const now = performance.now();
    if (now - lastTypePulse < 420) return;
    lastTypePulse = now;
    const rect = gfCanvas.getBoundingClientRect();
    const cRect = event.target.closest('.launch-composer').getBoundingClientRect();
    gfRipples.push({
      x: cRect.left - rect.left + cRect.width * 0.5,
      y: cRect.top - rect.top + cRect.height * 0.5,
      t0: now,
      dur: 1500,
      maxR: Math.max(260, cRect.width * 0.65),
      band: 62,
      strength: 0.42,
    });
  });

  // Watch DOM updates to mount/pause the glyph canvas cleanly when navigating
  const gfMountObs = new MutationObserver(() => ensureGlyphField());
  document.addEventListener('DOMContentLoaded', () => {
    ensureGlyphField();
    gfMountObs.observe(document.body, { childList: true, subtree: true });
  });
  if (document.readyState !== 'loading') {
    ensureGlyphField();
    gfMountObs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.obsidianPrism = {
    palettes: ALL_PALETTES.map(({id,name}) => ({id,name})),
    setPalette: (palette) => applyTheme({ palette }),
    setAccent: (accent) => applyTheme({ accent }),
    getState: () => ({ ...state }),
  };
})();
