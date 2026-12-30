import { normalizeHexColor } from './storeHelpers';

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHexColor(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function mixWithWhite(rgb: [number, number, number], amount: number): string {
  return rgbToHex(
    rgb[0] + (255 - rgb[0]) * amount,
    rgb[1] + (255 - rgb[1]) * amount,
    rgb[2] + (255 - rgb[2]) * amount
  );
}

function mixWithBlack(rgb: [number, number, number], amount: number): string {
  return rgbToHex(rgb[0] * (1 - amount), rgb[1] * (1 - amount), rgb[2] * (1 - amount));
}

export function getAccessibleContrastText(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const lum = relativeLuminance(r, g, b);
  return lum > 0.42 ? '#0f172a' : '#ffffff';
}

export function applyThemeColor(themeColor: string): void {
  const primary = normalizeHexColor(themeColor);
  const rgb = hexToRgb(primary);
  const lum = relativeLuminance(rgb[0], rgb[1], rgb[2]);

  const hover = lum > 0.15 ? mixWithBlack(rgb, 0.18) : mixWithWhite(rgb, 0.14);
  const soft = mixWithWhite(rgb, 0.92);
  const border = mixWithWhite(rgb, 0.65);
  // Darken text color slightly if user picks a bright theme so text on white stays readable
  const text = lum > 0.3 ? mixWithBlack(rgb, 0.38) : primary;
  const contrast = getAccessibleContrastText(primary);

  const root = document.documentElement;
  root.style.setProperty('--color-primary', primary);
  root.style.setProperty('--color-primary-hover', hover);
  root.style.setProperty('--color-primary-soft', soft);
  root.style.setProperty('--color-primary-border', border);
  root.style.setProperty('--color-primary-text', text);
  root.style.setProperty('--color-primary-contrast', contrast);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', primary);
  }
}
