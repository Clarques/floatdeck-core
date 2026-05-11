/**
 * FloatDeck i18n Manager
 */

const translations = {
  en: {
    appName: "FloatDeck",
    appTagline: "Deck",
    floatTab: "Float Current Tab",
    openDashboard: "FloatDeck Central",
    manifestInfo: "Manifest V3 • Float Engine v1.0",
    systemRam: "System RAM",
    layoutEngine: "Layout Engine",
    grid2x2: "Grid 2x2",
    sideBySide: "Side-by-Side",
    pipMode: "PiP Mode",
    columns3: "3 Columns",
    grid3x3: "3x3 Grid",
    focusAll: "Focus All",
    minimizeAll: "Minimize All",
    closeAll: "Close All",
    activeMiniatures: "Active Miniatures",
    noActiveMiniatures: "No active miniatures. Float a tab to begin.",
    memory: "Memory",
    status: "Status",
    focus: "Focus",
    close: "Close",
    confirmCloseAll: "Are you sure you want to close all miniatures?",
    floatThisPage: "Float this page (FloatDeck)",
    selectSize: "Select Window Size",
    saveDefault: "Save as default",
    aspect16_9: "16:9 (Widescreen)",
    aspect4_3: "4:3 (Standard)",
    aspect1_1: "1:1 (Square)",
    aspect9_16: "9:16 (Mobile)",
    cancel: "Cancel",
    confirm: "Apply",
    proTips: "Pro Tips",
    lockAspect: "Lock Aspect Ratio",
    unlockAspect: "Unlock Aspect Ratio",
    changeAspect: "Change Aspect Ratio",
    closeOriginal: "Close original tab",
    access: "Access",
    openNew: "Open New",
    remove: "Remove",
    savedZoom: "Saved Zoom",
    workspaceTitle: "Workspace",
    layoutEngineTitle: "Layout Engine",
    libraryTitle: "App Library",
    settingsTitle: "Settings",
    openMainDeck: "Open Main Deck",
    restoreToTabs: "Restore to Tabs",
    saveLayout: "Save Layout",
    savedLayouts: "Saved Layouts",
    layoutName: "Layout Name",
    noSavedLayouts: "No saved layouts yet.",
    apply: "Apply",
    delete: "Delete",
    save: "Save",
    saved: "Saved",
    duplicate: "Duplicate",
    libraryTip: "Launch your favorite apps instantly.",
    generalSettings: "General Settings",
    language: "Language",
    languageDesc: "Choose your preferred interface language.",
    themeMode: "Theme Mode",
    themeModeDesc: "Toggle between Light and Dark interface.",
    defaultZoom: "Default Miniature Zoom",
    defaultZoomDesc: "Automatically scale content to fit better.",
    dbManagement: "Database Management",
    dbManagementDesc: "Clear all saved layouts and library apps.",
    clearDatabase: "Clear Database",
    libraryEmpty: "Your library is empty. Save windows to access them quickly here.",
    darkMode: "🌙 Dark Mode",
    lightMode: "☀️ Light Mode",
    simulatorSubtitle: "Drag and drop windows to organize your layout.",
    tutWelcomeTitle: "Welcome to FloatDeck!",
    tutWelcomeText: "This is your Workspace. Here you can monitor and manage all your active floating miniatures in real-time.",
    tutLayoutTitle: "Precision Control",
    tutLayoutText: "In the Layout Engine, you can create perfect grids and snap your windows into organized presets. Try dragging the preview windows!",
    tutLibraryTitle: "Your Personal Dock",
    tutLibraryText: "Save your most-used tools in the App Library. They'll stay persistent so you can launch your workspace with one click.",
    tutFinalTitle: "Help us grow!",
    tutFinalText: "We are in Beta. If you find any issues, use the 'System Diagnostics' below to report them. We'd love your feedback!",
    tutNext: "Next Step",
    tutFinish: "Got it!",
    resetTutorial: "Reset Tutorial",
    betaFeedback: "Beta Feedback",
    feedbackTooltip: "Thanks for testing! 🚀 Share your ideas for new features, improvements or adjustments. Your feedback is vital!",
    // Workspace Actions Tooltips
    tipFocusAll: "Bring all floating windows to the front.",
    tipMinimizeAll: "Hide all floating windows from view.",
    tipRestoreAll: "Turn all miniatures back into regular browser tabs.",
    tipCloseAll: "Close all active miniatures and their windows."
  },
  pt: {
    appName: "FloatDeck",
    appTagline: "Deck",
    floatTab: "Flutuar Aba Atual",
    openDashboard: "Painel FloatDeck",
    manifestInfo: "Manifest V3 • Motor Float v1.0",
    systemRam: "RAM do Sistema:",
    layoutEngine: "Motor de Layout",
    grid2x2: "Grade 2x2",
    sideBySide: "Lado a Lado",
    pipMode: "Modo PiP",
    columns3: "3 Colunas",
    grid3x3: "3x3 Grade",
    focusAll: "Focar Tudo",
    minimizeAll: "Minimizar Tudo",
    closeAll: "Fechar Tudo",
    activeMiniatures: "Miniaturas Ativas",
    noActiveMiniatures: "Nenhuma miniatura ativa. Flutue uma aba para começar.",
    memory: "Memória",
    status: "Status",
    focus: "Focar",
    close: "Fechar",
    confirmCloseAll: "Tem certeza que deseja fechar todas as miniaturas?",
    floatThisPage: "Flutuar esta página (FloatDeck)",
    selectSize: "Selecione o Tamanho",
    saveDefault: "Salvar como padrão",
    aspect16_9: "16:9 (Widescreen)",
    aspect4_3: "4:3 (Padrão)",
    aspect1_1: "1:1 (Quadrado)",
    aspect9_16: "9:16 (Celular)",
    cancel: "Cancelar",
    confirm: "Aplicar",
    proTips: "Dicas",
    lockAspect: "Travar Proporção",
    unlockAspect: "Destravar Proporção",
    changeAspect: "Mudar Proporção",
    closeOriginal: "Fechar aba original",
    access: "Acessar",
    openNew: "Abrir Novo",
    remove: "Remover",
    savedZoom: "Zoom Salvo",
    workspaceTitle: "Workspace",
    layoutEngineTitle: "Motor de Layout",
    libraryTitle: "App Library",
    settingsTitle: "Configurações",
    openMainDeck: "Abrir Deck Principal",
    restoreToTabs: "Restaurar em Abas",
    saveLayout: "Salvar Layout",
    savedLayouts: "Layouts Salvos",
    layoutName: "Nome do Layout",
    noSavedLayouts: "Nenhum layout salvo ainda.",
    apply: "Aplicar",
    delete: "Excluir",
    save: "Salvar",
    saved: "Salvo",
    duplicate: "Duplicar",
    libraryTip: "Lance seus aplicativos favoritos instantaneamente.",
    generalSettings: "Configurações Gerais",
    language: "Idioma",
    languageDesc: "Escolha o seu idioma de interface preferido.",
    themeMode: "Modo de Tema",
    themeModeDesc: "Alternar entre interface Clara e Escura.",
    defaultZoom: "Zoom Padrão da Miniatura",
    defaultZoomDesc: "Escala automaticamente o conteúdo para melhor ajuste.",
    dbManagement: "Gerenciamento de Banco de Dados",
    dbManagementDesc: "Limpa todos os layouts salvos e apps da biblioteca.",
    clearDatabase: "Limpar Banco de Dados",
    libraryEmpty: "Sua biblioteca está vazia. Salve janelas para acessá-las rapidamente aqui.",
    darkMode: "🌙 Modo Escuro",
    lightMode: "☀️ Modo Claro",
    simulatorSubtitle: "Arraste e solte as janelas para organizar seu layout.",
    tutWelcomeTitle: "Bem-vindo ao FloatDeck!",
    tutWelcomeText: "Este é seu Workspace. Aqui você monitora e gerencia todas as suas miniaturas flutuantes ativas em tempo real.",
    tutLayoutTitle: "Controle de Precisão",
    tutLayoutText: "No Layout Engine, você cria grids perfeitos e organiza janelas em presets. Tente arrastar as janelas de prévia!",
    tutLibraryTitle: "Sua Docagem Pessoal",
    tutLibraryText: "Salve suas ferramentas mais usadas na App Library. Elas ficam salvas para você abrir seu fluxo de trabalho com um clique.",
    tutFinalTitle: "Ajude-nos a crescer!",
    tutFinalText: "Estamos em Beta. Se encontrar erros, use o 'System Diagnostics' abaixo para reportar. Adoraríamos seu feedback!",
    tutNext: "Próximo Passo",
    tutFinish: "Entendido!",
    resetTutorial: "Reiniciar Tutorial",
    betaFeedback: "Feedback do Beta",
    feedbackTooltip: "Obrigado por testar! 🚀 Compartilhe suas ideias de melhorias, ajustes ou novas funções. Seu feedback é fundamental!",
    // Workspace Actions Tooltips
    tipFocusAll: "Traz todas as janelas flutuantes para a frente.",
    tipMinimizeAll: "Oculta todas as janelas flutuantes da visão.",
    tipRestoreAll: "Transforma todas as miniaturas de volta em abas comuns do navegador.",
    tipCloseAll: "Fecha todas as miniaturas ativas e suas janelas."
  }
};

/**
 * Gets the current language or defaults to system/english
 */
async function getLanguage() {
  const data = await chrome.storage.local.get('language');
  if (data.language) return data.language;

  // Detect system language
  const sysLang = navigator.language.startsWith('pt') ? 'pt' : 'en';
  return sysLang;
}

/**
 * Sets and saves the language
 */
async function setLanguage(lang) {
  await chrome.storage.local.set({ language: lang });
}

/**
 * Applies translations to the current document
 */
async function applyTranslations() {
  const lang = await getLanguage();
  const t = translations[lang];

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = t[key];
      } else {
        el.textContent = t[key];
      }
    }
  });

  // Update specific attributes like titles
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) el.title = t[key];
  });

  document.documentElement.lang = lang;
  return lang;
}
