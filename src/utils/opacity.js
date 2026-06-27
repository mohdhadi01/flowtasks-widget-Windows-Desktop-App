/** Maps settings opacity (0.3–1) to glass background alpha. 100% = nearly solid. */
export function opacityToGlassAlpha(opacity) {
  const t = Math.min(1, Math.max(0.3, opacity ?? 1));
  return 0.68 + ((t - 0.3) / 0.7) * (0.97 - 0.68);
}

export function glassShellStyle(opacity) {
  const alpha = opacityToGlassAlpha(opacity);
  return {
    '--glass-alpha': alpha,
    background: `rgba(6, 6, 18, ${alpha})`,
  };
}
