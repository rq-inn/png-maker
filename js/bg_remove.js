(function () {
  function colorDiff(data, pixelIndex, r, g, b) {
    return (
      Math.abs(data[pixelIndex] - r) +
      Math.abs(data[pixelIndex + 1] - g) +
      Math.abs(data[pixelIndex + 2] - b)
    );
  }

  function clearAllMatchingPixels(imageData, targetR, targetG, targetB, tolerance) {
    for (let i = 0; i < imageData.data.length; i += 4) {
      if (colorDiff(imageData.data, i, targetR, targetG, targetB) <= tolerance) {
        imageData.data[i + 3] = 0;
      }
    }
  }

  function clearContiguousPixels(imageData, width, height, startX, startY, targetR, targetG, targetB, tolerance) {
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;
    const startOffset = startY * width + startX;

    queue[tail++] = startOffset;
    visited[startOffset] = 1;

    while (head < tail) {
      const offset = queue[head++];
      const x = offset % width;
      const y = Math.floor(offset / width);
      const pixelIndex = offset * 4;

      if (colorDiff(imageData.data, pixelIndex, targetR, targetG, targetB) > tolerance) {
        continue;
      }

      imageData.data[pixelIndex + 3] = 0;

      if (x > 0) {
        const left = offset - 1;
        if (!visited[left]) {
          visited[left] = 1;
          queue[tail++] = left;
        }
      }
      if (x + 1 < width) {
        const right = offset + 1;
        if (!visited[right]) {
          visited[right] = 1;
          queue[tail++] = right;
        }
      }
      if (y > 0) {
        const up = offset - width;
        if (!visited[up]) {
          visited[up] = 1;
          queue[tail++] = up;
        }
      }
      if (y + 1 < height) {
        const down = offset + width;
        if (!visited[down]) {
          visited[down] = 1;
          queue[tail++] = down;
        }
      }
    }
  }

  function removeByEyedropper(x, y, tolerance, scope) {
    const buffer = window.CanvasView.getBufferCanvas();
    if (!buffer.width || !buffer.height) return false;
    const ctx = window.CanvasView.getBufferContext();
    const imageData = ctx.getImageData(0, 0, buffer.width, buffer.height);
    const px = Math.max(0, Math.min(buffer.width - 1, Math.floor(x)));
    const py = Math.max(0, Math.min(buffer.height - 1, Math.floor(y)));
    const index = (py * buffer.width + px) * 4;
    const targetR = imageData.data[index];
    const targetG = imageData.data[index + 1];
    const targetB = imageData.data[index + 2];

    window.UndoManager.snapshot();

    if (scope === "contiguous") {
      clearContiguousPixels(imageData, buffer.width, buffer.height, px, py, targetR, targetG, targetB, tolerance);
    } else {
      clearAllMatchingPixels(imageData, targetR, targetG, targetB, tolerance);
    }

    ctx.putImageData(imageData, 0, 0);
    window.CanvasView.render();
    return true;
  }

  window.BackgroundRemover = {
    removeByEyedropper
  };
})();
