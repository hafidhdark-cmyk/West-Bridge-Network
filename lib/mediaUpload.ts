/**
 * Compresses an image File in-browser via HTML5 Canvas before saving to avoid
 * oversized base64 payloads in Supabase.
 */
export function compressImageFile(file: File, maxWidth = 800, quality = 0.6): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = document.createElement('img');
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Failed to decode image file.'));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function readVideoFileAsDataUrl(
  file: File,
  maxSizeMB = 12
): Promise<{ dataUrl: string; name: string; sizeLabel: string }> {
  const sizeMB = file.size / (1024 * 1024);
  if (sizeMB > maxSizeMB) {
    return Promise.reject(
      new Error(
        `This video file is ${sizeMB.toFixed(1)}MB.\n\nFor instant publishing and fast loading for mobile readers, direct device uploads are capped at ${maxSizeMB}MB.\n\nFor longer videos, please paste a video URL below instead.`
      )
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      resolve({
        dataUrl: event.target?.result as string,
        name: file.name,
        sizeLabel: `${sizeMB.toFixed(1)} MB`,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read video file.'));
    reader.readAsDataURL(file);
  });
}
