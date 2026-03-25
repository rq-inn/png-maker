(function () {
  const { AppState, saveExportIndex } = window.AppStateModule;

  function nextExportFileName() {
    const fileName = `${String(AppState.exportIndex).padStart(2, "0")}_PNGmaker.png`;
    AppState.exportIndex += 1;
    saveExportIndex();
    return fileName;
  }

  function exportPng() {
    if (AppState.crop.active && AppState.mode === "crop") {
      return exportPngFromCrop(AppState.exportSize);
    }

    const source = window.CanvasView.getBufferCanvas();
    if (!source.width || !source.height) return false;

    const temp = document.createElement("canvas");
    temp.width = source.width;
    temp.height = source.height;
    temp.getContext("2d").drawImage(source, 0, 0);
    temp.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = nextExportFileName();
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
    return true;
  }

  function exportPngFromCrop(size) {
    const source = window.CanvasView.getBufferCanvas();
    const selection = window.CropperTool.getCropSelection();
    if (!source.width || !source.height || !selection) return false;

    const maxEdge = Number(size) || AppState.exportSize;
    const scale = maxEdge / Math.max(selection.outputW, selection.outputH);
    const width = Math.max(1, Math.round(selection.outputW * scale));
    const height = Math.max(1, Math.round(selection.outputH * scale));
    const temp = document.createElement("canvas");
    temp.width = width;
    temp.height = height;
    temp.getContext("2d").drawImage(
      source,
      selection.srcX,
      selection.srcY,
      selection.srcW,
      selection.srcH,
      selection.destX * scale,
      selection.destY * scale,
      selection.destW * scale,
      selection.destH * scale
    );
    temp.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = nextExportFileName();
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
    return true;
  }

  window.Exporter = {
    exportPng,
    exportPngFromCrop,
    nextExportFileName
  };
})();
