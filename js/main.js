(function () {
  const { AppState, setMode, setZoom, setTolerance, setEyedropperScope, setEraserType, setEraserSize, setExportSize, setLanguage, setCheckerboardTheme } = window.AppStateModule;
  let pointerDown = false;
  let dragDepth = 0;

  function refreshUi() {
    window.UILayer.syncControlsFromState();
    window.UILayer.updateZoomStatus();
    window.UILayer.updateImageInfo();
  }

  function requireImage() {
    if (AppState.imageLoaded) return true;
    window.UILayer.setStatus("STATUS_NO_IMAGE");
    return false;
  }

  function isFrameAdjusting() {
    return AppState.crop.active && AppState.mode === "crop";
  }

  function setModeWithEffects(mode) {
    if (mode === "crop" && !requireImage()) {
      return;
    }
    setMode(mode);
    if (mode === "crop") {
      window.CropperTool.openCropper(document.getElementById("cropRatioSelect").value, "crop");
      window.UILayer.setStatus("STATUS_CROP_MODE");
    } else if (AppState.crop.active) {
      window.CropperTool.cancelCrop();
    }
    window.CanvasView.render();
    refreshUi();
  }

  async function loadImageFiles(files) {
    const result = await window.ImageLoader.loadFromInput(files);
    window.UILayer.setStatus("LOADED", result.name);
    window.CanvasView.render();
    refreshUi();
    return result;
  }

  function setDropTargetActive(active) {
    document.getElementById("canvasContainer").classList.toggle("is-drop-target", active);
    document.getElementById("dropOverlay").classList.toggle("hidden", !active);
  }

  function isUnsupportedMobile() {
    const userAgent = String(navigator.userAgent || "").toLowerCase();
    return /iphone|android/.test(userAgent);
  }

  async function clearLegacyOfflineCache() {
    if (!location.protocol.startsWith("http")) return;

    if ("serviceWorker" in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
      } catch (_) {}
    }

    if ("caches" in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith("png-maker-"))
            .map((key) => caches.delete(key))
        );
      } catch (_) {}
    }
  }

  async function boot() {
    if (isUnsupportedMobile()) {
      document.getElementById("mobileUnsupported").classList.remove("hidden");
      document.getElementById("app").classList.add("hidden");
      return;
    }

    await clearLegacyOfflineCache();
    await window.UILayer.loadI18n();
    window.CanvasView.initCanvas({
      container: document.getElementById("canvasContainer"),
      stage: document.getElementById("canvasStage"),
      checkerboardCanvas: document.getElementById("checkerboardCanvas"),
      imageCanvas: document.getElementById("imageCanvas"),
      overlayCanvas: document.getElementById("overlayCanvas")
    });

    window.UILayer.applyMessages();
    window.UILayer.setStatus("READY");
    window.UILayer.bindShortcuts();
    refreshUi();

    document.getElementById("fileInput").addEventListener("change", async (event) => {
      try {
        await loadImageFiles(event.target.files);
      } catch (error) {
        window.UILayer.setStatus(error.message === "UNSUPPORTED_FILE" ? "STATUS_INVALID_FILE" : "STATUS_NO_IMAGE");
      } finally {
        event.target.value = "";
      }
    });

    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.addEventListener("click", () => setModeWithEffects(button.dataset.mode));
    });

    document.getElementById("undoButton").addEventListener("click", () => {
      if (window.UndoManager.undo()) {
        window.UILayer.setStatus("STATUS_UNDO");
        refreshUi();
      }
    });

    document.getElementById("rotateButton").addEventListener("click", () => {
      if (!requireImage()) return;
      if (window.TransformTool.rotate90()) {
        window.UILayer.setStatus("STATUS_ROTATE");
        refreshUi();
      }
    });

    document.getElementById("flipButton").addEventListener("click", () => {
      if (!requireImage()) return;
      if (window.TransformTool.flipHorizontal()) {
        window.UILayer.setStatus("STATUS_FLIP");
        refreshUi();
      }
    });

    document.getElementById("contractEdgeButton").addEventListener("click", () => {
      if (!requireImage()) return;
      if (window.ContractEdgeTool.contractEdge()) {
        window.UILayer.setStatus("STATUS_CONTRACT_EDGE");
        refreshUi();
      }
    });

    document.getElementById("saveButton").addEventListener("click", () => {
      if (!requireImage()) return;
      if (window.Exporter.exportPng()) {
        window.UILayer.setStatus("STATUS_SAVE");
        refreshUi();
      }
    });

    document.getElementById("cropApplyButton").addEventListener("click", () => {
      if (window.CropperTool.commitCrop()) {
        window.UILayer.setStatus("STATUS_CROP");
        refreshUi();
      }
    });

    document.getElementById("languageSelect").addEventListener("change", (event) => {
      setLanguage(event.target.value);
      window.UILayer.applyMessages();
      refreshUi();
    });

    document.getElementById("toleranceRange").addEventListener("input", (event) => {
      setTolerance(event.target.value);
      document.getElementById("toleranceValue").textContent = String(AppState.tolerance);
    });

    document.querySelectorAll("[data-eyedropper-scope]").forEach((button) => {
      button.addEventListener("click", () => {
        setEyedropperScope(button.dataset.eyedropperScope);
        refreshUi();
      });
    });

    document.getElementById("eraserRange").addEventListener("input", (event) => {
      setEraserSize(event.target.value);
      document.getElementById("eraserValue").textContent = String(AppState.eraserSize);
    });

    document.getElementById("eraserTypeSelect").addEventListener("change", (event) => {
      setEraserType(event.target.value);
      refreshUi();
    });

    document.getElementById("exportSizeSelect").addEventListener("change", (event) => {
      setExportSize(event.target.value);
    });

    document.getElementById("cropRatioSelect").addEventListener("change", (event) => {
      AppState.crop.ratio = event.target.value;
      if (AppState.crop.active) {
        window.CropperTool.openCropper(AppState.crop.ratio, AppState.crop.intent || "crop");
        refreshUi();
      }
    });

    document.querySelectorAll("[data-checkerboard-theme]").forEach((button) => {
      button.addEventListener("click", () => {
        setCheckerboardTheme(button.dataset.checkerboardTheme);
        window.CanvasView.drawCheckerboard();
        window.UILayer.syncControlsFromState();
      });
    });

    const overlay = document.getElementById("overlayCanvas");
    const canvasContainer = document.getElementById("canvasContainer");

    canvasContainer.addEventListener("dragenter", (event) => {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      event.preventDefault();
      dragDepth += 1;
      setDropTargetActive(true);
    });

    canvasContainer.addEventListener("dragover", (event) => {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      setDropTargetActive(true);
    });

    canvasContainer.addEventListener("dragleave", (event) => {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      event.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0 || event.currentTarget === event.target) {
        setDropTargetActive(false);
      }
    });

    canvasContainer.addEventListener("drop", async (event) => {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      event.preventDefault();
      dragDepth = 0;
      setDropTargetActive(false);
      try {
        await loadImageFiles(event.dataTransfer.files);
      } catch (error) {
        window.UILayer.setStatus(error.message === "UNSUPPORTED_FILE" ? "STATUS_INVALID_FILE" : "STATUS_NO_IMAGE");
      }
    });

    overlay.addEventListener("pointerdown", (event) => {
      if (!requireImage()) return;
      pointerDown = true;
      overlay.setPointerCapture(event.pointerId);
      const point = window.CanvasView.screenToCanvas(event.clientX, event.clientY);
      window.CanvasView.setPointerPreview(point);
      if (isFrameAdjusting()) {
        window.CropperTool.beginCropDrag(event.clientX, event.clientY);
        return;
      }
      if (AppState.mode === "eyedropper" && point.withinImage) {
        if (window.BackgroundRemover.removeByEyedropper(point.canvasX, point.canvasY, AppState.tolerance, AppState.eyedropperScope)) {
          window.UILayer.setStatus("STATUS_REMOVED");
          refreshUi();
        }
        return;
      }
      if (AppState.mode === "eraser" && point.withinImage) {
        window.EraserTool.beginErase(point.canvasX, point.canvasY, AppState.eraserSize, AppState.eraserType);
        return;
      }
      if ((AppState.mode === "circle_mask" || AppState.mode === "rect_mask") && point.withinImage) {
        window.ShapeMaskTool.beginShapeSelection(AppState.mode, point.canvasX, point.canvasY);
        window.ShapeMaskTool.updateShapeSelection(point.canvasX, point.canvasY, event.shiftKey);
        return;
      }
    });

    overlay.addEventListener("pointermove", (event) => {
      if (!AppState.imageLoaded) return;
      const point = window.CanvasView.screenToCanvas(event.clientX, event.clientY);
      window.CanvasView.setPointerPreview(point);
    });

    overlay.addEventListener("pointermove", (event) => {
      if (!pointerDown || !AppState.imageLoaded) return;
      const point = window.CanvasView.screenToCanvas(event.clientX, event.clientY);
      if (isFrameAdjusting()) {
        window.CropperTool.moveCropDrag(event.clientX, event.clientY);
        return;
      }
      if (AppState.mode === "eraser" && point.withinImage) {
        window.EraserTool.moveErase(point.canvasX, point.canvasY, AppState.eraserSize, AppState.eraserType);
      } else if (AppState.shapeSelection.active) {
        window.ShapeMaskTool.updateShapeSelection(point.canvasX, point.canvasY, event.shiftKey);
      }
    });

    overlay.addEventListener("pointerup", () => {
      if (!pointerDown) return;
      pointerDown = false;
      if (AppState.mode === "eraser") {
        window.EraserTool.endErase();
        window.UILayer.setStatus("STATUS_ERASE");
      } else if (AppState.shapeSelection.active) {
        if (window.ShapeMaskTool.commitShapeSelection()) {
          window.UILayer.setStatus("STATUS_MASK");
        }
      } else if (isFrameAdjusting()) {
        window.CropperTool.endCropDrag();
      }
      refreshUi();
    });

    overlay.addEventListener("pointerleave", () => {
      pointerDown = false;
      window.CanvasView.clearPointerPreview();
    });

    overlay.addEventListener("wheel", (event) => {
      event.preventDefault();
      if (!requireImage()) return;
      if (isFrameAdjusting()) {
        window.CropperTool.updateCropperTransform(
          event.deltaY < 0 ? 0.05 : -0.05,
          event.clientX,
          event.clientY
        );
      } else {
        window.CanvasView.zoomAtScreenPoint(
          AppState.zoom * (event.deltaY < 0 ? 1.1 : 0.9),
          event.clientX,
          event.clientY
        );
      }
      refreshUi();
    }, { passive: false });

  }

  window.addEventListener("DOMContentLoaded", boot);
})();
