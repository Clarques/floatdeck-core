/**
 * FloatDeck Content Script
 */

/**
 * Initializes the content script logic based on context (floating window vs standard web page).
 * @async
 * @function init
 * @description By determining the execution context early, we cleanly separate the logic for the "Float Control Bar" (injected into floating windows) from the "Float Trigger Button" (injected into standard browser tabs), avoiding DOM pollution and event conflicts.
 * @returns {Promise<void>}
 */
async function init() {
  const data = await chrome.storage.local.get('language');
  const lang = data.language || (navigator.language.startsWith('pt') ? 'pt' : 'en');
  
  // Check if we are in a FloatDeck window
  chrome.runtime.sendMessage({ type: 'CHECK_IS_FLOAT' }, (response) => {
    if (response && response.isFloat) {
      injectControlBar(lang);
    } else {
      injectFloatButton(lang);
    }
  });

  // Listener for toggling and moving the main widget
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'TOGGLE_WIDGET') {
      toggleMainWidget();
    } else if (message.type === 'APPLY_MOVE_WIDGET' && mainWidget) {
      const currentX = parseInt(mainWidget.style.left) || (window.innerWidth - 430);
      const currentY = parseInt(mainWidget.style.top) || 50;
      mainWidget.style.left = `${currentX + message.dx}px`;
      mainWidget.style.top = `${currentY + message.dy}px`;
    }
  });
}

let mainWidget = null;

/**
 * Toggles the main FloatDeck dashboard widget within the current tab context.
 * @function toggleMainWidget
 * @description Implements an iframe-based injection strategy for the dashboard to guarantee strict CSS and JavaScript isolation from the host site. This prevents host-site styles from bleeding into the widget and vice versa.
 */
function toggleMainWidget() {
  if (mainWidget) {
    mainWidget.remove();
    mainWidget = null;
    return;
  }

  mainWidget = document.createElement('div');
  mainWidget.id = 'float-deck-main-widget';
  mainWidget.innerHTML = `
    <div class="main-widget-drag-overlay" style="position: absolute; inset: 0; z-index: 1; cursor: move; display: none;"></div>
    <div class="main-widget-handle">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px; opacity: 0.5;">
        <circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>
      </svg>
    </div>
  `;
  
  const iframe = document.createElement('iframe');
  iframe.src = chrome.runtime.getURL('popup.html');
  iframe.style.width = '100%';
  iframe.style.height = 'calc(100% - 24px)';
  iframe.style.border = 'none';
  iframe.style.borderRadius = '0 0 16px 16px';
  iframe.style.position = 'relative';
  iframe.style.zIndex = '2';

  mainWidget.appendChild(iframe);
  document.body.appendChild(mainWidget);

  // Dragging logic for the outer container
  let isDragging = false;
  let startX, startY, initialX, initialY;

  mainWidget.addEventListener('mousedown', (e) => {
    // Only drag if not clicking the iframe directly (though the handle area is fine)
    if (e.target.closest('iframe')) return;
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    initialX = mainWidget.offsetLeft;
    initialY = mainWidget.offsetTop;
    mainWidget.style.cursor = 'grabbing';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    mainWidget.style.left = `${initialX + dx}px`;
    mainWidget.style.top = `${initialY + dy}px`;
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
    if (mainWidget) mainWidget.style.cursor = 'move';
  });
}

/**
 * Injects the floating trigger button into standard browser pages.
 * @function injectFloatButton
 * @param {string} lang - The user's preferred language code.
 * @description Provides a persistent, non-intrusive entry point for users to convert the current page into a floating window. The DOM structure is kept minimal to reduce overhead on the host page.
 */
function injectFloatButton(lang) {
  const container = document.createElement('div');
  container.id = 'float-deck-trigger-wrapper';
  
  const label = lang === 'pt' ? 'Flutuar esta página' : 'Float this page';
  const deckLabel = lang === 'pt' ? 'Abrir Deck Principal' : 'Open Main Deck';

  container.innerHTML = `
    <div id="float-deck-menu" class="fd-hover-menu">
      <button id="fd-open-deck-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
        </svg>
        <span>${deckLabel}</span>
      </button>
    </div>
    <div id="float-deck-trigger" title="${label}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 24px; height: 24px;">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
      </svg>
    </div>
  `;
  
  document.body.appendChild(container);

  const trigger = container.querySelector('#float-deck-trigger');
  const menu = container.querySelector('#float-deck-menu');
  const deckBtn = container.querySelector('#fd-open-deck-btn');

  trigger.addEventListener('click', async () => {
    const storage = await chrome.storage.local.get(['defaultSize', 'closeOriginal']);
    let size = storage.defaultSize;
    if (!size) {
      const baseW = Math.max(400, Math.floor(window.screen.availWidth * 0.4));
      size = { width: baseW, height: Math.round(baseW * (9/16)) };
    }
    chrome.runtime.sendMessage({ 
      type: 'CREATE_FLOAT', 
      url: window.location.href,
      options: size,
      closeOriginal: storage.closeOriginal !== false
    });
  });

  deckBtn.onclick = (e) => {
    e.stopPropagation();
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  };

  // Hover logic
  container.addEventListener('mouseenter', () => {
    menu.classList.add('visible');
  });

  container.addEventListener('mouseleave', () => {
    menu.classList.remove('visible');
  });
}

/**
 * Injects the control bar interface into active floating windows.
 * @function injectControlBar
 * @param {string} lang - The user's preferred language code.
 * @description This bar provides essential UX controls (zoom, aspect ratio, dashboard access) directly within the chromeless floating window. It uses an auto-collapsing design to maximize the usable screen real estate for the hosted web content.
 */
function injectControlBar(lang) {
  if (document.getElementById('float-control-bar')) return;

  const bar = document.createElement('div');
  bar.id = 'float-control-bar';
  bar.className = 'collapsed'; // Start collapsed
  
  const t = {
    pt: { restore: 'Voltar para aba', save: 'Salvar favoritos', dashboard: 'Painel Principal', lock: 'Travar Aspecto', change: 'Mudar Aspecto', custom: 'Personalizado' },
    en: { restore: 'Restore to tab', save: 'Save to bookmarks', dashboard: 'Main Dashboard', lock: 'Lock Aspect', change: 'Change Aspect', custom: 'Custom' }
  }[lang];

  bar.innerHTML = `
    <div id="fcb-trigger" class="fcb-trigger">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 12px; height: 12px;">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
      </svg>
    </div>
    <div class="fcb-content">
      <div class="fcb-actions">
        <button class="fcb-btn" id="fcb-zoom-out" title="${lang === 'pt' ? 'Diminuir' : 'Zoom Out'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
        <button class="fcb-btn" id="fcb-zoom-in" title="${lang === 'pt' ? 'Aumentar' : 'Zoom In'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
        
        <button class="fcb-btn" id="fcb-deck" title="${t.dashboard}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
          </svg>
        </button>

        <div class="fcb-dropdown-container">
          <button class="fcb-btn" id="fcb-aspect" title="${t.change}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line></svg>
          </button>
          <div class="fcb-dropdown-menu">
            <button class="fcb-dropdown-item" data-aspect="16:9">16:9 (Widescreen)</button>
            <button class="fcb-dropdown-item" data-aspect="4:3">4:3 (Padrão)</button>
            <button class="fcb-dropdown-item" data-aspect="1:1">1:1 (Quadrado)</button>
            <button class="fcb-dropdown-item" data-aspect="9:16">9:16 (Vertical)</button>
            <button class="fcb-dropdown-item" data-aspect="custom">${t.custom}...</button>
          </div>
        </div>
        <button class="fcb-btn" id="fcb-restore" title="${t.restore}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
        </button>
      </div>
    </div>
  `;
  
  document.body.prepend(bar);
  document.documentElement.classList.add('float-deck-active');

  // Trigger Logic
  const trigger = document.getElementById('fcb-trigger');
  trigger.onclick = () => {
    bar.classList.toggle('collapsed');
  };

  // Auto-hide logic
  let hideTimeout;
  bar.addEventListener('mouseleave', () => {
    hideTimeout = setTimeout(() => {
      bar.classList.add('collapsed');
    }, 2000);
  });
  bar.addEventListener('mouseenter', () => {
    clearTimeout(hideTimeout);
  });

  // Buttons Logic
  document.getElementById('fcb-zoom-in').onclick = () => {
    chrome.runtime.sendMessage({ type: 'ZOOM_WIDGET', direction: 1, windowId: -1 });
  };

  document.getElementById('fcb-zoom-out').onclick = () => {
    chrome.runtime.sendMessage({ type: 'ZOOM_WIDGET', direction: -1, windowId: -1 });
  };

  document.getElementById('fcb-deck').onclick = () => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  };

  // Aspect Ratio Dropdown Logic
  const baseWidth = Math.max(400, Math.floor(window.screen.availWidth * 0.4));
  
  document.querySelectorAll('.fcb-dropdown-item').forEach(item => {
    item.onclick = (e) => {
      const aspect = e.target.getAttribute('data-aspect');
      let targetW, targetH;

      if (aspect === 'custom') {
        const input = prompt(lang === 'pt' ? 'Digite a largura e altura (ex: 800x600):' : 'Enter width and height (e.g. 800x600):', '800x600');
        if (!input) return;
        const parts = input.toLowerCase().split('x');
        targetW = parseInt(parts[0]);
        targetH = parseInt(parts[1]);
        if (isNaN(targetW) || isNaN(targetH)) {
          alert(lang === 'pt' ? 'Formato inválido.' : 'Invalid format.');
          return;
        }
      } else {
        const [wRatio, hRatio] = aspect.split(':').map(Number);
        if (wRatio > hRatio) {
          targetW = baseWidth;
          targetH = Math.round(baseWidth * (hRatio / wRatio));
        } else {
          targetH = baseWidth;
          targetW = Math.round(baseWidth * (wRatio / hRatio));
        }
      }

      chrome.runtime.sendMessage({ 
        type: 'CHANGE_ASPECT', 
        windowId: -1,
        width: targetW,
        height: targetH
      });
      
      e.target.closest('.fcb-dropdown-container').style.display = 'none';
      setTimeout(() => e.target.closest('.fcb-dropdown-container').style.display = '', 100);
    };
  });

  document.getElementById('fcb-restore').onclick = () => {
    chrome.runtime.sendMessage({ type: 'RESTORE_TO_TAB', url: window.location.href });
  };
}

init();
