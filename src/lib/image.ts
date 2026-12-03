// Phone photos are several MB. Photos are downsized before upload (profile pictures, boat and post photos) so a
// phone's multi-megabyte original isn't sent over a mobile connection from the dock.

export interface DownscaledImage {
  dataUrl: string; // JPEG data URL, for an instant on-screen preview
  blob: Blob;      // the same JPEG, which is what gets uploaded
}

export async function downscaleImage(file: File, maxSize = 640, quality = 0.8): Promise<DownscaledImage> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file (JPG or PNG).');

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That image couldn't be read. Try a JPG or PNG."));
      el.src = url;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Your browser couldn't process that image.");
    ctx.fillStyle = '#ffffff'; // transparent PNGs would otherwise turn black as JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare that image."))), 'image/jpeg', quality)
    );
    return { dataUrl, blob };
  } finally {
    URL.revokeObjectURL(url);
  }
}
