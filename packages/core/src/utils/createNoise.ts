export function createNoiseDataUrl(
  width: number,
  height: number,
  intensity: number = 0.15,
): string {
  const scale = Math.max(
    1.8,
    (typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1) * 0.5,
  );
  const smallW = Math.ceil(width / scale);
  const smallH = Math.ceil(height / scale);

  const canvas = document.createElement('canvas');
  canvas.width = smallW;
  canvas.height = smallH;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  const imageData = ctx.createImageData(smallW, smallH);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const noise = 128 + (Math.random() - 0.5) * 255 * intensity;
    data[i] = noise;
    data[i + 1] = noise;
    data[i + 2] = noise;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);

  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = width;
  noiseCanvas.height = height;
  const noiseCtx = noiseCanvas.getContext('2d');

  if (!noiseCtx) {
    return '';
  }

  const dprLocal =
    typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  noiseCtx.imageSmoothingEnabled = dprLocal >= 2;
  noiseCtx.drawImage(canvas, 0, 0, width, height);

  if (dprLocal >= 2) {
    noiseCtx.filter = 'blur(0.4px)';
    noiseCtx.drawImage(noiseCanvas, 0, 0);
  }

  return noiseCanvas.toDataURL('image/png');
}
