(function () {
  const STORAGE_KEY = 'codeagent.obsidianPrism.v2';

  const DEFAULT_PALETTES = [
    { id: 'default-light', group: 'default', name: '默认浅色', short: '浅色', dark: false, prism: false, swatches: ['#F6F5F8', '#FFFFFF', '#6920DC'] },
    { id: 'default-dark', group: 'default', name: '默认深色', short: '深色', dark: true, prism: false, swatches: ['#1F1F1F', '#1A1A1A', '#7B45E5'] },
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

  // Rasterize one repeating type sample. Only the wave animates on a click.
  document.documentElement.toggleAttribute('data-glyphs-off', localStorage.getItem('codeagent.glyphs') === 'off');
  const tile = document.createElement('canvas');
  tile.width = 640;
  tile.height = 180;
  const ink = tile.getContext('2d');
  if (ink) {
    ink.font = '20px monospace';
    const glyphs = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let seed = 73;
    for (let y = 23; y < tile.height; y += 30) {
      for (let x = 0; x < tile.width; x += 16) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        ink.fillText(glyphs[seed % glyphs.length], x, y);
      }
    }
    document.documentElement.style.setProperty('--launch-glyph-tile', 'url(' + tile.toDataURL() + ')');
  }
  document.addEventListener('click', event => {
    const surface = event.target.closest('.launch-surface');
    if (!surface || !ink || document.documentElement.hasAttribute('data-glyphs-off') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (event.target.closest('button,a,input,textarea,select,label,[role=menu],.launch-composer,.launch-idea,h1,h2')) return;
    const field = surface.querySelector('.launch-glyphs');
    const rect = field.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const radius = Math.min(340, Math.hypot(rect.width, rect.height) * 0.3);
    const wave = document.createElement('span');
    wave.className = 'launch-glyph-wave';
    Object.assign(wave.style, {left:(x-radius)+'px', top:(y-radius)+'px', width:2*radius+'px', height:2*radius+'px'});
    field.replaceChildren(wave);
    const motion = wave.animate([
      {transform:'scale(.07)', opacity:0},
      {transform:'scale(.23)', opacity:1, offset:.18},
      {transform:'scale(.68)', opacity:.68, offset:.58},
      {transform:'scale(1)', opacity:0}
    ], {
      duration:2800, easing:'ease-in-out'
    });
    motion.onfinish = () => wave.remove();
  }, true);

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
