/**
 * Reads an image file and downscales it before storing as a data URL.
 * Keeps base64 payloads small (SQLite rows + bridge JSON transfers stay light).
 */
export function downscaleImageFile(
  file: File,
  maxDim = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    const fallback = () => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(fileToDataUrlSync(file));
      reader.readAsDataURL(file);
    };

    // Safety net: never let this promise hang forever (would freeze the form).
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = () => {
      settled = true;
      if (timer) { clearTimeout(timer); timer = null; }
      if (url) { try { URL.revokeObjectURL(url); } catch { /* noop */ } }
    };

    if (!file.type.startsWith('image/')) {
      fallback();
      return;
    }

    let url: string;
    try {
      url = URL.createObjectURL(file);
    } catch {
      fallback();
      return;
    }

    const img = new Image();
    timer = setTimeout(() => {
      if (!settled) { img.onload = null; img.onerror = null; fallback(); }
    }, 6000);

    img.onload = () => {
      if (settled) return;
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { fallback(); return; }
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = file.type === 'image/png';
        settle();
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality));
      } catch {
        fallback();
      }
    };
    img.onerror = () => {
      if (settled) return;
      fallback();
    };
    img.src = url;
  });
}

// Convert to a data URL synchronously where available (fallback if FileReader fails).
function fileToDataUrlSync(file: File): string {
  try {
    if (typeof URL !== 'undefined' && 'createObjectURL' in URL) {
      return URL.createObjectURL(file);
    }
  } catch { /* noop */ }
  return '';
}
