// Kichik chiziqli grafik (kunlar bo'yicha qiymatlar)
export function Sparkline({ vals, color = '#10b981' }: { vals: number[]; color?: string }) {
  if (!vals.length) vals = [0, 0];
  const mx = Math.max(1, ...vals), w = 100, h = 30;
  const pts = vals.map((v, i) => `${(i / Math.max(1, vals.length - 1)) * w},${h - 2 - (v / mx) * (h - 6)}`).join(' ');
  return (
    <svg className="mt-1.5 h-spark w-full" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="1.6" points={pts} />
    </svg>
  );
}
