(function () {
  function supportsFile(file) {
    if (!file) return false;
    const name = String(file.name || "").toLowerCase();
    return /(\.jpg|\.jpeg|\.png)$/.test(name) || ["image/jpeg", "image/png"].includes(file.type);
  }

  function loadFile(file) {
    return new Promise((resolve, reject) => {
      if (!supportsFile(file)) {
        reject(new Error("UNSUPPORTED_FILE"));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("FILE_READ_FAILED"));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("IMAGE_DECODE_FAILED"));
        image.onload = () => {
          window.AppStateModule.resetForImage(image.width, image.height);
          window.CanvasView.loadImageToCanvas(image);
          resolve({
            width: image.width,
            height: image.height,
            name: file.name
          });
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function loadFromInput(files) {
    const file = Array.from(files || []).find(supportsFile);
    if (!file) {
      throw new Error("NO_FILE");
    }
    return loadFile(file);
  }

  window.ImageLoader = {
    loadFile,
    loadFromInput,
    supportsFile
  };
})();
