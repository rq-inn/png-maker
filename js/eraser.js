(function () {
  let active = false;

  function stamp(x, y, size, type) {
    const ctx = window.CanvasView.getBufferContext();
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    if (type === "square") {
      const half = size / 2;
      ctx.fillRect(x - half, y - half, size, size);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    window.CanvasView.render();
  }

  function beginErase(x, y, size, type) {
    window.UndoManager.snapshot();
    active = true;
    stamp(x, y, size, type);
  }

  function moveErase(x, y, size, type) {
    if (!active) return;
    stamp(x, y, size, type);
  }

  function endErase() {
    active = false;
  }

  window.EraserTool = {
    beginErase,
    moveErase,
    endErase,
    isActive: () => active
  };
})();
