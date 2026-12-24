import type { ProductType } from '@/types';

const PRESET_COLORS: Record<string, { bg: string; accent: string; dark: string; label: string }> = {
  mug: { bg: '#fff5f2', accent: '#ee5d3c', dark: '#6e1b33', label: 'Ceramic Mug' },
  acrylic: { bg: '#fdf2f4', accent: '#d94c6c', dark: '#541729', label: 'Acrylic Frame' },
  wood: { bg: '#fbf6ee', accent: '#b98b5b', dark: '#664a34', label: 'Wooden Plaque' },
  hamper: { bg: '#ffe8e0', accent: '#8e1f3d', dark: '#541729', label: 'Gift Hamper' },
  pen: { bg: '#f5ebdc', accent: '#6e1b33', dark: '#310a16', label: 'Engraved Pen' },
  tote: { bg: '#fefcf9', accent: '#d84222', dark: '#7d593d', label: 'Canvas Tote' },
  lamp: { bg: '#fce7eb', accent: '#f98463', dark: '#541729', label: 'Photo Lamp' },
  desk: { bg: '#fbf6ee', accent: '#8e1f3d', dark: '#310a16', label: 'Desk Organizer' },
};

export function getPresetKeyFromProductType(type: ProductType): string {
  switch (type) {
    case 'Mug':
      return 'mug';
    case 'Acrylic Frame':
      return 'acrylic';
    case 'Wooden Plaque':
      return 'wood';
    case 'Gift Hamper':
      return 'hamper';
    case 'Engraved Pen':
      return 'pen';
    case 'Tote Bag':
      return 'tote';
    case 'Photo Lamp':
      return 'lamp';
    case 'Desk Organizer':
      return 'desk';
  }
}

export function generateGiftPreviewDataUrl(
  presetKey: string,
  titleText: string,
  subtitle?: string,
  badge?: string
): string {
  if (presetKey.startsWith('data:image/')) {
    return presetKey;
  }
  const c = PRESET_COLORS[presetKey] ?? PRESET_COLORS.mug;
  const safeTitle = escapeXml((titleText || c.label).slice(0, 28));
  const safeSub = escapeXml((subtitle || 'Personalised Studio Edition').slice(0, 36));
  const safeBadge = escapeXml((badge || 'LEO GIFTSTUDIO').slice(0, 20));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c.bg}" />
        <stop offset="100%" stop-color="#f5ebdc" />
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="14" fill="url(#g)" />
    <circle cx="320" cy="34" r="56" fill="${c.accent}" opacity="0.12" />
    <circle cx="38" cy="196" r="46" fill="${c.dark}" opacity="0.08" />
    <rect x="20" y="20" width="320" height="180" rx="10" fill="none" stroke="${c.accent}" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.55" />
    <rect x="34" y="34" width="128" height="22" rx="11" fill="${c.dark}" opacity="0.92" />
    <text x="98" y="49" text-anchor="middle" fill="#fbf6ee" font-family="Arial, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1">${safeBadge}</text>
    <rect x="64" y="76" width="232" height="82" rx="10" fill="#ffffff" opacity="0.88" stroke="${c.dark}" stroke-width="1" stroke-opacity="0.15" />
    <text x="180" y="114" text-anchor="middle" fill="${c.dark}" font-family="Georgia, serif" font-size="18" font-weight="700">${safeTitle}</text>
    <text x="180" y="138" text-anchor="middle" fill="${c.accent}" font-family="Arial, sans-serif" font-size="11.5" font-weight="600">${safeSub}</text>
    <text x="180" y="182" text-anchor="middle" fill="${c.dark}" opacity="0.55" font-family="Arial, sans-serif" font-size="9.5">PRINT PROOF PREVIEW · LOCAL STUDIO RENDER</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
