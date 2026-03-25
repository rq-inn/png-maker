(function () {
  const { AppState } = window.AppStateModule;

  function rotate90() {
    const source = window.CanvasView.getBufferCanvas();
    if (!source.width || !source.height) return false;
    window.UndoManager.snapshot();
    const temp = document.createElement("canvas");
    temp.width = source.height;
    temp.height = source.width;
    const ctx = temp.getContext("2d");
    ctx.translate(temp.width / 2, temp.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
    AppState.rotation = (AppState.rotation + 90) % 360;
    AppState.imageWidth = temp.width;
    AppState.imageHeight = temp.height;
    window.CanvasView.loadImageToCanvas(temp);
    return true;
  }

  function flipHorizontal() {
    const source = window.CanvasView.getBufferCanvas();
    if (!source.width || !source.height) return false;
    window.UndoManager.snapshot();
    const temp = document.createElement("canvas");
    temp.width = source.width;
    temp.height = source.height;
    const ctx = temp.getContext("2d");
    ctx.translate(temp.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, 0, 0);
    AppState.flippedX = !AppState.flippedX;
    window.CanvasView.loadImageToCanvas(temp);
    return true;
  }

  window.TransformTool = {
    rotate90,
    flipHorizontal
  };
})();
