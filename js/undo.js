(function () {
  const { AppState, pushUndo, popUndo } = window.AppStateModule;

  function snapshot() {
    if (!AppState.imageLoaded) return;
    pushUndo(window.CanvasView.getImageData());
  }

  function undo() {
    const imageData = popUndo();
    if (!imageData) return false;
    window.CanvasView.putImageData(imageData);
    AppState.imageLoaded = true;
    AppState.imageWidth = imageData.width;
    AppState.imageHeight = imageData.height;
    return true;
  }

  function canUndo() {
    return AppState.undoStack.length > 0;
  }

  window.UndoManager = {
    snapshot,
    undo,
    canUndo
  };
})();
