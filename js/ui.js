(function () {
  const { AppState } = window.AppStateModule;

  const store = {
    languages: [],
    messages: {}
  };

  const fallbackLanguagesCsv = "number,name_L1,name_L2,name_L3\nL1,English,Japanese,Traditional Chinese\nL2,Japanese,Japanese,Traditional Chinese\nL3,Traditional Chinese,Japanese,Traditional Chinese";
  const fallbackMessagesCsv = "key,name_L1,name_L2,name_L3\nAPP_TITLE,Transparent PNG Maker,Transparent PNG Maker,Transparent PNG Maker\nLOAD,Load,Load,Load\nUNDO,Undo,Undo,Undo\nROTATE90,Rotate90,Rotate90,Rotate90\nFLIP,Flip,Flip,Flip\nSAVE,Save,Save,Save\nMODE,Mode,Mode,Mode\nHINT,Hint,Hint,Hint\nEYEDROPPER,Eyedropper,Eyedropper,Eyedropper\nERASER,Eraser,Eraser,Eraser\nCONTRACT_EDGE,Contract Edge,Contract Edge,Contract Edge\nCIRCLE_MASK,CircleMask,CircleMask,CircleMask\nRECT_MASK,RectMask,RectMask,RectMask\nCROP,Crop,Crop,Crop\nTOLERANCE,Tolerance,Tolerance,Tolerance\nERASER_SIZE,EraserSize,EraserSize,EraserSize\nEXPORT_SIZE,Export Size,Export Size,Export Size\nCROP_RATIO,Crop Ratio,Crop Ratio,Crop Ratio\nHINT_WHEEL,Wheel: Zoom,Wheel: Zoom,Wheel: Zoom\nHINT_SHIFT,Shift: Fix circle/square,Shift: Fix circle/square,Shift: Fix circle/square\nHINT_UNDO,Ctrl+Z: Undo,Ctrl+Z: Undo,Ctrl+Z: Undo\nHINT_CROP,\"Crop mode: drag image, wheel to scale, camera to apply\",Crop mode: drag image, wheel to scale, camera to apply,Crop mode: drag image, wheel to scale, camera to apply\nDROP_IMAGE,Drag image here,ここにドロップしてください,將圖片拖曳到此處\nREADY,Ready,Ready,Ready\nNO_IMAGE,No image,No image,No image\nLOADED,Loaded:,Loaded:,Loaded:\nSTATUS_UNDO,Undone,Undone,Undone\nSTATUS_REMOVED,Background removed,Background removed,Background removed\nSTATUS_ERASE,Erased,Erased,Erased\nSTATUS_CONTRACT_EDGE,Edge contracted,Edge contracted,Edge contracted\nSTATUS_MASK,Masked outside selection,Masked outside selection,Masked outside selection\nSTATUS_ROTATE,Rotated 90 degrees,Rotated 90 degrees,Rotated 90 degrees\nSTATUS_FLIP,Flipped horizontally,Flipped horizontally,Flipped horizontally\nSTATUS_CROP,Cropped,Cropped,Cropped\nSTATUS_SAVE,Saved PNG,Saved PNG,Saved PNG\nSTATUS_NO_IMAGE,Load an image first,Load an image first,Load an image first\nSTATUS_INVALID_FILE,Only jpg/jpeg/png are supported,Only jpg/jpeg/png are supported,Only jpg/jpeg/png are supported\nSTATUS_CROP_MODE,Crop mode enabled,Crop mode enabled,Crop mode enabled\nLANGUAGE,Language,Language,Language\nCROP_LABEL,Crop,Crop,Crop";

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      const next = text[i + 1];
      if (ch === "\"") {
        if (inQuotes && next === "\"") {
          cell += "\"";
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        row.push(cell);
        cell = "";
      } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
        if (ch === "\r" && next === "\n") i += 1;
        row.push(cell);
        if (row.some((item) => item !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    const [header, ...body] = rows;
    return body.map((values) => Object.fromEntries(header.map((key, index) => [key, values[index] || ""])));
  }

  async function loadCsv(path, fallback) {
    try {
      const response = await fetch(path);
      if (!response.ok) throw new Error("CSV_FETCH_FAILED");
      return parseCsv(await response.text());
    } catch (_) {
      return parseCsv(fallback);
    }
  }

  async function loadI18n() {
    store.languages = await loadCsv("./csv/language.csv", fallbackLanguagesCsv);
    const messages = await loadCsv("./csv/message.csv", fallbackMessagesCsv);
    store.messages = Object.fromEntries(messages.map((row) => [row.key, row]));
  }

  function t(key) {
    const row = store.messages[key];
    if (!row) return key;
    return row[`name_${AppState.language}`] || row.name_L1 || key;
  }

  function setStatus(key, suffix) {
    document.getElementById("statusMessage").textContent = suffix ? `${t(key)} ${suffix}` : t(key);
  }

  function setTextIfPresent(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  function renderLanguageOptions() {
    const select = document.getElementById("languageSelect");
    select.innerHTML = "";
    store.languages.forEach((lang) => {
      const option = document.createElement("option");
      option.value = lang.number;
      option.textContent = lang[`name_${AppState.language}`] || lang.name_L1 || lang.number;
      option.selected = lang.number === AppState.language;
      select.appendChild(option);
    });
  }

  function updateImageInfo() {
    document.getElementById("imageInfo").textContent = AppState.imageLoaded ? `${AppState.imageWidth} x ${AppState.imageHeight}` : t("NO_IMAGE");
  }

  function updateZoomStatus() {
    document.getElementById("zoomStatus").textContent = `Zoom: ${Math.round(AppState.zoom * 100)}%`;
  }

  function syncCheckerboardTheme() {
    document.querySelectorAll("[data-checkerboard-theme]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.checkerboardTheme === AppState.checkerboard.theme);
    });
  }

  function getEyedropperScopeText(scope) {
    const labels = {
      all: {
        L1: "All",
        L2: "\u5168\u90e8",
        L3: "\u5168\u90e8"
      },
      contiguous: {
        L1: "Contiguous",
        L2: "\u9023\u7d9a",
        L3: "\u9023\u7e8c"
      }
    };
    const row = labels[scope];
    return row?.[AppState.language] || row?.L1 || "";
  }

  function syncEyedropperScopeButtons() {
    document.querySelectorAll("[data-eyedropper-scope]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.eyedropperScope === AppState.eyedropperScope);
    });
  }

  function applyMessages() {
    document.title = t("APP_TITLE");
    setTextIfPresent("appTitle", t("APP_TITLE"));
    setTextIfPresent("loadLabel", t("LOAD"));
    setTextIfPresent("undoButton", t("UNDO"));
    setTextIfPresent("rotateButton", t("ROTATE90"));
    setTextIfPresent("flipButton", t("FLIP"));
    setTextIfPresent("saveButton", t("SAVE"));
    setTextIfPresent("modeTitle", t("MODE"));
    setTextIfPresent("hintTitle", t("HINT"));
    setTextIfPresent("eyedropperLabel", t("EYEDROPPER"));
    setTextIfPresent("eraserModeLabel", t("ERASER"));
    setTextIfPresent("circleMaskLabel", t("CIRCLE_MASK"));
    setTextIfPresent("rectMaskLabel", t("RECT_MASK"));
    setTextIfPresent("modeEyedropperButton", t("EYEDROPPER"));
    setTextIfPresent("modeEraserButton", t("ERASER"));
    setTextIfPresent("modeCircleMaskButton", t("CIRCLE_MASK"));
    setTextIfPresent("modeRectMaskButton", t("RECT_MASK"));
    setTextIfPresent("contractEdgeButton", t("CONTRACT_EDGE"));
    setTextIfPresent("cropModeButton", t("CROP"));
    setTextIfPresent("toleranceLabel", t("TOLERANCE"));
    setTextIfPresent("eraserLabel", t("ERASER_SIZE"));
    setTextIfPresent("exportLabel", t("EXPORT_SIZE"));
    setTextIfPresent("cropRatioLabel", t("CROP_RATIO"));
    setTextIfPresent("eraserTypeTitle", "Type");
    setTextIfPresent("eraserTypeCircleOption", "Type O");
    setTextIfPresent("eraserTypeSquareOption", "Type []");
    setTextIfPresent("hintWheel", t("HINT_WHEEL"));
    setTextIfPresent("hintShift", t("HINT_SHIFT"));
    setTextIfPresent("hintUndo", t("HINT_UNDO"));
    setTextIfPresent("hintCrop", t("HINT_CROP"));
    setTextIfPresent("emptyStateMessage", t("DROP_IMAGE"));
    setTextIfPresent("dropOverlayMessage", t("DROP_IMAGE"));
    setTextIfPresent("cropModeLabel", t("CROP_LABEL"));
    setTextIfPresent("eyedropperScopeAllButton", getEyedropperScopeText("all"));
    setTextIfPresent("eyedropperScopeContiguousButton", getEyedropperScopeText("contiguous"));
    renderLanguageOptions();
    syncCheckerboardTheme();
    syncEyedropperScopeButtons();
    updateImageInfo();
    updateZoomStatus();
  }

  function syncControlsFromState() {
    const saveButton = document.getElementById("saveButton");
    document.getElementById("toleranceRange").value = String(AppState.tolerance);
    document.getElementById("toleranceValue").textContent = String(AppState.tolerance);
    document.getElementById("eraserTypeSelect").value = AppState.eraserType;
    document.getElementById("eraserRange").value = String(AppState.eraserSize);
    document.getElementById("eraserValue").textContent = String(AppState.eraserSize);
    document.getElementById("exportSizeSelect").value = String(AppState.exportSize);
    document.getElementById("cropRatioSelect").value = AppState.crop.ratio;
    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.mode === AppState.mode);
    });
    syncEyedropperScopeButtons();
    document.getElementById("emptyState").classList.toggle("hidden", AppState.imageLoaded);
    document.getElementById("cropHud").classList.toggle("hidden", !AppState.crop.active);
    document.getElementById("undoButton").disabled = !window.UndoManager.canUndo();
    saveButton.textContent = t("SAVE");
    saveButton.classList.toggle("is-crop-active", AppState.crop.active);
    syncCheckerboardTheme();
  }

  function bindShortcuts() {
    window.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (window.UndoManager.undo()) {
          setStatus("STATUS_UNDO");
          syncControlsFromState();
          updateImageInfo();
        }
      }

      if (event.key === "Escape" && AppState.crop.active) {
        window.CropperTool.cancelCrop();
        syncControlsFromState();
      }
    });
  }

  window.UILayer = {
    loadI18n,
    t,
    setStatus,
    renderLanguageOptions,
    applyMessages,
    syncControlsFromState,
    updateImageInfo,
    updateZoomStatus,
    bindShortcuts
  };
})();
