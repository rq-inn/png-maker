(function () {
  const { AppState } = window.AppStateModule;
  const STAGE_PADDING = 80;

  const state = {
    container: null,
    stage: null,
    checkerboardCanvas: null,
    checkerboardCtx: null,
    imageCanvas: null,
    imageCtx: null,
    overlayCanvas: null,
    overlayCtx: null,
    imageBuffer: document.createElement("canvas"),
    imageBufferCtx: null,
    previewRenderer: null,
    lastLayout: null,
    shouldCenterViewport: true,
    pointerPreview: null
  };

  state.imageBufferCtx = state.imageBuffer.getContext("2d", { willReadFrequently: true });

  function configurePixelatedContext(ctx) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if ("mozImageSmoothingEnabled" in ctx) ctx.mozImageSmoothingEnabled = false;
    if ("webkitImageSmoothingEnabled" in ctx) ctx.webkitImageSmoothingEnabled = false;
    if ("msImageSmoothingEnabled" in ctx) ctx.msImageSmoothingEnabled = false;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "low";
  }

  configurePixelatedContext(state.imageBufferCtx);

  function getViewportSize() {
    const rect = state.container.getBoundingClientRect();
    return {
      width: Math.max(1, Math.floor(rect.width)),
      height: Math.max(1, Math.floor(rect.height))
    };
  }

  function fitImageToViewport() {
    if (!state.container || !state.imageBuffer.width || !state.imageBuffer.height) return;
    const viewport = getViewportSize();
    const availableWidth = Math.max(1, viewport.width - (STAGE_PADDING * 2));
    const availableHeight = Math.max(1, viewport.height - (STAGE_PADDING * 2));
    const zoom = Math.min(
      availableWidth / state.imageBuffer.width,
      availableHeight / state.imageBuffer.height,
      1
    );
    AppState.zoom = Math.min(AppState.maxZoom, Math.max(AppState.minZoom, zoom));
  }

  function getDesiredCanvasSize() {
    const viewport = getViewportSize();
    if (AppState.crop.active) {
      return viewport;
    }
    if (!AppState.imageLoaded || !state.imageBuffer.width || !state.imageBuffer.height) {
      return viewport;
    }

    const baseWidth = state.imageBuffer.width * AppState.zoom;
    const baseHeight = state.imageBuffer.height * AppState.zoom;

    return {
      width: Math.max(viewport.width, Math.ceil(baseWidth + (STAGE_PADDING * 2))),
      height: Math.max(viewport.height, Math.ceil(baseHeight + (STAGE_PADDING * 2)))
    };
  }

  function resizeStage() {
    const { width, height } = getDesiredCanvasSize();
    const changed = state.imageCanvas.width !== width || state.imageCanvas.height !== height;
    if (!changed) return false;

    state.stage.style.width = `${width}px`;
    state.stage.style.height = `${height}px`;
    [state.checkerboardCanvas, state.imageCanvas, state.overlayCanvas].forEach((canvas) => {
      canvas.width = width;
      canvas.height = height;
    });
    configurePixelatedContext(state.checkerboardCtx);
    configurePixelatedContext(state.imageCtx);
    configurePixelatedContext(state.overlayCtx);
    drawCheckerboard();
    return true;
  }

  function centerViewport() {
    const viewport = getViewportSize();
    const maxScrollLeft = Math.max(0, state.stage.offsetWidth - viewport.width);
    const maxScrollTop = Math.max(0, state.stage.offsetHeight - viewport.height);
    state.container.scrollLeft = Math.round(maxScrollLeft / 2);
    state.container.scrollTop = Math.round(maxScrollTop / 2);
  }

  function resizeCanvases() {
    resizeStage();
    render();
  }

  function initCanvas(domRefs) {
    state.container = domRefs.container;
    state.stage = domRefs.stage;
    state.checkerboardCanvas = domRefs.checkerboardCanvas;
    state.checkerboardCtx = state.checkerboardCanvas.getContext("2d");
    state.imageCanvas = domRefs.imageCanvas;
    state.imageCtx = state.imageCanvas.getContext("2d");
    state.overlayCanvas = domRefs.overlayCanvas;
    state.overlayCtx = state.overlayCanvas.getContext("2d");
    configurePixelatedContext(state.checkerboardCtx);
    configurePixelatedContext(state.imageCtx);
    configurePixelatedContext(state.overlayCtx);
    resizeCanvases();
    window.addEventListener("resize", resizeCanvases);
  }

  function drawCheckerboard() {
    const size = AppState.checkerboard.cellSize;
    const [lightColor, darkColor] = AppState.checkerboard.themes[AppState.checkerboard.theme] || AppState.checkerboard.themes.light;
    const ctx = state.checkerboardCtx;
    ctx.clearRect(0, 0, state.checkerboardCanvas.width, state.checkerboardCanvas.height);
    for (let y = 0; y < state.checkerboardCanvas.height; y += size) {
      for (let x = 0; x < state.checkerboardCanvas.width; x += size) {
        ctx.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? lightColor : darkColor;
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  function getDisplayLayout() {
    const drawWidth = state.imageBuffer.width * AppState.zoom;
    const drawHeight = state.imageBuffer.height * AppState.zoom;
    return {
      viewWidth: state.imageCanvas.width,
      viewHeight: state.imageCanvas.height,
      drawWidth,
      drawHeight,
      offsetX: (state.imageCanvas.width - drawWidth) / 2,
      offsetY: (state.imageCanvas.height - drawHeight) / 2,
      scale: AppState.zoom
    };
  }

  function loadImageToCanvas(imageSource) {
    state.imageBuffer.width = imageSource.width;
    state.imageBuffer.height = imageSource.height;
    state.imageBufferCtx.clearRect(0, 0, imageSource.width, imageSource.height);
    state.imageBufferCtx.drawImage(imageSource, 0, 0);
    fitImageToViewport();
    state.shouldCenterViewport = true;
    render();
  }

  function render() {
    resizeStage();
    state.imageCtx.clearRect(0, 0, state.imageCanvas.width, state.imageCanvas.height);
    state.overlayCtx.clearRect(0, 0, state.overlayCanvas.width, state.overlayCanvas.height);
    if (!AppState.imageLoaded || !state.imageBuffer.width || !state.imageBuffer.height) {
      state.lastLayout = null;
      return;
    }

    const layout = getDisplayLayout();
    state.lastLayout = layout;
    if (!AppState.crop.active) {
      state.imageCtx.drawImage(
        state.imageBuffer,
        0,
        0,
        state.imageBuffer.width,
        state.imageBuffer.height,
        layout.offsetX,
        layout.offsetY,
        layout.drawWidth,
        layout.drawHeight
      );
    }

    if (typeof state.previewRenderer === "function") {
      state.previewRenderer(state.overlayCtx, layout);
    }

    drawPointerPreview(layout);

    if (state.shouldCenterViewport) {
      centerViewport();
      state.shouldCenterViewport = false;
    }
  }

  function screenToCanvas(screenX, screenY) {
    const rect = state.overlayCanvas.getBoundingClientRect();
    const layout = state.lastLayout || getDisplayLayout();
    const localX = screenX - rect.left;
    const localY = screenY - rect.top;
    const canvasX = (localX - layout.offsetX) / layout.scale;
    const canvasY = (localY - layout.offsetY) / layout.scale;
    return {
      canvasX,
      canvasY,
      localX,
      localY,
      withinImage: canvasX >= 0 && canvasY >= 0 && canvasX <= state.imageBuffer.width && canvasY <= state.imageBuffer.height,
      layout
    };
  }

  function getImageData() {
    return state.imageBufferCtx.getImageData(0, 0, state.imageBuffer.width, state.imageBuffer.height);
  }

  function putImageData(imageData) {
    state.imageBuffer.width = imageData.width;
    state.imageBuffer.height = imageData.height;
    state.imageBufferCtx.putImageData(imageData, 0, 0);
    render();
  }

  function setPreviewRenderer(fnOrNull) {
    state.previewRenderer = fnOrNull;
    render();
  }

  function setPointerPreview(point) {
    state.pointerPreview = point;
    render();
  }

  function clearPointerPreview() {
    state.pointerPreview = null;
    render();
  }

  function zoomAtScreenPoint(nextZoom, screenX, screenY) {
    if (!AppState.imageLoaded || !state.imageBuffer.width || !state.imageBuffer.height) return;

    const containerRect = state.container.getBoundingClientRect();
    const viewportX = screenX - containerRect.left;
    const viewportY = screenY - containerRect.top;
    const layoutBeforeZoom = state.lastLayout || getDisplayLayout();
    const stageX = state.container.scrollLeft + viewportX;
    const stageY = state.container.scrollTop + viewportY;
    const canvasX = (stageX - layoutBeforeZoom.offsetX) / layoutBeforeZoom.scale;
    const canvasY = (stageY - layoutBeforeZoom.offsetY) / layoutBeforeZoom.scale;

    AppState.zoom = Math.min(AppState.maxZoom, Math.max(AppState.minZoom, nextZoom));
    render();

    const layout = state.lastLayout || getDisplayLayout();
    const targetX = layout.offsetX + (canvasX * layout.scale);
    const targetY = layout.offsetY + (canvasY * layout.scale);
    state.container.scrollLeft = Math.round(targetX - viewportX);
    state.container.scrollTop = Math.round(targetY - viewportY);
  }

  function drawPointerPreview(layout) {
    if (!state.pointerPreview || AppState.mode !== "eraser" || AppState.crop.active) return;
    if (!state.pointerPreview.withinImage) return;

    const ctx = state.overlayCtx;
    const size = AppState.eraserSize * layout.scale;
    const centerX = layout.offsetX + (state.pointerPreview.canvasX * layout.scale);
    const centerY = layout.offsetY + (state.pointerPreview.canvasY * layout.scale);

    ctx.save();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    if (AppState.eraserType === "square") {
      const half = size / 2;
      ctx.strokeRect(centerX - half, centerY - half, size, size);
    } else {
      ctx.beginPath();
      ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  window.CanvasView = {
    initCanvas,
    loadImageToCanvas,
    render,
    screenToCanvas,
    getImageData,
    putImageData,
    drawCheckerboard,
    setPreviewRenderer,
    setPointerPreview,
    clearPointerPreview,
    zoomAtScreenPoint,
    requestViewportCenter: () => {
      state.shouldCenterViewport = true;
    },
    getBufferCanvas: () => state.imageBuffer,
    getBufferContext: () => state.imageBufferCtx,
    getDisplayLayout
  };
})();
