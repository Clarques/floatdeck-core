/**
 * FloatDeck Background Service Worker
 * Acts as the 'Float Engine' for window management.
 */

// Track active FloatDeck windows
let activeFloats = {};

/**
 * Restores the extension's memory of active FloatDeck windows after a browser restart or extension update.
 * @async
 * @function restoreState
 * @description State persistence is crucial to ensure that any floating windows remain tracked by the background engine across sessions, preventing orphaned windows that cannot be controlled via the dashboard.
 * @returns {Promise<void>}
 */
async function restoreState() {
  const data = await chrome.storage.local.get('activeFloats');
  if (data.activeFloats) {
    activeFloats = data.activeFloats;
  }
}

// Restore on startup/install
chrome.runtime.onStartup.addListener(restoreState);
chrome.runtime.onInstalled.addListener(restoreState);
restoreState(); // Also run on initial load

// Handle Extension Icon Click (Toggle In-Page Widget)
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
    // Cannot inject into browser pages
    return;
  }
  
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_WIDGET' });
  } catch (err) {
    // If content script isn't loaded yet, try to inject it
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content.css'] });
      await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_WIDGET' });
    } catch(injectErr) {
      // Injection silently fails on restricted pages (chrome://, etc.) to avoid cluttering execution logs
    }
  }
});

// Central Message Hub Logic is now consolidated at the bottom of the file.

async function restoreToTab(windowId, url) {
  await chrome.tabs.create({ url: url });
  chrome.windows.remove(windowId);
}

/**
 * Instantiates a new independent floating window for a given URL, detaching it from the main browser interface.
 * @async
 * @function createFloatWindow
 * @param {string} url - The target web address to float.
 * @param {Object} [options={}] - Configuration options for the window's initial dimensions and positioning.
 * @description This function leverages Chrome's 'popup' window type to strip away standard browser chrome (tabs, URL bar), enforcing a pure application-like aesthetic. It immediately binds the new window to our activeFloats registry for centralized layout management.
 * @returns {Promise<void>}
 */
async function createFloatWindow(url, options = {}) {
  const { width = 400, height = 600, top = 100, left = 100 } = options;

  // Add 32px to height to accommodate our Float Control Bar
  const adjustedHeight = height + 32;

  const window = await chrome.windows.create({
    url: url,
    type: 'popup',
    width: width,
    height: adjustedHeight,
    top: top,
    left: left,
    focused: true
  });

  const floatData = {
    windowId: window.id,
    tabId: window.tabs[0].id,
    url: url,
    title: window.tabs[0].title || 'New Float',
    startTime: Date.now()
  };

  // Apply default zoom
  const storage = await chrome.storage.local.get('defaultZoom');
  const zoom = storage.defaultZoom || 1.0;
  
  // Wait for tab to be ready for zoom
  chrome.tabs.onUpdated.addListener(function zoomListener(tabId, info) {
    if (tabId === window.tabs[0].id && info.status === 'complete') {
      try {
        chrome.tabs.setZoom(tabId, zoom).catch(() => {});
      } catch (e) {}
      chrome.tabs.onUpdated.removeListener(zoomListener);
    }
  });

  activeFloats[window.id] = floatData;
  saveState();
  injectResponsiveRules(window.tabs[0].id);
}

/**
 * Injects aggressive CSS resets into the floating window's active tab to ensure responsive behavior.
 * @async
 * @function injectResponsiveRules
 * @param {number} tabId - The ID of the tab within the floating window.
 * @description Many desktop sites break when forced into small viewports. This injection forces horizontal containment and mobile-like scaling, mitigating layout overflow and ensuring the mini-app remains usable regardless of the host site's native responsive design.
 * @returns {Promise<void>}
 */
async function injectResponsiveRules(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => {
        let meta = document.querySelector('meta[name="viewport"]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = 'viewport';
          document.head.appendChild(meta);
        }
        meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

        const style = document.createElement('style');
        style.textContent = `
          html, body {
            overflow-x: hidden !important;
            width: 100vw !important;
          }
          header[style*="fixed"], .fixed-header { position: absolute !important; }
        `;
        document.head.appendChild(style);
      }
    });
  } catch (err) {
    // Injection fails gracefully if permissions are restricted
  }
}

/**
 * Routes the user to the centralized management dashboard, ensuring singleton behavior.
 * @function openDashboard
 * @param {string} [section=''] - The specific hash route to focus within the dashboard.
 * @description By tracking existing dashboard tabs and updating them rather than indiscriminately opening new ones, we prevent dashboard proliferation and maintain a clean, performant workspace environment.
 */
function openDashboard(section = '') {
  const url = chrome.runtime.getURL('dashboard.html');
  const targetUrl = section ? `${url}#${section}` : url;

  chrome.tabs.query({ url: url + '*' }, (tabs) => {
    if (tabs.length > 0) {
      chrome.tabs.update(tabs[0].id, { url: targetUrl, active: true });
      chrome.windows.update(tabs[0].windowId, { focused: true });
    } else {
      chrome.tabs.create({ url: targetUrl });
    }
  });
}

/**
 * Orchestrates multiple active floating windows into predefined grid formations based on screen geometry.
 * @async
 * @function applyLayoutPreset
 * @param {string} preset - The layout identifier (e.g., 'GRID_2X2', 'SIDE_BY_SIDE').
 * @param {number} [monitorIndex=0] - The target monitor for applying the layout, supporting multi-display setups.
 * @description This acts as the core window manager, performing geometric calculations to tile windows without overlap. It actively compensates for invisible OS-level window borders (shadows) to achieve pixel-perfect snapping.
 * @returns {Promise<void>}
 */
async function applyLayoutPreset(preset, monitorIndex = 0) {
  const floats = Object.values(activeFloats);
  if (floats.length === 0) return;

  const display = await chrome.system.display.getInfo();
  const targetDisplay = display[monitorIndex] || display[0];
  const screen = targetDisplay.workArea;
  
  // Windows 10/11 invisible shadow borders compensation
  const offsetW = 14; 
  const offsetH = 7;

  switch (preset) {
    case 'GRID_2X2':
      const w2 = Math.floor(screen.width / 2);
      const h2 = Math.floor(screen.height / 2);
      floats.forEach((f, i) => {
        if (i >= 4) return;
        chrome.windows.update(f.windowId, {
          left: screen.left + (i % 2) * w2,
          top: screen.top + Math.floor(i / 2) * h2,
          width: w2 + offsetW,
          height: h2 + offsetH
        });
      });
      break;
    case 'SIDE_BY_SIDE':
      const wHalf = Math.floor(screen.width / 2);
      floats.forEach((f, i) => {
        if (i >= 2) return;
        chrome.windows.update(f.windowId, {
          left: screen.left + i * wHalf,
          top: screen.top,
          width: wHalf + offsetW,
          height: screen.height + offsetH
        });
      });
      break;
    case 'COLUMNS_3':
      const wThird = Math.floor(screen.width / 3);
      floats.forEach((f, i) => {
        if (i >= 3) return;
        chrome.windows.update(f.windowId, {
          left: screen.left + i * wThird,
          top: screen.top,
          width: wThird + offsetW,
          height: screen.height + offsetH
        });
      });
      break;
    case 'PIP':
      // Real PiP: first window is main, second window is the small PiP.
      // Any remaining windows are minimized or stacked.
      floats.forEach((f, i) => {
        if (i === 0) {
          // Main Window: center it, big.
          const wMain = Math.floor(screen.width * 0.8);
          const hMain = Math.floor(screen.height * 0.8);
          chrome.windows.update(f.windowId, {
            left: screen.left + Math.floor((screen.width - wMain) / 2),
            top: screen.top + Math.floor((screen.height - hMain) / 2),
            width: wMain + offsetW,
            height: hMain + offsetH
          });
        } else if (i === 1) {
          // PiP Window: bottom right
          const pipW = Math.floor(screen.width * 0.25);
          const pipH = Math.floor((pipW * 9) / 16); // 16:9 ratio
          chrome.windows.update(f.windowId, {
            left: screen.left + screen.width - pipW - 20,
            top: screen.top + screen.height - pipH - 20,
            width: pipW,
            height: pipH
          });
        } else {
          chrome.windows.update(f.windowId, { state: 'minimized' });
        }
      });
      break;
    case 'GRID_3X3':
      const w3 = Math.floor(screen.width / 3);
      const h3 = Math.floor(screen.height / 3);
      floats.forEach((f, i) => {
        if (i >= 9) return;
        chrome.windows.update(f.windowId, {
          left: screen.left + (i % 3) * w3,
          top: screen.top + Math.floor(i / 3) * h3,
          width: w3 + offsetW,
          height: h3 + offsetH
        });
      });
      break;
  }
}

/**
 * Dynamically adjusts the zoom level of a specific floating window.
 * @async
 * @function setWindowZoom
 * @param {number} windowId - The ID of the target floating window.
 * @param {number} zoom - The target zoom factor (e.g., 1.0 for 100%).
 * @description Useful for creating a cohesive experience where sites intended for desktop can be visually scaled down to fit comfortably in a widget form factor.
 * @returns {Promise<void>}
 */
async function setWindowZoom(windowId, zoom) {
  chrome.windows.get(windowId, { populate: true }, (win) => {
    if (win && win.tabs && win.tabs.length > 0) {
      chrome.tabs.setZoom(win.tabs[0].id, zoom);
    }
  });
}

/**
 * Executes a single management action across the entire fleet of active floating windows.
 * @async
 * @function handleBatchControl
 * @param {string} action - The command to broadcast (e.g., 'CLOSE_ALL', 'MINIMIZE_ALL', 'FOCUS_ALL').
 * @description Provides a critical UX macro-capability, allowing users to instantly declutter their screen or bring all floating applications forward simultaneously.
 * @returns {Promise<void>}
 */
async function handleBatchControl(action) {
  const ids = Object.keys(activeFloats).map(Number);
  for (const id of ids) {
    if (action === 'CLOSE_ALL') {
      chrome.windows.remove(id);
    } else if (action === 'MINIMIZE_ALL') {
      chrome.windows.update(id, { state: 'minimized' });
    } else if (action === 'FOCUS_ALL') {
      chrome.windows.update(id, { focused: true });
    }
  }
}

// Aspect Lock State removed in favor of manual zoom controls.

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ZOOM_WIDGET') {
    const windowId = message.windowId === -1 ? sender.tab.windowId : message.windowId;
    
    chrome.windows.get(windowId, (win) => {
      const step = 50 * message.direction; // 50px increments
      const ratio = win.width / win.height;
      const newWidth = Math.max(300, win.width + step); // Minimum width 300px
      const newHeight = Math.round(newWidth / ratio);
      
      chrome.windows.update(windowId, { width: newWidth, height: newHeight });
      sendResponse({ success: true });
    });
    return true;
  } else if (message.type === 'CHANGE_ASPECT') {
    const windowId = message.windowId === -1 ? sender.tab.windowId : message.windowId;
    const ratio = message.width / message.height;
    
    // Adjust height based on requested width + ratio
    chrome.windows.get(windowId, (win) => {
      chrome.windows.update(windowId, { width: message.width, height: message.height });
    });
  } else if (message.type === 'CREATE_FLOAT') {
    createFloatWindow(message.url, message.options);
    openDashboard();
    
    if (message.closeOriginal && sender.tab && sender.tab.id) {
      chrome.tabs.remove(sender.tab.id);
    }
  } else if (message.type === 'OPEN_DASHBOARD') {
    openDashboard(message.section);
  } else if (message.type === 'APPLY_PRESET') {
    applyLayoutPreset(message.preset, message.monitorIndex);
  } else if (message.type === 'GET_ACTIVE_FLOATS') {
    chrome.windows.getAll({ populate: true }, (windows) => {
      const promises = windows
        .filter(w => w.type === 'popup' && w.tabs && w.tabs.length > 0)
        .map(async (w) => {
          const baseData = activeFloats[w.id] || {
            windowId: w.id,
            tabId: w.tabs[0].id,
            url: w.tabs[0].url,
            title: w.tabs[0].title || 'Float'
          };
          const zoom = await chrome.tabs.getZoom(w.tabs[0].id);
          return {
            ...baseData,
            title: w.tabs[0].title || baseData.title || 'Float',
            width: w.width,
            height: w.height,
            zoom: zoom
          };
        });
      
      Promise.all(promises).then(floats => {
        sendResponse({ floats });
      });
    });
    return true;
  } else if (message.type === 'CONTROL_BATCH') {
    handleBatchControl(message.action);
  } else if (message.type === 'CHECK_IS_FLOAT') {
    const isFloat = sender.tab ? !!activeFloats[sender.tab.windowId] : false;
    sendResponse({ isFloat });
  } else if (message.type === 'RESTORE_ALL_TO_TABS') {
    const activeIds = Object.keys(activeFloats).map(Number);
    for (const id of activeIds) {
      const data = activeFloats[id];
      if (data) {
        chrome.tabs.create({ url: data.url });
        chrome.windows.remove(id);
      }
    }
    sendResponse({ success: true });
  } else if (message.type === 'GET_BROWSER_TABS') {
    chrome.tabs.query({ windowType: 'normal' }, (tabs) => {
      sendResponse({ tabs });
    });
    return true;
  } else if (message.type === 'RESTORE_TO_TAB') {
    const windowId = sender.tab ? sender.tab.windowId : message.windowId;
    if (windowId) {
      restoreToTab(windowId, message.url);
    }
  } else if (message.type === 'REQUEST_MOVE_WIDGET') {
    chrome.tabs.sendMessage(sender.tab.id, { 
      type: 'APPLY_MOVE_WIDGET', 
      dx: message.dx, 
      dy: message.dy 
    });
  } else if (message.type === 'SWAP_WINDOWS') {
    chrome.windows.get(message.id1, (win1) => {
      chrome.windows.get(message.id2, (win2) => {
        if (win1 && win2) {
          // Swap positions and sizes
          chrome.windows.update(win1.id, { 
            left: win2.left, top: win2.top, width: win2.width, height: win2.height
          });
          chrome.windows.update(win2.id, { 
            left: win1.left, top: win1.top, width: win1.width, height: win1.height
          });
        }
      });
    });
    setWindowZoom(message.windowId, message.zoom);
  }
});

/**
 * Serializes and persists the active floats registry to local storage.
 * @function saveState
 * @description Acts as the save point for the background engine. Throttling or debouncing could be applied here in the future if state mutations become highly frequent, but current usage patterns support synchronous writes.
 */
function saveState() {
  chrome.storage.local.set({ activeFloats });
}

// Cleanup on window removed
chrome.windows.onRemoved.addListener((windowId) => {
  if (activeFloats[windowId]) {
    delete activeFloats[windowId];
    saveState();
  }
});

// Sync titles on tab update
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Find which float this tab belongs to
  for (const winId in activeFloats) {
    if (activeFloats[winId].tabId === tabId) {
      if (changeInfo.title) {
        activeFloats[winId].title = changeInfo.title;
        saveState();
      } else if (changeInfo.status === 'complete') {
        activeFloats[winId].title = tab.title || activeFloats[winId].title;
        saveState();
      }
      break;
    }
  }
});
