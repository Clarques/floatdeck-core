/**
 * FloatDeck Popup Logic
 */

/**
 * Initializes the popup UI logic.
 * @async
 * @function init
 * @description Bridges the user's initial interaction with the extension icon to the core floating logic, facilitating quick window creation and routing to the main dashboard.
 * @returns {Promise<void>}
 */
async function init() {
  const lang = await applyTranslations();
  
  // Update lang button
  const langText = document.getElementById('lang-text');
  if (langText) {
    langText.textContent = lang.toUpperCase();
  }

  const modal = document.getElementById('size-modal');
  let selectedSize = null;

  // Load saved settings
  const storage = await chrome.storage.local.get(['defaultSize', 'closeOriginal']);
  const defaultSize = storage.defaultSize;
  let shouldCloseOriginal = storage.closeOriginal !== false; 

  // Set checkbox state (Safe check)
  const closeCheckbox = document.getElementById('close-original-tab');
  if (closeCheckbox) {
    closeCheckbox.checked = shouldCloseOriginal;
  }

  // Float Tab Action
  const floatTabBtn = document.getElementById('float-tab');
  if (floatTabBtn) {
    floatTabBtn.addEventListener('click', async () => {
      if (defaultSize) {
        createFloat(defaultSize.width, defaultSize.height);
      } else {
        if (modal) modal.style.display = 'flex';
      }
    });
  }

  // Open Dashboard
  const openDashBtn = document.getElementById('open-dashboard');
  if (openDashBtn) {
    openDashBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD', section: 'workspace' });
    });
  }

  const openLibBtn = document.getElementById('open-library');
  if (openLibBtn) {
    openLibBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD', section: 'library' });
    });
  }

  const openSetMainBtn = document.getElementById('open-settings-main');
  if (openSetMainBtn) {
    openSetMainBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD', section: 'settings' });
    });
  }

  // Settings Action
  const openSettingsBtn = document.getElementById('open-settings');
  if (openSettingsBtn) {
    openSettingsBtn.addEventListener('click', () => {
      if (modal) modal.style.display = 'flex';
    });
  }

  // Size Options Selection
  document.querySelectorAll('.size-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.size-opt').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSize = {
        width: parseInt(btn.dataset.w),
        height: parseInt(btn.dataset.h)
      };
    });
  });

  // Confirm Size
  document.getElementById('confirm-size').addEventListener('click', async () => {
    if (!selectedSize) {
      // Default to 16:9 dynamically based on screen width if none selected
      const baseW = Math.max(400, Math.floor(window.screen.availWidth * 0.4));
      selectedSize = { width: baseW, height: Math.round(baseW * (9/16)) };
    }

    shouldCloseOriginal = document.getElementById('close-original-tab').checked;

    await chrome.storage.local.set({ 
      closeOriginal: shouldCloseOriginal,
      ...(document.getElementById('save-default-size').checked && { defaultSize: selectedSize })
    });

    createFloat(selectedSize.width, selectedSize.height);
  });

  // Cancel Size
  document.getElementById('cancel-size').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  async function createFloat(width, height) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.runtime.sendMessage({ 
        type: 'CREATE_FLOAT', 
        url: tab.url,
        options: { width, height }
      });
      if (shouldCloseOriginal) {
        chrome.tabs.remove(tab.id);
      }
      window.close();
    }
  }

  // Internal Dragging Logic (Send to Content Script)
  let isDragging = false;
  let startX, startY;

  document.addEventListener('mousedown', (e) => {
    // Only drag if clicking background, logo or header (not buttons/inputs)
    const isInteractive = e.target.closest('button, input, select, .size-opt, a');
    if (!isInteractive) {
      isDragging = true;
      startX = e.screenX;
      startY = e.screenY;
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const dx = e.screenX - startX;
    const dy = e.screenY - startY;
    
    // Reset start for next frame
    startX = e.screenX;
    startY = e.screenY;

    chrome.runtime.sendMessage({ 
      type: 'REQUEST_MOVE_WIDGET', 
      dx, 
      dy 
    });
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
  // Header logic removed - static logo
}

init();
