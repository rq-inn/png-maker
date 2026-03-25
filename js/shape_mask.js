(function () {
  const { AppState } = window.AppStateModule;

  function normalizeSelection() {
    return {
      x: Math.min(AppState.shapeSelection.startX, AppState.shapeSelection.endX),
      y: Math.min(AppState.shapeSelection.startY, AppState.shapeSelection.endY),
      width: Math.abs(AppState.shapeSelection.endX - AppState.shapeSelection.startX),
      height: Math.abs(AppState.shapeSelection.endY - AppState.shapeSelection.startY)
    };
  }

  function beginShapeSelection(mode, x, y) {
    AppState.shapeSelection.active = true;
    AppState.shapeSelection.type = mode;
    AppState.shapeSelection.startX = x;
    AppState.shapeSelection.startY = y;
    AppState.shapeSelection.endX = x;
    AppState.shapeSelection.endY = y;
    window.CanvasView.setPreviewRenderer(drawShapePreview);
  }

  function updateShapeSelection(x, y, keepAspect) {
    if (keepAspect) {
      const dx = x - AppState.shapeSelection.startX;
      const dy = y - AppState.shapeSelection.startY;
      const size = Math.max(Math.abs(dx), Math.abs(dy));
      AppState.shapeSelection.endX = AppState.shapeSelection.startX + Math.sign(dx || 1) * size;
      AppState.shapeSelection.endY = AppState.shapeSelection.startY + Math.sign(dy || 1) * size;
    } else {
      AppState.shapeSelection.endX = x;
      AppState.shapeSelection.endY = y;
    }
    window.CanvasView.render();
  }

  function commitShapeSelection() {
    if (!AppState.shapeSelection.active) return false;
    const { x, y, width, height } = normalizeSelection();
    if (width < 1 || height < 1) {
      cancelShapeSelection();
      return false;
    }

    window.UndoManager.snapshot();
    const source = window.CanvasView.getBufferCanvas();
    const temp = document.createElement("canvas");
    temp.width = source.width;
    temp.height = source.height;
    const tempCtx = temp.getContext("2d");
    tempCtx.save();
    tempCtx.beginPath();
    if (AppState.shapeSelection.type === "circle_mask") {
      tempCtx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    } else {
      tempCtx.rect(x, y, width, height);
    }
    tempCtx.clip();
    tempCtx.drawImage(source, 0, 0);
    tempCtx.restore();

    const ctx = window.CanvasView.getBufferContext();
    ctx.clearRect(0, 0, source.width, source.height);
    ctx.drawImage(temp, 0, 0);
    cancelShapeSelection();
    window.CanvasView.render();
    return true;
  }

  function cancelShapeSelection() {
    AppState.shapeSelection.active = false;
    AppState.shapeSelection.type = null;
    window.CanvasView.setPreviewRenderer(null);
  }

  function drawShapePreview(ctx, layout) {
    if (!AppState.shapeSelection.active) return;
    const { x, y, width, height } = normalizeSelection();
    const screenX = layout.offsetX + x * layout.scale;
    const screenY = layout.offsetY + y * layout.scale;
    const screenW = width * layout.scale;
    const screenH = height * layout.scale;

    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalCompositeOperation = "destination-out";
    if (AppState.shapeSelection.type === "circle_mask") {
      ctx.beginPath();
      ctx.ellipse(screenX + screenW / 2, screenY + screenH / 2, Math.max(2, screenW / 2), Math.max(2, screenH / 2), 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(screenX, screenY, screenW, screenH);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#f7c25c";
    ctx.lineWidth = 2;
    if (AppState.shapeSelection.type === "circle_mask") {
      ctx.beginPath();
      ctx.ellipse(screenX + screenW / 2, screenY + screenH / 2, Math.max(2, screenW / 2), Math.max(2, screenH / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(screenX, screenY, screenW, screenH);
    }
    ctx.restore();
  }

  window.ShapeMaskTool = {
    beginShapeSelection,
    updateShapeSelection,
    commitShapeSelection,
    cancelShapeSelection,
    drawShapePreview
  };
})();
