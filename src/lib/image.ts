/**
 * Client-side image downscaling and WebP-to-JPEG conversion for OCR uploads.
 */
export async function downscaleImageIfNeeded(file: File): Promise<File> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return file;
  if (!file.type || !file.type.startsWith('image/')) return file;

  const isWebp =
    file.type === 'image/webp' || file.name.toLowerCase().endsWith('.webp');

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 2048;
      let { width, height } = img;

      if (!isWebp && width <= maxDim && height <= maxDim && file.size <= 2 * 1024 * 1024) {
        resolve(file);
        return;
      }

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      const targetMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const targetName = isWebp
        ? file.name.replace(/\.webp$/i, '.jpg')
        : file.name;

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(
            new File([blob], targetName, {
              type: targetMime,
              lastModified: Date.now(),
            }),
          );
        },
        targetMime,
        0.88,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
  });
}
