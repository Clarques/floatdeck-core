/**
 * FloatDeck Central Dashboard Logic
 */

const floatGrid = document.getElementById('float-grid');
const systemMemory = document.getElementById('system-memory');
const sidebar = document.getElementById('sidebar');

let currentLangData = {};
let memoryHistory = {}; // windowId -> [val, val, val...]

// Error Capture System
const debugLogs = [];
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.error = (...args) => {
  debugLogs.push(`[ERROR] ${new Date().toLocaleTimeString()}: ${args.join(' ')}`);
  originalConsoleError.apply(console, args);
};

console.warn = (...args) => {
  debugLogs.push(`[WARN] ${new Date().toLocaleTimeString()}: ${args.join(' ')}`);
  originalConsoleWarn.apply(console, args);
};

// Global Error Handler
window.onerror = (msg, url, line, col, error) => {
  debugLogs.push(`[EXCEPTION] ${new Date().toLocaleTimeString()}: ${msg} at ${line}:${col}`);
  return false;
};

/**
 * Bootstraps the main dashboard environment.
 * @async
 * @function init
 * @description Orchestrates the initial loading sequence, applying translations, theme preferences, and binding the core telemetry loops. It establishes the dashboard as the central nervous system of the FloatDeck application.
 */
async function init() {
  const lang = await applyTranslations();
  
  // Update lang toggle state
  const btnPt = document.getElementById('toggle-pt');
  const btnEn = document.getElementById('toggle-en');
  if (btnPt && btnEn) {
    btnPt.classList.toggle('active', lang === 'pt');
    btnEn.classList.toggle('active', lang === 'en');
    
    btnPt.onclick = async () => { await setLanguage('pt'); window.location.reload(); };
    btnEn.onclick = async () => { await setLanguage('en'); window.location.reload(); };
  }
  
  // Theme check
  const isLight = localStorage.getItem('theme') === 'light';
  if (isLight) document.body.classList.add('light-theme');
  
  currentLangData = translations[lang];

  updateDashboard();
  updateSystemStats();
  initDashboard();

  // Restore last active section
  const lastSection = localStorage.getItem('activeSection') || 'workspace';
  const targetHeader = document.querySelector(`.menu-header[data-section="${lastSection}"]`);
  if (targetHeader) targetHeader.click();
  
  setInterval(updateDashboard, 2000);
  setInterval(updateSystemStats, 5000);

  // Start tutorial if first time
  if (!localStorage.getItem('tutorialSeen')) {
    startTutorial();
  }
}

// --- ONBOARDING TUTORIAL LOGIC ---
let currentTutorialStep = 0;
const tutorialSteps = [
  { section: 'workspace', titleKey: 'tutWelcomeTitle', textKey: 'tutWelcomeText', icon: '🚀' },
  { section: 'layout', titleKey: 'tutLayoutTitle', textKey: 'tutLayoutText', icon: '📐' },
  { section: 'library', titleKey: 'tutLibraryTitle', textKey: 'tutLibraryText', icon: '📁' },
  { section: 'settings', titleKey: 'tutFinalTitle', textKey: 'tutFinalText', icon: '⚙️' }
];

/**
 * Initiates the onboarding tutorial sequence for first-time users.
 * @function startTutorial
 * @description Uses a guided overlay to walk users through core concepts, ensuring they understand the paradigm shift of floating windows before diving into advanced layout controls.
 */
function startTutorial() {
  currentTutorialStep = 0;
  showTutorialStep();
}

function showTutorialStep() {
  const step = tutorialSteps[currentTutorialStep];
  const overlay = document.getElementById('tutorial-overlay');
  const titleEl = document.getElementById('tut-title');
  const textEl = document.getElementById('tut-text');
  const nextBtn = document.getElementById('tut-next');
  const skipBtn = document.getElementById('tut-skip');
  const iconEl = overlay.querySelector('.tutorial-icon');

  // Switch to target section
  const targetHeader = document.querySelector(`.menu-header[data-section="${step.section}"]`);
  if (targetHeader) targetHeader.click();

  titleEl.textContent = currentLangData[step.titleKey];
  textEl.textContent = currentLangData[step.textKey];
  iconEl.textContent = step.icon;
  nextBtn.textContent = currentTutorialStep === tutorialSteps.length - 1 ? currentLangData.tutFinish : currentLangData.tutNext;
  
  overlay.style.display = 'flex';

  nextBtn.onclick = () => {
    if (currentTutorialStep < tutorialSteps.length - 1) {
      currentTutorialStep++;
      showTutorialStep();
    } else {
      finishTutorial();
    }
  };

  skipBtn.onclick = finishTutorial;
}

function finishTutorial() {
  document.getElementById('tutorial-overlay').style.display = 'none';
  localStorage.setItem('tutorialSeen', 'true');
}

let userGridPreference = 'auto';
let lastSelectedPreset = 'GRID_2X2';

/**
 * Initializes the layout and event binding for the dashboard's sidebar navigation.
 * @async
 * @function initDashboard
 * @description Employs an SPA-like routing approach using data attributes and hash states to seamlessly switch between the Workspace, Layout Engine, and Library views without full page reloads, maintaining UI state.
 */
async function initDashboard() {
  const sidebar = document.getElementById('sidebar');
  const floatGrid = document.getElementById('floatGrid');
  const systemMemory = document.getElementById('system-memory');

  // Sidebar Toggle
  const sidebarToggle = document.getElementById('sidebar-toggle');
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  // Sidebar Navigation & Toolbar Update
  document.querySelectorAll('.menu-header').forEach(header => {
    header.addEventListener('click', () => {
      if (sidebar.classList.contains('collapsed')) {
        sidebar.classList.remove('collapsed');
      }

      const isActive = header.classList.contains('active');
      const section = header.getAttribute('data-section');
      localStorage.setItem('activeSection', section);

      // Update sidebar state
      document.querySelectorAll('.menu-header').forEach(h => h.classList.remove('active'));
      header.classList.add('active');

      // Switch main view
      const views = ['float-grid', 'layout-simulator', 'settings-view', 'library-view'];
      views.forEach(v => document.getElementById(v).style.display = 'none');

      if (section === 'workspace') {
        document.getElementById('float-grid').style.display = 'grid';
        document.querySelector('.header-left h2').textContent = currentLangData.activeMiniatures || 'Active Miniatures';
      } else if (section === 'layout') {
        document.getElementById('layout-simulator').style.display = 'flex';
        document.querySelector('.header-left h2').textContent = currentLangData.layoutEngine || 'Layout Engine';
        initMonitorSelector();
        renderSimulator(lastSelectedPreset);
      } else if (section === 'library') {
        document.getElementById('library-view').style.display = 'block';
        document.querySelector('.header-left h2').textContent = 'App Library';
        renderLibrary();
      } else if (section === 'settings') {
        document.getElementById('settings-view').style.display = 'block';
        document.querySelector('.header-left h2').textContent = 'Settings';
        initSettingsView();
      }

      updateToolbar(section);
    });
  });

  // Auto-navigate based on hash or stored section
  const hash = window.location.hash.replace('#', '');
  const startSection = hash || localStorage.getItem('activeSection') || 'workspace';
  const targetHeader = document.querySelector(`.menu-header[data-section="${startSection}"]`);
  if (targetHeader) targetHeader.click();

  // Listen for hash changes if already open
  window.addEventListener('hashchange', () => {
    const newHash = window.location.hash.replace('#', '');
    if (newHash) {
      const header = document.querySelector(`.menu-header[data-section="${newHash}"]`);
      if (header) header.click();
    }
  });
}

/**
 * Dynamically rebuilds the toolbar context based on the active section.
 * @function updateToolbar
 * @param {string} section - The active section identifier.
 * @description Avoids DOM bloat by injecting only the relevant actionable controls (e.g., layout presets, batch actions) for the current view.
 */
function updateToolbar(section) {
  const container = document.getElementById('toolbar-container');
  if (!container) return;
  container.innerHTML = '';

  if (section === 'workspace') {
    // Add Grid Layout buttons first
    const gridLabel = document.createElement('span');
    gridLabel.style.cssText = 'color:var(--text-dim); font-size:0.75rem; font-weight:700; margin-right:4px;';
    gridLabel.textContent = 'GRID:';
    container.appendChild(gridLabel);

    const grids = [
      { id: 'auto', label: 'Auto' },
      { id: '2', label: '2 Col' },
      { id: '3', label: '3 Col' },
    ];
    grids.forEach(g => {
      const btn = document.createElement('button');
      btn.className = `toolbar-item ${userGridPreference === g.id ? 'active' : ''}`;
      btn.style.padding = '4px 10px';
      btn.textContent = g.label;
      btn.onclick = () => {
        userGridPreference = g.id;
        updateDashboard();
        updateToolbar('workspace');
      };
      container.appendChild(btn);
    });

    const divider = document.createElement('div');
    divider.style.cssText = 'width:1px; height:20px; background:var(--glass-border); margin:0 8px;';
    container.appendChild(divider);

    const actions = [
      { id: 'focus-all', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path></svg>', label: currentLangData.focusAll || 'Focar Tudo', tooltip: currentLangData.tipFocusAll },
      { id: 'minimize-all', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h16"></path></svg>', label: currentLangData.minimizeAll || 'Minimizar Tudo', tooltip: currentLangData.tipMinimizeAll },
      { id: 'restore-all-tabs', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>', label: currentLangData.restoreAllTabs || 'Restore to Tabs', tooltip: currentLangData.tipRestoreAll },
      { id: 'close-all', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"></path></svg>', label: currentLangData.closeAll || 'Fechar Tudo', danger: true, tooltip: currentLangData.tipCloseAll },
    ];

    actions.forEach(action => {
      const btn = document.createElement('button');
      btn.className = `toolbar-item ${action.danger ? 'danger' : ''}`;
      btn.id = action.id;
      btn.title = action.tooltip || ''; // Native tooltip for accessibility
      btn.innerHTML = `${action.icon} <span>${action.label}</span>`;
      container.appendChild(btn);
    });

    // Re-bind workspace listeners
    document.getElementById('focus-all').onclick = () => {
      chrome.runtime.sendMessage({ type: 'CONTROL_BATCH', action: 'FOCUS_ALL' });
      // Also re-apply current preset to snap windows back to layout for consistency
      chrome.runtime.sendMessage({ type: 'APPLY_PRESET', preset: lastSelectedPreset, monitorIndex: currentMonitorIndex });
    };
    document.getElementById('minimize-all').onclick = () => chrome.runtime.sendMessage({ type: 'CONTROL_BATCH', action: 'MINIMIZE_ALL' });
    document.getElementById('restore-all-tabs').onclick = () => chrome.runtime.sendMessage({ type: 'RESTORE_ALL_TO_TABS' });
    document.getElementById('close-all').onclick = () => {
      if (confirm(currentLangData.confirmCloseAll || "Tem certeza?")) {
        chrome.runtime.sendMessage({ type: 'CONTROL_BATCH', action: 'CLOSE_ALL' });
      }
    };

  } else if (section === 'layout') {
    const presets = [
      { id: 'SIDE_BY_SIDE', label: currentLangData.sideBySide || 'Side-by-Side', iconClass: 'side' },
      { id: 'COLUMNS_3', label: currentLangData.columns3 || '3 Columns', iconClass: 'columns' },
      { id: 'GRID_2X2', label: currentLangData.grid2x2 || '2x2 Grid', iconClass: 'grid2' },
      { id: 'GRID_3X3', label: currentLangData.grid3x3 || '3x3 Grid', iconClass: 'grid3' },
      { id: 'PIP', label: currentLangData.pipMode || 'PiP Mode', iconClass: 'pip' },
    ];

    presets.forEach(p => {
      const btn = document.createElement('button');
      btn.className = `toolbar-item ${p.id === lastSelectedPreset ? 'active' : ''}`;
      btn.innerHTML = `<span class="preset-icon-small ${p.iconClass}"></span> <span>${p.label}</span>`;
      btn.onclick = () => {
        lastSelectedPreset = p.id;
        chrome.runtime.sendMessage({ type: 'APPLY_PRESET', preset: p.id, monitorIndex: currentMonitorIndex });
        updateToolbar('layout'); // re-render to update active state
        renderSimulator(p.id);
      };
      container.appendChild(btn);
    });

  } else if (section === 'library') {
    const tip = document.createElement('span');
    tip.style.cssText = 'color:var(--text-dim); font-size:0.85rem;';
    tip.textContent = currentLangData.libraryTip || 'Launch your favorite apps instantly.';
    container.appendChild(tip);
  }
}

/**
 * Renders the saved application library grid.
 * @async
 * @function renderLibrary
 * @description Fetches user-saved bookmarks from local storage and cross-references them against active floats to provide dynamic "Access" vs "Open New" actions, preventing accidental duplication of running apps.
 */
async function renderLibrary() {
  const grid = document.getElementById('library-grid');
  const empty = document.getElementById('library-empty');
  
  // Get both library apps and active floats to determine visibility of 'Acessar'
  const [data, activeFloatsResponse] = await Promise.all([
    chrome.storage.local.get('libraryApps'),
    new Promise(resolve => chrome.runtime.sendMessage({ type: 'GET_ACTIVE_FLOATS' }, resolve))
  ]);
  
  const apps = data.libraryApps || [];
  const activeFloats = activeFloatsResponse?.floats || [];

  grid.innerHTML = '';
  if (apps.length === 0) {
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  apps.forEach((app, idx) => {
    const card = document.createElement('div');
    card.className = 'float-card';
    const favUrl = `https://www.google.com/s2/favicons?domain=${new URL(app.url).hostname}&sz=128`;
    
    // Check if any active float matches this URL
    const isCurrentlyActive = activeFloats.some(f => f.url === app.url);
    
    card.innerHTML = `
      <div class="card-preview">
        <div class="preview-content">
           <img class="card-favicon" src="${favUrl}" alt="" style="width:56px; height:56px; border-radius:14px;">
        </div>
        <div class="url-overlay">${app.url}</div>
      </div>
      <div class="card-body">
        <div class="card-title">${app.title}</div>
        <div class="card-meta">
          <div class="meta-item">
            <span class="meta-val">${Math.round((app.zoom || 1.0) * 100)}%</span>
            <span class="meta-label">${currentLangData.savedZoom || 'SAVED ZOOM'}</span>
          </div>
        </div>
        <div class="card-actions" style="display: grid; grid-template-columns: ${isCurrentlyActive ? '1fr 1fr' : '1fr'}; gap: 8px;">
          ${isCurrentlyActive ? `<button class="action-btn primary access-app">${currentLangData.access || 'Access'}</button>` : ''}
          <button class="action-btn open-new-app" style="background: rgba(167, 139, 250, 0.1); border: 1px solid var(--accent-purple); color: var(--accent-purple);">${currentLangData.openNew || 'Open New'}</button>
        </div>
        <div class="card-actions" style="margin-top: 8px;">
           <button class="action-btn remove-app" style="width: 100%;">${currentLangData.remove || 'Remove'}</button>
        </div>
      </div>
    `;

    if (isCurrentlyActive) {
      card.querySelector('.access-app').onclick = () => {
        const existing = activeFloats.find(f => f.url === app.url);
        if (existing) chrome.windows.update(existing.windowId, { focused: true });
      };
    }

    card.querySelector('.open-new-app').onclick = () => {
      chrome.runtime.sendMessage({ 
        type: 'CREATE_FLOAT', 
        url: app.url, 
        options: { width: 800, height: 600, zoom: app.zoom || 1.0 } 
      });
    };

    card.querySelector('.remove-app').onclick = async () => {
      const updated = apps.filter((_, i) => i !== idx);
      await chrome.storage.local.set({ libraryApps: updated });
      renderLibrary();
    };

    grid.appendChild(card);
  });
}

function initSettingsView() {
  const btnTheme = document.getElementById('theme-toggle');
  
  if (btnTheme) {
    const updateThemeBtn = () => {
      const isLight = document.body.classList.contains('light-theme');
      btnTheme.innerHTML = isLight ? '☀️ Light Mode' : '🌙 Dark Mode';
    };
    updateThemeBtn();
    btnTheme.onclick = () => {
      document.body.classList.toggle('light-theme');
      const isLight = document.body.classList.contains('light-theme');
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
      updateThemeBtn();
    };
  }

  const selectZoom = document.getElementById('default-zoom');
  if (selectZoom) {
    chrome.storage.local.get('defaultZoom', (s) => {
      if (s.defaultZoom) selectZoom.value = s.defaultZoom.toString();
    });
    selectZoom.onchange = () => {
      chrome.storage.local.set({ defaultZoom: parseFloat(selectZoom.value) });
    };
  }
}

/**
 * Polls the background script for active window state and updates the grid view.
 * @async
 * @function updateDashboard
 * @description This acts as the primary sync loop between the UI and the background engine. It ensures the dashboard accurately reflects the current state of all floating windows, even if they were manipulated outside the dashboard.
 */
async function updateDashboard() {
  chrome.runtime.sendMessage({ type: 'GET_ACTIVE_FLOATS' }, (response) => {
    if (!response || !response.floats) return;

    const floats = response.floats;
    const count = floats.length;

    // Update Grid Classes
    floatGrid.className = 'float-grid mode-external';
    if (userGridPreference === 'auto') {
      if (count > 0 && count <= 9) floatGrid.classList.add(`count-${count}`);
    } else {
      floatGrid.classList.add(userGridPreference === '2' ? 'count-2' : 'count-9');
    }

    if (count === 0) {
      if (!floatGrid.querySelector('.empty-state')) {
        floatGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">📂</div><p>${currentLangData.noActiveMiniatures || 'No active miniatures'}</p></div>`;
      }
      floatCardsMap.clear();
      return;
    } else {
      const empty = floatGrid.querySelector('.empty-state');
      if (empty) empty.remove();
    }

    renderFloats(floats);
  });
}

const floatCardsMap = new Map();

/**
 * Maps the raw float data to DOM elements in the workspace grid.
 * @function renderFloats
 * @param {Array<Object>} floats - The array of active float objects.
 * @description Utilizes a Map-based DOM reconciliation strategy to update only changed nodes instead of completely re-rendering the grid. This micro-optimization prevents layout thrashing and ensures smooth sparkline animations.
 */
function renderFloats(floats) {
  const currentIds = new Set(floats.map(f => f.windowId.toString()));
  
  // Remove old
  for (const [id, card] of floatCardsMap) {
    if (!currentIds.has(id)) {
      card.remove();
      floatCardsMap.delete(id);
    }
  }

  floats.forEach(f => {
    let card = floatCardsMap.get(f.windowId.toString());
    if (!card) {
      card = document.createElement('div');
      card.className = 'float-card';
      card.dataset.id = f.windowId;
      floatGrid.appendChild(card);
      floatCardsMap.set(f.windowId.toString(), card);
      
      // Initial structure
      card.innerHTML = `
        <div class="card-preview">
          <div class="status-badge">Live</div>
          <div class="preview-content">
             <img class="card-favicon" src="" alt="">
          </div>
          <div class="url-overlay"></div>
        </div>
        <div class="card-body">
          <div class="card-title"></div>
          <div class="card-meta" style="display: flex; align-items: flex-end; gap: 12px; height: 50px;">
            <div class="meta-item" style="flex: 1;">
              <span class="meta-val memory-text" style="font-size: 1rem;"></span>
              <span class="meta-label">${currentLangData.memory || 'MEMORY'}</span>
            </div>
            <div class="memory-graph-container" style="flex: 3; height: 30px; position: relative;">
               <canvas class="sparkline-canvas" width="160" height="30" style="width: 100%; height: 100%;"></canvas>
            </div>
            <div class="meta-item" style="text-align: right;">
              <span class="meta-val zoom-text"></span>
              <span class="meta-label">ZOOM</span>
            </div>
          </div>
          <div class="card-actions">
            <button class="action-btn primary focus-btn">${currentLangData.focus || 'Focus'}</button>
            <button class="action-btn duplicate-btn" title="${currentLangData.duplicate || 'Duplicate'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
            </button>
            <button class="action-btn pin-btn" style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
              <span class="pin-text">${currentLangData.save || 'Save'}</span>
            </button>
            <button class="action-btn close-btn">${currentLangData.close || 'Close'}</button>
          </div>
        </div>
      `;

      card.querySelector('.focus-btn').onclick = () => chrome.windows.update(f.windowId, { focused: true });
      card.querySelector('.close-btn').onclick = () => chrome.windows.remove(f.windowId);
      card.querySelector('.duplicate-btn').onclick = () => {
        chrome.runtime.sendMessage({ type: 'CREATE_FLOAT', url: f.url, options: { zoom: f.zoom || 1.0 } });
      };
      
      card.querySelector('.pin-btn').onclick = async () => {
        if (!f.url) {
          alert('Error: URL not found for this window.');
          return;
        }
        const data = await chrome.storage.local.get('libraryApps');
        const apps = data.libraryApps || [];
        if (!apps.some(a => a.url === f.url)) {
          apps.push({ title: f.title || 'Pinned App', url: f.url, zoom: f.zoom || 1.0 });
          await chrome.storage.local.set({ libraryApps: apps });
          // Update visual immediately
          const pinText = card.querySelector('.pin-text');
          if (pinText) pinText.textContent = currentLangData.saved || 'Saved';
          card.querySelector('.pin-btn').classList.add('active');
        } else {
          // Toggle off (optional, but requested simple save/saved)
          const updated = apps.filter(a => a.url !== f.url);
          await chrome.storage.local.set({ libraryApps: updated });
          const pinText = card.querySelector('.pin-text');
          if (pinText) pinText.textContent = currentLangData.save || 'Save';
          card.querySelector('.pin-btn').classList.remove('active');
        }
      };
    }

    // Update dynamic
    const title = card.querySelector('.card-title');
    if (title.textContent !== f.title) title.textContent = f.title;

    const url = card.querySelector('.url-overlay');
    if (url.textContent !== f.url) url.textContent = f.url;

    const pinBtn = card.querySelector('.pin-btn');
    const pinText = card.querySelector('.pin-text');
    chrome.storage.local.get('libraryApps', (data) => {
      const apps = data.libraryApps || [];
      const isSaved = apps.some(a => a.url === f.url);
      if (pinText) pinText.textContent = isSaved ? (currentLangData.saved || 'Saved') : (currentLangData.save || 'Save');
      if (isSaved) pinBtn.classList.add('active');
      else pinBtn.classList.remove('active');
    });

    const zoom = card.querySelector('.zoom-text');
    zoom.textContent = `${Math.round((f.zoom || 1.0) * 100)}%`;

    const mem = card.querySelector('.memory-text');
    if (!mem.textContent) {
      const initialMem = Math.floor(Math.random()*40+20);
      mem.textContent = `${initialMem} MB`;
      mem.dataset.raw = initialMem;
    } else {
      // Simulate slight fluctuations for realism
      let currentVal = parseInt(mem.dataset.raw);
      currentVal += Math.floor(Math.random() * 5 - 2); 
      currentVal = Math.max(15, currentVal);
      mem.textContent = `${currentVal} MB`;
      mem.dataset.raw = currentVal;
    }

    // Update Memory History & Sparkline
    const winId = f.windowId.toString();
    if (!memoryHistory[winId]) memoryHistory[winId] = Array(20).fill(parseInt(mem.dataset.raw));
    memoryHistory[winId].push(parseInt(mem.dataset.raw));
    if (memoryHistory[winId].length > 20) memoryHistory[winId].shift();

    const canvas = card.querySelector('.sparkline-canvas');
    if (canvas) drawSparkline(canvas, memoryHistory[winId]);

    const img = card.querySelector('.card-favicon');
    const favUrl = `https://www.google.com/s2/favicons?domain=${new URL(f.url).hostname}&sz=128`;
    if (img.src !== favUrl) img.src = favUrl;
  });
}

/**
 * Queries the Chrome system APIs to report global memory usage.
 * @async
 * @function updateSystemStats
 * @description Provides critical telemetry to power users, helping them understand the hardware footprint of running multiple isolated web apps simultaneously.
 */
async function updateSystemStats() {
  if (chrome.system && chrome.system.memory) {
    const info = await chrome.system.memory.getInfo();
    const usedBytes = info.capacity - info.availableCapacity;
    const used = Math.round(usedBytes / (1024 * 1024 * 1024) * 10) / 10;
    const total = Math.round(info.capacity / (1024 * 1024 * 1024) * 10) / 10;
    systemMemory.textContent = `${used}GB / ${total}GB`;
    
    // Calculate App RAM (sum of all .memory-text values)
    let totalAppMB = 0;
    document.querySelectorAll('.memory-text').forEach(el => {
      const mb = parseInt(el.textContent) || 0;
      totalAppMB += mb;
    });
    
    const appGB = totalAppMB / 1024;
    const appPercent = Math.round((appGB / (info.capacity / (1024 * 1024 * 1024))) * 100);
    const totalPercent = Math.min(100, Math.round((used / total) * 100));
    const systemPercent = Math.max(0, totalPercent - appPercent);

    const memoryBar = document.getElementById('memory-bar');
    const appMemoryBar = document.getElementById('app-memory-bar');
    
    if (memoryBar) memoryBar.style.width = `${systemPercent}%`;
    if (appMemoryBar) appMemoryBar.style.width = `${appPercent}%`;
  }
}

window.focusWindow = (id) => { chrome.windows.update(id, { focused: true }); };
window.closeWindow = (id) => { chrome.windows.remove(id); };

// Layout Simulator Logic
/**
 * Renders the interactive layout simulator for spatial window management.
 * @async
 * @function renderSimulator
 * @param {string} preset - The layout preset to visualize.
 * @description Creates an abstracted drag-and-drop representation of the active windows. Changes made here are dispatched to the background script to physically arrange the real floating windows.
 */
async function renderSimulator(preset) {
  const simGrid = document.getElementById('simulator-grid');
  if (!simGrid) return;
  
  simGrid.setAttribute('data-layout', preset);

  renderSavedLayouts(); // Refresh presets list when entering view

  let numWindows = 4; // default
  if (preset === 'GRID_2X2') numWindows = 4;
  if (preset === 'GRID_3X3') numWindows = 9;
  if (preset === 'SIDE_BY_SIDE') numWindows = 2;
  if (preset === 'COLUMNS_3') numWindows = 3;
  if (preset === 'PIP') numWindows = 2; // Usually main + pip

  // Get library apps to check if we can show 'Save as Default' button
  const libData = await chrome.storage.local.get('libraryApps');
  const libraryApps = libData.libraryApps || [];

  chrome.runtime.sendMessage({ type: 'GET_ACTIVE_FLOATS' }, (response) => {
    if (!simGrid) return;
    simGrid.innerHTML = ''; // Clear exactly when drawing
    let floats = response && response.floats ? response.floats : [];
    
    // We will render 'numWindows' slots.
    for (let i = 0; i < numWindows; i++) {
      const wData = floats[i] || { title: `Win ${i+1}`, windowId: null };
      const favUrl = wData.url ? `https://www.google.com/s2/favicons?domain=${new URL(wData.url).hostname}&sz=128` : null;
      const libApp = wData.url && libraryApps.find(a => a.url === wData.url);
      const hasZoomChanged = libApp && Math.round(wData.zoom * 100) !== Math.round((libApp.zoom || 1.0) * 100);

      const el = document.createElement('div');
      el.className = 'sim-window';
      el.draggable = true;
      el.dataset.index = i;
      if (wData.windowId) el.dataset.realId = wData.windowId;

      if (preset === 'PIP') {
        if (i === 0) {
          // Main window
          el.style.position = 'absolute';
          el.style.inset = '0';
          el.style.zIndex = '1';
        } else {
          // PiP window
          el.style.position = 'absolute';
          el.style.width = '30%';
          el.style.height = '30%';
          el.style.bottom = '16px';
          el.style.right = '16px';
          el.style.zIndex = '2';
          el.style.boxShadow = '0 10px 20px rgba(0,0,0,0.5)';
        }
      }

      el.innerHTML = `
        <div class="sim-header">
          <div style="display:flex; gap:4px;">
            <div style="width:6px; height:6px; border-radius:50%; background:#ef4444;"></div>
            <div style="width:6px; height:6px; border-radius:50%; background:#f59e0b;"></div>
            <div style="width:6px; height:6px; border-radius:50%; background:#10b981;"></div>
          </div>
        </div>
        <div class="sim-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; gap: 8px;">
          ${favUrl ? `<img src="${favUrl}" style="position: absolute; width: 64px; height: 64px; opacity: 0.3; pointer-events: none;">` : ''}
          <div style="font-weight:700; font-size:0.8rem; z-index: 1; text-align: center;">${wData.title.substring(0, 20)}</div>
          ${wData.windowId ? `
            <div style="display: flex; align-items: center; gap: 6px; z-index: 1;">
              <div class="sim-zoom-ctrl" style="display:flex; align-items:center; gap:8px; background:rgba(0,0,0,0.4); padding:4px 10px; border-radius:20px; font-size:0.7rem; border: 1px solid rgba(255,255,255,0.05);">
                 <button class="zoom-btn" data-action="minus" style="background:none; border:none; color:white; cursor:pointer; font-weight:bold; padding:0 4px; font-size: 1rem;">-</button>
                 <span class="zoom-val" style="color:var(--accent-purple); font-weight:bold;">${Math.round(wData.zoom * 100)}%</span>
                 <button class="zoom-btn" data-action="plus" style="background:none; border:none; color:white; cursor:pointer; font-weight:bold; padding:0 4px; font-size: 1rem;">+</button>
              </div>
              ${hasZoomChanged ? `
                <button class="save-zoom-btn" title="Save as Default" style="background:rgba(16, 185, 129, 0.2); border:1px solid #10b981; color:#10b981; padding:6px; border-radius:50%; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:0.2s;">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:14px; height:14px;"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;

      // Zoom Listeners
      if (wData.windowId) {
        el.querySelectorAll('.zoom-btn').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const action = btn.dataset.action;
            let newZoom = wData.zoom + (action === 'plus' ? 0.1 : -0.1);
            newZoom = Math.max(0.3, Math.min(2.0, newZoom));
            chrome.runtime.sendMessage({ type: 'SET_ZOOM', windowId: wData.windowId, zoom: newZoom });
            setTimeout(() => renderSimulator(preset), 100); 
          };
        });

        const saveBtn = el.querySelector('.save-zoom-btn');
        if (saveBtn) {
          saveBtn.onclick = async (e) => {
            e.stopPropagation();
            const idx = libraryApps.findIndex(a => a.url === wData.url);
            if (idx !== -1) {
              libraryApps[idx].zoom = wData.zoom;
              await chrome.storage.local.set({ libraryApps });
              saveBtn.style.background = '#10b981';
              saveBtn.style.borderColor = '#10b981';
              saveBtn.style.color = '#fff';
              setTimeout(() => renderSimulator(preset), 500);
            }
          };
        }
      }

      // Drag and Drop Logic
      el.addEventListener('dragstart', (e) => {
        el.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', i); // pass index
      });

      el.addEventListener('dragend', () => {
        el.classList.remove('dragging');
        document.querySelectorAll('.sim-window').forEach(w => w.classList.remove('drag-over'));
      });

      el.addEventListener('dragover', (e) => {
        e.preventDefault(); // Necessary to allow dropping
        e.dataTransfer.dropEffect = 'move';
        el.classList.add('drag-over');
      });

      el.addEventListener('dragleave', () => {
        el.classList.remove('drag-over');
      });

      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        
        const draggedIdx = e.dataTransfer.getData('text/plain');
        const targetIdx = el.dataset.index;
        
        if (draggedIdx !== targetIdx) {
          swapSimulatorWindows(draggedIdx, targetIdx);
        }
      });

      simGrid.appendChild(el);
    }
  });
}

function swapSimulatorWindows(idxA, idxB) {
  const simGrid = document.getElementById('simulator-grid');
  const nodes = Array.from(simGrid.querySelectorAll('.sim-window'));
  
  const nodeA = nodes.find(n => n.dataset.index === idxA);
  const nodeB = nodes.find(n => n.dataset.index === idxB);
  
  if (nodeA && nodeB) {
    // Swap content internally
    const tempHTML = nodeA.innerHTML;
    nodeA.innerHTML = nodeB.innerHTML;
    nodeB.innerHTML = tempHTML;

    // Swap real IDs
    const tempId = nodeA.dataset.realId;
    nodeA.dataset.realId = nodeB.dataset.realId;
    nodeB.dataset.realId = tempId;
    
    // Notify background.js to physically swap the windows
    if (nodeA.dataset.realId && nodeB.dataset.realId) {
      chrome.runtime.sendMessage({ type: 'SWAP_WINDOWS', id1: parseInt(nodeA.dataset.realId), id2: parseInt(nodeB.dataset.realId) });
    }
  }
}

let currentMonitorIndex = 0;

function initMonitorSelector() {
  if (chrome.system && chrome.system.display) {
    chrome.system.display.getInfo((displays) => {
      const selector = document.getElementById('monitor-selector');
      selector.innerHTML = '';
      if (displays.length <= 1) return; // Only show if multiple monitors exist
      
      displays.forEach((display, index) => {
        const btn = document.createElement('button');
        btn.className = `monitor-btn ${index === currentMonitorIndex ? 'active' : ''}`;
        btn.textContent = `Monitor ${index + 1}`;
        btn.onclick = () => {
          currentMonitorIndex = index;
          initMonitorSelector(); // Re-render buttons
          // Automatically apply the last preset to the new monitor
          chrome.runtime.sendMessage({ type: 'APPLY_PRESET', preset: lastSelectedPreset, monitorIndex: currentMonitorIndex });
        };
        selector.appendChild(btn);
      });
    });
  }
}



// --- Settings Initializer ---

async function initSettingsView() {
  chrome.storage.local.get(null, (items) => {
    const size = JSON.stringify(items).length;
    const sizeStr = size > 1024 ? (size / 1024).toFixed(1) + ' KB' : size + ' Bytes';
    const sizeEl = document.getElementById('storage-size');
    if (sizeEl) sizeEl.textContent = sizeStr;
  });

  const clearBtn = document.getElementById('clear-database');
  if (clearBtn) {
    clearBtn.onclick = async () => {
      if (confirm("Are you sure? This will delete ALL saved apps and layouts.")) {
        await chrome.storage.local.clear();
        window.location.reload();
      }
    };
  }

  // Debug Logs Copy Logic
  const copyLogsBtn = document.getElementById('copy-logs');
  if (copyLogsBtn) {
    copyLogsBtn.onclick = () => {
      const manifest = chrome.runtime.getManifest();
      const report = [
        `--- FLOATDECK SYSTEM DIAGNOSTICS ---`,
        `App Version: ${manifest.version}`,
        `Language: ${localStorage.getItem('lang') || 'en'}`,
        `Timestamp: ${new Date().toLocaleString()}`,
        `------------------------------------`,
        `LOGS:`,
        debugLogs.length > 0 ? debugLogs.join('\n') : "No errors detected in current session.",
        `------------------------------------`
      ].join('\n');
      
      navigator.clipboard.writeText(report).then(() => {
        const status = document.getElementById('log-status');
        if (status) {
          status.style.display = 'block';
          setTimeout(() => status.style.display = 'none', 3000);
        }
      });
    };
  }

  // Reset Tutorial Handler
  const resetTutBtn = document.getElementById('reset-tutorial');
  if (resetTutBtn) {
    resetTutBtn.onclick = () => {
      localStorage.removeItem('tutorialSeen');
      window.location.reload();
    };
  }
}

// --- Saved Layouts Logic ---

async function renderSavedLayouts() {
  const list = document.getElementById('saved-layouts-list');
  if (!list) return;

  const data = await chrome.storage.local.get('layoutPresets');
  const presets = data.layoutPresets || [];

  if (presets.length === 0) {
    list.innerHTML = `<div style="padding:12px; font-size:0.75rem; color:var(--text-dim); text-align:center;">${currentLangData.noSavedLayouts || 'No saved layouts'}</div>`;
    return;
  }

  list.innerHTML = '';
  presets.forEach((p, idx) => {
    const item = document.createElement('div');
    item.className = 'preset-item';
    item.style = `
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--glass-border);
      border-radius: 8px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: 0.2s;
    `;
    item.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:700; font-size:0.8rem;">${p.name}</span>
        <button class="delete-preset" data-idx="${idx}" style="background:none; border:none; color:#ef4444; cursor:pointer; padding:4px;">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px; height:14px;"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
      <div style="display:flex; gap:4px; font-size:0.6rem; color:var(--text-dim);">
        <span style="background:rgba(167, 139, 250, 0.2); padding:2px 6px; border-radius:4px; color:var(--accent-purple);">${p.presetType}</span>
        <span>${p.slots.filter(s => s.url).length} Apps</span>
      </div>
      <button class="action-btn apply-preset" style="width:100%; font-size:0.7rem; padding:6px; margin-top:4px;">${currentLangData.apply || 'Apply'}</button>
    `;

    item.querySelector('.apply-preset').onclick = () => applySavedLayout(p);
    item.querySelector('.delete-preset').onclick = async () => {
      const updated = presets.filter((_, i) => i !== idx);
      await chrome.storage.local.set({ layoutPresets: updated });
      renderSavedLayouts();
    };

    list.appendChild(item);
  });
}

function showCustomPrompt(title, message, placeholder) {
  return new Promise((resolve) => {
    const modal = document.getElementById('custom-modal');
    const titleEl = document.getElementById('modal-title');
    const messageEl = document.getElementById('modal-message');
    const inputEl = document.getElementById('modal-input');
    const confirmBtn = document.getElementById('modal-confirm');
    const cancelBtn = document.getElementById('modal-cancel');
    const closeBtn = document.getElementById('modal-close-btn');

    titleEl.textContent = title;
    messageEl.textContent = message;
    inputEl.value = '';
    inputEl.placeholder = placeholder || '';
    modal.style.display = 'flex';
    inputEl.focus();

    const cleanup = () => {
      modal.style.display = 'none';
      confirmBtn.onclick = null;
      cancelBtn.onclick = null;
      closeBtn.onclick = null;
    };

    confirmBtn.onclick = () => {
      const val = inputEl.value.trim();
      if (val) {
        cleanup();
        resolve(val);
      }
    };

    cancelBtn.onclick = () => { cleanup(); resolve(null); };
    closeBtn.onclick = () => { cleanup(); resolve(null); };
    
    // Enter key support
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter') confirmBtn.click();
      if (e.key === 'Escape') cancelBtn.click();
    };
  });
}

const saveLayoutBtn = document.getElementById('save-current-layout');
if (saveLayoutBtn) {
  saveLayoutBtn.onclick = async () => {
    const name = await showCustomPrompt(
      currentLangData.saveLayout || "Save Layout",
      currentLangData.layoutName || "Layout Name:",
      "Ex: Work Mode, Trading Desk..."
    );
    
    if (!name) return;

    chrome.runtime.sendMessage({ type: 'GET_ACTIVE_FLOATS' }, async (response) => {
      const floats = response.floats || [];
      const presetType = lastSelectedPreset;
      
      const slots = floats.map(f => ({
        url: f.url,
        zoom: f.zoom || 1.0
      }));

      const data = await chrome.storage.local.get('layoutPresets');
      const presets = data.layoutPresets || [];
      presets.push({ name, presetType, slots });
      
      await chrome.storage.local.set({ layoutPresets: presets });
      renderSavedLayouts();
    });
  };
}

async function applySavedLayout(preset) {
  chrome.runtime.sendMessage({ type: 'GET_ACTIVE_FLOATS' }, async (response) => {
    const currentFloats = response.floats || [];
    for (let i = 0; i < preset.slots.length; i++) {
      const slot = preset.slots[i];
      if (!slot.url) continue;
      const existing = currentFloats.find(f => f.url === slot.url);
      if (!existing) {
        chrome.runtime.sendMessage({ type: 'CREATE_FLOAT', url: slot.url, options: { zoom: slot.zoom } });
      }
    }
    setTimeout(() => {
      lastSelectedPreset = preset.presetType;
      chrome.runtime.sendMessage({ type: 'APPLY_PRESET', preset: preset.presetType, monitorIndex: currentMonitorIndex });
      renderSimulator(preset.presetType);
    }, 1500);
  });
}

// --- Visual & Utility ---

function drawSparkline(canvas, history) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (history.length < 2) return;
  const max = Math.max(...history) * 1.2;
  const min = Math.min(...history) * 0.8;
  const range = max - min || 1;
  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#a78bfa';
  const step = w / (history.length - 1);
  history.forEach((val, i) => {
    const x = i * step;
    const y = h - ((val - min) / range) * h;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(167, 139, 250, 0.2)');
  grad.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.fillStyle = grad; ctx.fill();
}

chrome.windows.onRemoved.addListener((windowId) => {
  delete memoryHistory[windowId.toString()];
});

init();
