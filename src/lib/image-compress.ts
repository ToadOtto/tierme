/**
 * Compresses and center-crops an uploaded image to a square WebP thumbnail (max 360x360)
 * so uploads are fast on mobile and fit ~25,000+ images in 1 GB Supabase Free Storage.
 */
export async function compressImageFile(
  file: File,
  maxSize = 360,
  quality = 0.82
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file");
  }

  // Keep small GIFs untouched if under 1.5 MB
  if (file.type === "image/gif" && file.size <= 1.5 * 1024 * 1024) {
    return file;
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to read image"));
      el.src = bitmapUrl;
    });

    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    const targetSize = Math.min(maxSize, side);

    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            canvas.toBlob((jpg) => resolve(jpg), "image/jpeg", quality);
          }
        },
        "image/webp",
        quality
      );
    });

    if (!blob) return file;

    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^/.]+$/, "") || "cover";
    return new File([blob], `${baseName}.${ext}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
