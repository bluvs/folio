const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

export function escapeHtml(str: string): string {
  return String(str).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const ALLOWED_URL_PROTOCOLS = ['https:', 'http:', 'mailto:'];

export function sanitizeUrl(url: string): string {
  const trimmed = String(url).trim();
  if (!trimmed) return '#';

  // Strip ASCII control characters and whitespace tricks before protocol check
  const normalized = trimmed.replace(/[\u0000-\u0020\u007f]+/g, '');
  const lower = normalized.toLowerCase();

  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return '#';
  }

  // Allow relative hash anchors and root-relative paths
  if (trimmed.startsWith('#')) {
    return trimmed;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (ALLOWED_URL_PROTOCOLS.includes(parsed.protocol)) {
      return trimmed;
    }
    return '#';
  } catch {
    return '#';
  }
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR_RE =
  /^rgb\(\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*,\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*,\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*\)$/i;
const RGBA_COLOR_RE =
  /^rgba\(\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*,\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*,\s*(?:25[0-5]|2[0-4]\d|1?\d?\d)\s*,\s*(?:0|1|0?\.\d+)\s*\)$/i;

export function sanitizeColor(color: string, fallback: string): string {
  const trimmed = String(color).trim();
  if (
    HEX_COLOR_RE.test(trimmed) ||
    RGB_COLOR_RE.test(trimmed) ||
    RGBA_COLOR_RE.test(trimmed)
  ) {
    return trimmed;
  }
  return fallback;
}

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(png|x-icon|vnd\.microsoft\.icon|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeFavicon(value: string): string {
  const trimmed = String(value).trim();
  if (!trimmed) return '';

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:image/svg')
  ) {
    return '';
  }

  if (lower.startsWith('data:')) {
    return SAFE_RASTER_DATA_URI_RE.test(trimmed) ? trimmed : '';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

const SAFE_IMAGE_DATA_URI_RE =
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeImageUrl(value: string): string {
  const trimmed = String(value).trim();
  if (!trimmed) return '';

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:image/svg')
  ) {
    return '';
  }

  if (lower.startsWith('data:')) {
    return SAFE_IMAGE_DATA_URI_RE.test(trimmed) ? trimmed : '';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}
