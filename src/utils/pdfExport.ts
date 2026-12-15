/**
 * Client-side A4 Print/PDF and QR code download helpers.
 * Uses native browser print-to-PDF with @media print A4 CSS so Thai glyphs
 * (Noto Sans Thai) render cleanly with zero font-embedding garbling.
 */

export function triggerA4Print(documentTitle: string): void {
  const prevTitle = document.title;
  const safeName = documentTitle
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]+/gu, '')
    .slice(0, 80);

  if (safeName) {
    document.title = safeName;
  }

  const restore = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restore);
  };

  window.addEventListener('afterprint', restore);
  window.print();
  // Fallback title restore in case afterprint doesn't fire in some browsers
  setTimeout(restore, 1500);
}

export function downloadSvgElementAsSvg(svgEl: SVGSVGElement | null, filename: string): boolean {
  if (!svgEl) return false;
  const serializer = new XMLSerializer();
  let source = serializer.serializeToString(svgEl);
  if (!source.includes('xmlns=')) {
    source = source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function downloadSvgElementAsPng(
  svgEl: SVGSVGElement | null,
  filename: string,
  sizePx = 1024
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!svgEl) {
      resolve(false);
      return;
    }

    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);
    if (!source.includes('xmlns=')) {
      source = source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(false);
        return;
      }

      // Solid white background with quiet padding for crisp scanning
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sizePx, sizePx);
      ctx.drawImage(img, 0, 0, sizePx, sizePx);

      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          resolve(false);
          return;
        }
        const pngUrl = URL.createObjectURL(pngBlob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(pngUrl);
        resolve(true);
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };

    img.src = url;
  });
}
