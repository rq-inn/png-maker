(function () {
  const STORAGE_KEYS = {
    language: "pngmaker_language",
    exportIndex: "pngmaker_export_index",
    checkerboardTheme: "pngmaker_checkerboard_theme",
  };

  function detectInitialLanguage() {
    const savedLanguage = localStorage.getItem(STORAGE_KEYS.language);
    if (savedLanguage) return savedLanguage;

    const browserLanguages = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || ""];

    const normalizedLanguages = browserLanguages
      .map((language) => String(language || "").toLowerCase())
      .filter(Boolean);

    if (normalizedLanguages.some((language) => language.startsWith("ja"))) {
      return "L2";
    }

    if (normalizedLanguages.some((language) => language.startsWith("zh"))) {
      return "L3";
    }

    return "L1";
  }

  const AppState = {
    mode: "eyedropper",
    zoom: 1,
    minZoom: 0.1,
    maxZoom: 8,
    tolerance: 30,
    eyedropperScope: "all",
    eraserType: "circle",
    eraserSize: 20,
    exportSize: 512,
    exportIndex: Number(localStorage.getItem(STORAGE_KEYS.exportIndex) || "1"),
    rotation: 0,
    flippedX: false,
    undoStack: [],
    imageLoaded: false,
    language: detectInitialLanguage(),
    imageWidth: 0,
    imageHeight: 0,
    shapeSelection: {
      active: false,
      type: null,
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0
    },
    crop: {
      active: false,
      intent: null,
      ratio: "1:1",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      dragStartX: 0,
      dragStartY: 0,
      frame: null
    },
    checkerboard: {
      cellSize: 16,
      theme: localStorage.getItem(STORAGE_KEYS.checkerboardTheme) || "light",
      themes: {
        light: ["#ffffff", "#dde2e6"],
        mid: ["#7f7f7f", "#6a6a6a"],
        dark: ["#444444", "#353535"]
      }
    }
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function resetForImage(width, height) {
    AppState.imageLoaded = true;
    AppState.imageWidth = width;
    AppState.imageHeight = height;
    AppState.zoom = 1;
    AppState.rotation = 0;
    AppState.flippedX = false;
    AppState.undoStack = [];
    AppState.shapeSelection.active = false;
    AppState.crop.active = false;
    AppState.crop.intent = null;
    AppState.crop.scale = 1;
    AppState.crop.offsetX = 0;
    AppState.crop.offsetY = 0;
  }

  function setMode(mode) {
    AppState.mode = mode;
  }

  function setZoom(zoom) {
    AppState.zoom = clamp(zoom, AppState.minZoom, AppState.maxZoom);
  }

  function setTolerance(value) {
    AppState.tolerance = clamp(Number(value) || 0, 0, 765);
  }

  function setEyedropperScope(value) {
    AppState.eyedropperScope = value === "contiguous" ? "contiguous" : "all";
  }

  function setEraserSize(value) {
    AppState.eraserSize = clamp(Number(value) || 0, 1, 400);
  }

  function setEraserType(value) {
    AppState.eraserType = value === "square" ? "square" : "circle";
  }

  function setExportSize(value) {
    AppState.exportSize = Number(value) || 512;
  }

  function setLanguage(language) {
    AppState.language = language;
    localStorage.setItem(STORAGE_KEYS.language, AppState.language);
  }

  function setCheckerboardTheme(theme) {
    AppState.checkerboard.theme = AppState.checkerboard.themes[theme] ? theme : "light";
    localStorage.setItem(STORAGE_KEYS.checkerboardTheme, AppState.checkerboard.theme);
  }

  function pushUndo(imageData) {
    AppState.undoStack.push(imageData);
    if (AppState.undoStack.length > 20) {
      AppState.undoStack.shift();
    }
  }

  function popUndo() {
    return AppState.undoStack.pop() || null;
  }

  function saveExportIndex() {
    localStorage.setItem(STORAGE_KEYS.exportIndex, String(AppState.exportIndex));
  }

  window.AppStateModule = {
    AppState,
    resetForImage,
    setMode,
    setZoom,
    setTolerance,
    setEyedropperScope,
    setEraserType,
    setEraserSize,
    setExportSize,
    setLanguage,
    setCheckerboardTheme,
    pushUndo,
    popUndo,
    saveExportIndex
  };
})();
