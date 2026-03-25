(function () {
  function contractEdge() {
    const buffer = window.CanvasView.getBufferCanvas();
    if (!buffer.width || !buffer.height) return false;

    const ctx = window.CanvasView.getBufferContext();
    const imageData = ctx.getImageData(0, 0, buffer.width, buffer.height);
    const source = new Uint8ClampedArray(imageData.data);
    const { width, height, data } = imageData;
    let changed = false;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = ((y * width) + x) * 4;
        if (source[index + 3] === 0) continue;

        let touchesTransparent = false;
        for (let offsetY = -1; offsetY <= 1 && !touchesTransparent; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            if (offsetX === 0 && offsetY === 0) continue;
            const sampleX = x + offsetX;
            const sampleY = y + offsetY;
            if (sampleX < 0 || sampleY < 0 || sampleX >= width || sampleY >= height) {
              touchesTransparent = true;
              break;
            }
            const sampleIndex = ((sampleY * width) + sampleX) * 4;
            if (source[sampleIndex + 3] === 0) {
              touchesTransparent = true;
              break;
            }
          }
        }

        if (touchesTransparent) {
          data[index + 3] = 0;
          changed = true;
        }
      }
    }

    if (!changed) {
      return false;
    }

    window.UndoManager.snapshot();
    ctx.putImageData(imageData, 0, 0);
    window.CanvasView.render();
    return true;
  }

  window.ContractEdgeTool = {
    contractEdge
  };
})();
