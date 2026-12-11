"use client";

export function compressImageDataUrl(
  dataUrl: string,
  maxDim = 1024,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !dataUrl.startsWith("data:image/")) {
      resolve(dataUrl);
      return;
    }

    const img = new window.Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPngOrWebp =
          dataUrl.startsWith("data:image/png") || dataUrl.startsWith("data:image/webp");
        const outputMime = isPngOrWebp ? "image/webp" : "image/jpeg";
        const compressed = canvas.toDataURL(outputMime, quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function compressImageFile(
  file: File,
  maxDim = 1024,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      const raw = reader.result as string;
      const compressed = await compressImageDataUrl(raw, maxDim, quality);
      resolve(compressed);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

