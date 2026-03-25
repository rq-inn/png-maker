(function () {
  const { AppState } = window.AppStateModule;

  function configurePixelatedContext(ctx) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if ("mozImageSmoothingEnabled" in ctx) ctx.mozImageSmoothingEnabled = false;
    if ("webkitImageSmoothingEnabled" in ctx) ctx.webkitImageSmoothingEnabled = false;
    if ("msImageSmoothingEnabled" in ctx) ctx.msImageSmoothingEnabled = false;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "low";
  }

  function ratioToNumbers(value) {
    const [width, height] = String(value || "1:1").split(":").map(Number);
    return { width: width || 1, height: height || 1 };
  }

  function getFrame(layout) {
    const ratio = ratioToNumbers(AppState.crop.ratio);
    const maxWidth = layout.viewWidth * 0.72;
    const maxHeight = layout.viewHeight * 0.72;
    let width = maxWidth;
    let height = width * (ratio.height / ratio.width);
    if (height > maxHeight) {
      height = maxHeight;
      width = height * (ratio.width / ratio.height);
    }
    return {
      x: (layout.viewWidth - width) / 2,
      y: (layout.viewHeight - height) / 2,
      width,
      height
    };
  }

  function drawCenterCross(ctx, frame) {
    const centerX = frame.x + frame.width / 2;
    const centerY = frame.y + frame.height / 2;
    const size = 10;

    ctx.beginPath();
    ctx.moveTo(centerX - size, centerY);
    ctx.lineTo(centerX + size, centerY);
    ctx.moveTo(centerX, centerY - size);
    ctx.lineTo(centerX, centerY + size);
    ctx.stroke();
  }

  function drawEdgeGuide(ctx, x, y, rotation) {
    const width = 16;
    const height = 12;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.moveTo(-width / 2, -height / 2);
    ctx.lineTo(width / 2, -height / 2);
    ctx.moveTo(0, -height / 2);
    ctx.lineTo(0, height / 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawFrameGuides(ctx, frame) {
    const centerX = frame.x + frame.width / 2;
    const centerY = frame.y + frame.height / 2;
    const inset = 18;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 245, 220, 0.96)";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    drawCenterCross(ctx, frame);
    drawEdgeGuide(ctx, centerX, frame.y + inset, 0);
    drawEdgeGuide(ctx, centerX, frame.y + frame.height - inset, Math.PI);
    drawEdgeGuide(ctx, frame.x + inset, centerY, -Math.PI / 2);
    drawEdgeGuide(ctx, frame.x + frame.width - inset, centerY, Math.PI / 2);
    ctx.restore();
  }

  function getOpaqueBounds() {
    const source = window.CanvasView.getBufferCanvas();
    const ctx = window.CanvasView.getBufferContext();
    if (!source.width || !source.height || !ctx) {
      return { x: 0, y: 0, width: 1, height: 1 };
    }

    const imageData = ctx.getImageData(0, 0, source.width, source.height);
    const { data, width, height } = imageData;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const alpha = data[((y * width) + x) * 4 + 3];
        if (alpha === 0) continue;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }

    if (maxX < minX || maxY < minY) {
      return { x: 0, y: 0, width, height };
    }

    return {
      x: minX,
      y: minY,
      width: Math.max(1, (maxX - minX) + 1),
      height: Math.max(1, (maxY - minY) + 1)
    };
  }

  function fitOpaqueBoundsIntoFrame() {
    const layout = window.CanvasView.getDisplayLayout();
    const frame = getFrame(layout);
    const bounds = getOpaqueBounds();
    const baseScale = layout.scale;
    const scaleX = frame.width / (bounds.width * baseScale);
    const scaleY = frame.height / (bounds.height * baseScale);
    const fittedScale = Math.max(0.05, Math.min(8, Math.min(scaleX, scaleY)));
    const boundsCenterX = bounds.x + (bounds.width / 2);
    const boundsCenterY = bounds.y + (bounds.height / 2);
    const frameCenterX = frame.x + (frame.width / 2);
    const frameCenterY = frame.y + (frame.height / 2);

    AppState.crop.scale = fittedScale;
    AppState.crop.offsetX = frameCenterX - layout.offsetX - (boundsCenterX * baseScale * fittedScale);
    AppState.crop.offsetY = frameCenterY - layout.offsetY - (boundsCenterY * baseScale * fittedScale);
  }

  function getCropSelection() {
    if (!AppState.crop.active) return null;
    const layout = window.CanvasView.getDisplayLayout();
    const frame = getFrame(layout);
    const source = window.CanvasView.getBufferCanvas();
    const effectiveScale = layout.scale * AppState.crop.scale;
    const imageLeft = layout.offsetX + AppState.crop.offsetX;
    const imageTop = layout.offsetY + AppState.crop.offsetY;

    const rawSrcX = (frame.x - imageLeft) / effectiveScale;
    const rawSrcY = (frame.y - imageTop) / effectiveScale;
    const rawSrcW = frame.width / effectiveScale;
    const rawSrcH = frame.height / effectiveScale;
    const clippedSrcX = Math.max(0, rawSrcX);
    const clippedSrcY = Math.max(0, rawSrcY);
    const clippedSrcRight = Math.min(source.width, rawSrcX + rawSrcW);
    const clippedSrcBottom = Math.min(source.height, rawSrcY + rawSrcH);
    const clippedSrcW = clippedSrcRight - clippedSrcX;
    const clippedSrcH = clippedSrcBottom - clippedSrcY;

    if (clippedSrcW <= 1 || clippedSrcH <= 1) return null;

    return {
      srcX: clippedSrcX,
      srcY: clippedSrcY,
      srcW: clippedSrcW,
      srcH: clippedSrcH,
      destX: clippedSrcX - rawSrcX,
      destY: clippedSrcY - rawSrcY,
      destW: clippedSrcW,
      destH: clippedSrcH,
      outputW: rawSrcW,
      outputH: rawSrcH
    };
  }

  function openCropper(ratio, intent) {
    AppState.crop.active = true;
    AppState.crop.intent = intent || "crop";
    AppState.crop.ratio = ratio || AppState.crop.ratio;
    AppState.crop.dragging = false;
    AppState.crop.scale = 1;
    AppState.crop.offsetX = 0;
    AppState.crop.offsetY = 0;
    window.CanvasView.setPreviewRenderer(drawCropPreview);
    fitOpaqueBoundsIntoFrame();
    window.CanvasView.render();
  }

  function updateCropperTransform(delta, screenX, screenY) {
    const layout = window.CanvasView.getDisplayLayout();
    const rect = document.getElementById("overlayCanvas").getBoundingClientRect();
    const pointerX = screenX - rect.left;
    const pointerY = screenY - rect.top;
    const oldScale = AppState.crop.scale;
    const nextScale = Math.max(0.2, Math.min(8, oldScale * (1 + delta)));
    const baseScale = layout.scale;
    const oldImageLeft = layout.offsetX + AppState.crop.offsetX;
    const oldImageTop = layout.offsetY + AppState.crop.offsetY;
    const imageX = (pointerX - oldImageLeft) / (baseScale * oldScale);
    const imageY = (pointerY - oldImageTop) / (baseScale * oldScale);

    AppState.crop.scale = nextScale;
    AppState.crop.offsetX = pointerX - (imageX * baseScale * nextScale) - layout.offsetX;
    AppState.crop.offsetY = pointerY - (imageY * baseScale * nextScale) - layout.offsetY;
    window.CanvasView.render();
  }

  function beginCropDrag(screenX, screenY) {
    AppState.crop.dragging = true;
    AppState.crop.dragStartX = screenX;
    AppState.crop.dragStartY = screenY;
  }

  function moveCropDrag(screenX, screenY) {
    if (!AppState.crop.dragging) return;
    AppState.crop.offsetX += screenX - AppState.crop.dragStartX;
    AppState.crop.offsetY += screenY - AppState.crop.dragStartY;
    AppState.crop.dragStartX = screenX;
    AppState.crop.dragStartY = screenY;
    window.CanvasView.render();
  }

  function endCropDrag() {
    AppState.crop.dragging = false;
  }

  function commitCrop() {
    if (!AppState.crop.active) return false;
    const source = window.CanvasView.getBufferCanvas();
    const selection = getCropSelection();
    if (!selection) return false;

    window.UndoManager.snapshot();
    const temp = document.createElement("canvas");
    temp.width = Math.max(1, Math.round(selection.outputW));
    temp.height = Math.max(1, Math.round(selection.outputH));
    const tempCtx = temp.getContext("2d");
    configurePixelatedContext(tempCtx);
    tempCtx.drawImage(
      source,
      selection.srcX,
      selection.srcY,
      selection.srcW,
      selection.srcH,
      selection.destX,
      selection.destY,
      selection.destW,
      selection.destH
    );

    AppState.crop.active = false;
    AppState.crop.intent = null;
    AppState.crop.scale = 1;
    AppState.crop.offsetX = 0;
    AppState.crop.offsetY = 0;
    AppState.imageWidth = temp.width;
    AppState.imageHeight = temp.height;
    window.CanvasView.setPreviewRenderer(null);
    window.CanvasView.loadImageToCanvas(temp);
    return true;
  }

  function cancelCrop() {
    AppState.crop.active = false;
    AppState.crop.intent = null;
    AppState.crop.dragging = false;
    AppState.crop.scale = 1;
    AppState.crop.offsetX = 0;
    AppState.crop.offsetY = 0;
    window.CanvasView.setPreviewRenderer(null);
  }

  function drawCropPreview(ctx, layout) {
    if (!AppState.crop.active) return;
    const frame = getFrame(layout);
    const source = window.CanvasView.getBufferCanvas();
    const drawWidth = source.width * layout.scale * AppState.crop.scale;
    const drawHeight = source.height * layout.scale * AppState.crop.scale;
    const drawX = layout.offsetX + AppState.crop.offsetX;
    const drawY = layout.offsetY + AppState.crop.offsetY;

    AppState.crop.frame = frame;
    ctx.save();
    configurePixelatedContext(ctx);
    ctx.fillStyle = "rgba(0, 0, 0, 0.56)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.width, frame.height);
    ctx.clip();
    ctx.drawImage(source, 0, 0, source.width, source.height, drawX, drawY, drawWidth, drawHeight);
    ctx.restore();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(0, 0, ctx.canvas.width, frame.y);
    ctx.fillRect(0, frame.y + frame.height, ctx.canvas.width, ctx.canvas.height - frame.y - frame.height);
    ctx.fillRect(0, frame.y, frame.x, frame.height);
    ctx.fillRect(frame.x + frame.width, frame.y, ctx.canvas.width - frame.x - frame.width, frame.height);
    ctx.strokeStyle = "#f0aa35";
    ctx.lineWidth = 2;
    ctx.strokeRect(frame.x, frame.y, frame.width, frame.height);
    drawFrameGuides(ctx, frame);
    ctx.restore();
  }

  window.CropperTool = {
    openCropper,
    updateCropperTransform,
    beginCropDrag,
    moveCropDrag,
    endCropDrag,
    getCropSelection,
    commitCrop,
    cancelCrop,
    drawCropPreview
  };
})();
