import QRCode from 'qrcode';
import { useMemo } from 'react';

/** QR code disegnato in SVG a partire dalla matrice calcolata dalla libreria "qrcode". */
export function QrCode({ value, size = 112 }: { value: string; size?: number }) {
  const path = useMemo(() => {
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
      const n = qr.modules.size;
      let d = '';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (qr.modules.get(x, y)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
        }
      }
      return { d, n: n + 4 };
    } catch {
      return null;
    }
  }, [value]);

  if (!path) return null;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${path.n} ${path.n}`} shapeRendering="crispEdges" role="img" aria-label={`QR code: ${value}`}>
      <rect width={path.n} height={path.n} fill="#fff" />
      <path d={path.d} fill="#000" />
    </svg>
  );
}
