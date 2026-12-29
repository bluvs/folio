import type {
  AnimationType,
  BentoGridSectionData,
  CtaSectionData,
  FooterSectionData,
  HeroSectionData,
  MarqueeSectionData,
  NavbarSectionData,
  PricingSectionData,
  SectionData,
  SiteProject,
  StickyShowcaseSectionData,
} from '../types/builder';
import {
  escapeHtml,
  sanitizeColor,
  sanitizeFavicon,
  sanitizeImageUrl,
  sanitizeUrl,
} from '../utils/sanitize';

export interface CompileSiteOptions {
  editorMode?: boolean;
  selectedSectionId?: string | null;
}

const SAFE_ANIMATIONS: ReadonlySet<AnimationType> = new Set([
  'none',
  'fade-up',
  'blur-in',
  'text-reveal',
  'scale-in',
  'slide-left',
  'slide-right',
]);

const SAFE_EASINGS: ReadonlySet<string> = new Set([
  'ease-out',
  'cubic-bezier(0.16, 1, 0.3, 1)',
  'cubic-bezier(0.22, 1, 0.36, 1)',
]);

const MARQUEE_DURATION: Record<MarqueeSectionData['content']['speed'], string> = {
  slow: '38s',
  normal: '24s',
  fast: '14s',
};

function sanitizeFontStack(font: string, fallback: string): string {
  const cleaned = String(font)
    .replace(/[^a-zA-Z0-9\s,'"-]/g, '')
    .trim();
  return cleaned || fallback;
}

function isDarkColor(color: string): boolean {
  const c = color.trim();
  const hex6 = c.match(/^#([0-9a-fA-F]{6})$/);
  if (hex6 && hex6[1]) {
    const r = parseInt(hex6[1].slice(0, 2), 16);
    const g = parseInt(hex6[1].slice(2, 4), 16);
    const b = parseInt(hex6[1].slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  }
  const hex3 = c.match(/^#([0-9a-fA-F]{3})$/);
  if (hex3 && hex3[1]) {
    const r = parseInt(hex3[1][0]! + hex3[1][0]!, 16);
    const g = parseInt(hex3[1][1]! + hex3[1][1]!, 16);
    const b = parseInt(hex3[1][2]! + hex3[1][2]!, 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  }
  const rgb = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb && rgb[1] && rgb[2] && rgb[3]) {
    const r = Number(rgb[1]);
    const g = Number(rgb[2]);
    const b = Number(rgb[3]);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  }
  return false;
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function buildSectionAttrs(
  section: SectionData,
  editorMode: boolean,
  isSelected: boolean,
): string {
  const animType = SAFE_ANIMATIONS.has(section.animation.type)
    ? section.animation.type
    : 'none';
  const duration = clampNumber(section.animation.durationMs, 0, 3000, 650);
  const delay = clampNumber(section.animation.delayMs, 0, 2000, 0);
  const easing = SAFE_EASINGS.has(section.animation.easing)
    ? section.animation.easing
    : 'ease-out';
  const once = section.animation.triggerOnce ? 'true' : 'false';

  const pad = section.style?.padding ?? 'normal';
  const align = section.style?.align ?? 'center';
  const surface = section.style?.surface ?? 'default';

  const idAttr = `data-section-id="${escapeHtml(section.id)}"`;
  const classes = [
    'folio-section',
    `pad-${pad}`,
    `align-${align}`,
    `surface-${surface}`,
  ];
  if (editorMode && isSelected) {
    classes.push('folio-selected');
  }

  const animAttrs =
    animType === 'none'
      ? ''
      : ` data-animate="${animType}" data-once="${once}"`;
  const styleAttr = `style="--anim-dur:${duration}ms;--anim-delay:${delay}ms;--anim-ease:${easing};"`;

  return `${idAttr} class="${classes.join(' ')}"${animAttrs} ${styleAttr}`;
}

interface ImageAssetCollector {
  files: { filename: string; base64: string }[];
  map: Map<string, string>;
}

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
};

function resolveImageSrc(
  rawUrl: string | undefined,
  collector?: ImageAssetCollector,
): string {
  if (!rawUrl) return '';
  const safe = sanitizeImageUrl(rawUrl);
  if (!safe) return '';
  if (!collector || !safe.startsWith('data:image/')) {
    return safe;
  }
  const existing = collector.map.get(safe);
  if (existing) return existing;

  const match = safe.match(
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/,
  );
  if (!match) return safe;
  const subtype = match[1];
  const base64 = match[2];
  if (!subtype || !base64) return safe;

  const ext = IMAGE_MIME_TO_EXT[subtype] ?? 'webp';
  const index = collector.files.length + 1;
  const filename = `assets/img-${index}.${ext}`;
  collector.files.push({ filename, base64 });
  const relPath = `./${filename}`;
  collector.map.set(safe, relPath);
  return relPath;
}

function escapeMultiline(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '<br />');
}

function renderNavbar(
  section: NavbarSectionData,
  editorMode: boolean,
  isSelected: boolean,
  collector?: ImageAssetCollector,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);
  const linksHtml = content.links
    .map(
      (link) =>
        `<a class="nav-link" href="${escapeHtml(sanitizeUrl(link.href))}">${escapeHtml(link.label)}</a>`,
    )
    .join('\n        ');
  const logoSrc = resolveImageSrc(content.logoUrl, collector);
  const logoHtml = logoSrc
    ? `<img class="nav-logo" src="${escapeHtml(logoSrc)}" alt="" />`
    : '';
  const ctaClass =
    content.ctaVariant === 'outline'
      ? 'btn btn-secondary btn-sm'
      : 'btn btn-primary btn-sm';
  const ctaHtml = content.ctaLabel.trim()
    ? `<a class="${ctaClass}" href="${escapeHtml(sanitizeUrl(content.ctaUrl))}">${escapeHtml(content.ctaLabel)}</a>`
    : '';

  return `<header ${attrs}>
  <div class="container nav-inner">
    <a class="nav-brand" href="#">${logoHtml}<span>${escapeHtml(content.brand)}</span></a>
    <nav class="nav-links" aria-label="Primary">
      ${linksHtml}
    </nav>
    ${ctaHtml}
  </div>
</header>`;
}

function renderHero(
  section: HeroSectionData,
  editorMode: boolean,
  isSelected: boolean,
  collector?: ImageAssetCollector,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);
  const isSplit = content.layout === 'split';

  const hasTag = Boolean(content.badgeTag && content.badgeTag.trim());
  const hasEyebrow = Boolean(content.eyebrow.trim());
  const eyebrowHtml = hasTag
    ? `<div class="eyebrow eyebrow-pill"><span class="eyebrow-tag">${escapeHtml(content.badgeTag!.trim())}</span>${hasEyebrow ? `<span class="eyebrow-text">${escapeHtml(content.eyebrow)}</span>` : ''}</div>`
    : hasEyebrow
      ? `<div class="eyebrow">${escapeHtml(content.eyebrow)}</div>`
      : '';

  const primaryBtn = content.primaryCtaLabel.trim()
    ? `<a class="btn btn-primary" href="${escapeHtml(sanitizeUrl(content.primaryCtaUrl))}">${escapeHtml(content.primaryCtaLabel)}</a>`
    : '';
  const secondaryBtn = content.secondaryCtaLabel.trim()
    ? `<a class="btn btn-secondary" href="${escapeHtml(sanitizeUrl(content.secondaryCtaUrl))}">${escapeHtml(content.secondaryCtaLabel)}</a>`
    : '';
  const actionsHtml =
    primaryBtn || secondaryBtn
      ? `<div class="hero-actions">${primaryBtn}${secondaryBtn}</div>`
      : '';

  const heroImgSrc = resolveImageSrc(content.imageUrl, collector);
  const heroAlt = escapeHtml(content.imageAlt?.trim() || content.headline.replace(/\n/g, ' '));
  const heroMediaHtml = heroImgSrc
    ? `<div class="hero-media"><img src="${escapeHtml(heroImgSrc)}" alt="${heroAlt}" /></div>`
    : '';

  if (isSplit) {
    const visualBlock = heroImgSrc
      ? `<div class="hero-split-visual"><div class="hero-media"><img src="${escapeHtml(heroImgSrc)}" alt="${heroAlt}" /></div></div>`
      : `<div class="hero-split-visual" aria-hidden="true">
      <div class="visual-card">
        <div class="visual-bar"></div>
        <div class="visual-grid">
          <div class="visual-tile visual-tile-accent"></div>
          <div class="visual-tile"></div>
          <div class="visual-tile visual-tile-wide"></div>
        </div>
      </div>
    </div>`;

    return `<section ${attrs}>
  <div class="container hero hero-split">
    <div class="hero-split-copy">
      ${eyebrowHtml}
      <h1 class="hero-title">${escapeMultiline(content.headline)}</h1>
      <p class="hero-sub">${escapeHtml(content.subheadline)}</p>
      ${actionsHtml}
    </div>
    ${visualBlock}
  </div>
</section>`;
  }

  return `<section ${attrs}>
  <div class="container hero">
    ${eyebrowHtml}
    <h1 class="hero-title">${escapeMultiline(content.headline)}</h1>
    <p class="hero-sub">${escapeHtml(content.subheadline)}</p>
    ${actionsHtml}
    ${heroMediaHtml}
  </div>
</section>`;
}

function renderMarquee(
  section: MarqueeSectionData,
  editorMode: boolean,
  isSelected: boolean,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);
  const duration = MARQUEE_DURATION[content.speed] ?? MARQUEE_DURATION.normal;
  const items = content.items.filter((i) => i.trim().length > 0);
  const labelHtml = content.label.trim()
    ? `<p class="marquee-label">${escapeHtml(content.label)}</p>`
    : '';

  const chipRow = items
    .map((item) => `<span class="marquee-item">${escapeHtml(item)}</span>`)
    .join('\n        ');

  return `<section ${attrs}>
  <div class="container marquee-wrap">
    ${labelHtml}
    <div class="marquee-viewport" style="--marquee-dur:${duration};">
      <div class="marquee-track">
        ${chipRow}
        ${chipRow}
      </div>
    </div>
  </div>
</section>`;
}

function renderBentoGrid(
  section: BentoGridSectionData,
  editorMode: boolean,
  isSelected: boolean,
  collector?: ImageAssetCollector,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);

  const eyebrowHtml = content.eyebrow.trim()
    ? `<div class="eyebrow">${escapeHtml(content.eyebrow)}</div>`
    : '';

  const cardsHtml = content.items
    .map((item) => {
      const spanClass = item.span === 2 ? 'card bento-span-2' : 'card';
      const badgeHtml =
        item.badge && item.badge.trim()
          ? `<span class="card-badge">${escapeHtml(item.badge)}</span>`
          : '';
      const imgSrc = resolveImageSrc(item.imageUrl, collector);
      const imgHtml = imgSrc
        ? `<img class="bento-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
        : '';
      return `<article class="${spanClass}">
      ${imgHtml}
      ${badgeHtml}
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      <p class="card-desc">${escapeHtml(item.description)}</p>
    </article>`;
    })
    .join('\n    ');

  return `<section ${attrs}>
  <div class="container">
    <div class="section-header">
      ${eyebrowHtml}
      <h2 class="section-title">${escapeHtml(content.heading)}</h2>
      <p class="section-sub">${escapeHtml(content.subheading)}</p>
    </div>
    <div class="bento-grid">
      ${cardsHtml}
    </div>
  </div>
</section>`;
}

function renderStickyShowcase(
  section: StickyShowcaseSectionData,
  editorMode: boolean,
  isSelected: boolean,
  collector?: ImageAssetCollector,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);

  const imgSrc = resolveImageSrc(content.imageUrl, collector);
  const imgHtml = imgSrc
    ? `<div class="showcase-media"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(content.heading)}" loading="lazy" /></div>`
    : '';

  const stepsHtml = content.steps
    .map(
      (step) => `<article class="card showcase-step">
      <span class="step-number">${escapeHtml(step.number)}</span>
      <div>
        <h3 class="card-title">${escapeHtml(step.title)}</h3>
        <p class="card-desc">${escapeHtml(step.description)}</p>
      </div>
    </article>`,
    )
    .join('\n      ');

  return `<section ${attrs}>
  <div class="container showcase-grid">
    <div class="showcase-sticky">
      <h2 class="section-title">${escapeHtml(content.heading)}</h2>
      <p class="section-sub">${escapeHtml(content.subheading)}</p>
      ${imgHtml}
    </div>
    <div class="showcase-steps">
      ${stepsHtml}
    </div>
  </div>
</section>`;
}

function renderPricing(
  section: PricingSectionData,
  editorMode: boolean,
  isSelected: boolean,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);

  const tiersHtml = content.tiers
    .map((tier) => {
      const cls = tier.highlighted ? 'card pricing-card pricing-highlighted' : 'card pricing-card';
      const featuresHtml = tier.features
        .filter((f) => f.trim().length > 0)
        .map((f) => `<li>${escapeHtml(f)}</li>`)
        .join('\n          ');
      const btnCls = tier.highlighted ? 'btn btn-primary btn-block' : 'btn btn-secondary btn-block';
      const href = sanitizeUrl(tier.ctaUrl ?? '#');

      return `<article class="${cls}">
      <div class="pricing-top">
        <h3 class="card-title">${escapeHtml(tier.name)}</h3>
        <div class="pricing-price">
          <span class="price-value">${escapeHtml(tier.price)}</span>
          <span class="price-period">${escapeHtml(tier.period)}</span>
        </div>
        <p class="card-desc">${escapeHtml(tier.description)}</p>
      </div>
      <ul class="pricing-features">
        ${featuresHtml}
      </ul>
      <a class="${btnCls}" href="${escapeHtml(href)}">${escapeHtml(tier.ctaLabel)}</a>
    </article>`;
    })
    .join('\n    ');

  return `<section ${attrs}>
  <div class="container">
    <div class="section-header">
      <h2 class="section-title">${escapeHtml(content.heading)}</h2>
      <p class="section-sub">${escapeHtml(content.subheading)}</p>
    </div>
    <div class="pricing-grid">
      ${tiersHtml}
    </div>
  </div>
</section>`;
}

function renderCta(
  section: CtaSectionData,
  editorMode: boolean,
  isSelected: boolean,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);

  const noteHtml =
    content.secondaryNote && content.secondaryNote.trim()
      ? `<p class="cta-note">${escapeHtml(content.secondaryNote)}</p>`
      : '';

  const buttonHtml = content.buttonLabel.trim()
    ? `<a class="btn btn-primary" href="${escapeHtml(sanitizeUrl(content.buttonUrl))}">${escapeHtml(content.buttonLabel)}</a>`
    : '';

  return `<section ${attrs}>
  <div class="container">
    <div class="card cta-card">
      <h2 class="cta-title">${escapeHtml(content.heading)}</h2>
      <p class="cta-sub">${escapeHtml(content.subheading)}</p>
      <div class="cta-actions">
        ${buttonHtml}
      </div>
      ${noteHtml}
    </div>
  </div>
</section>`;
}

function renderFooter(
  section: FooterSectionData,
  editorMode: boolean,
  isSelected: boolean,
): string {
  const { content } = section;
  const attrs = buildSectionAttrs(section, editorMode, isSelected);
  const linksHtml = content.links
    .map(
      (link) =>
        `<a class="footer-link" href="${escapeHtml(sanitizeUrl(link.href))}">${escapeHtml(link.label)}</a>`,
    )
    .join('\n        ');

  return `<footer ${attrs}>
  <div class="container footer-inner">
    <div class="footer-brand-col">
      <div class="nav-brand">${escapeHtml(content.brand)}</div>
      <p class="footer-tagline">${escapeHtml(content.tagline)}</p>
    </div>
    <div class="footer-right">
      <nav class="footer-links" aria-label="Footer">
        ${linksHtml}
      </nav>
      <p class="footer-copy">${escapeHtml(content.copyright)}</p>
    </div>
  </div>
</footer>`;
}

function renderSection(
  section: SectionData,
  editorMode: boolean,
  selectedSectionId: string | null,
  collector?: ImageAssetCollector,
): string {
  const isSelected = editorMode && selectedSectionId === section.id;
  switch (section.type) {
    case 'navbar':
      return renderNavbar(section, editorMode, isSelected, collector);
    case 'hero':
      return renderHero(section, editorMode, isSelected, collector);
    case 'marquee':
      return renderMarquee(section, editorMode, isSelected);
    case 'bento-grid':
      return renderBentoGrid(section, editorMode, isSelected, collector);
    case 'sticky-showcase':
      return renderStickyShowcase(section, editorMode, isSelected, collector);
    case 'pricing':
      return renderPricing(section, editorMode, isSelected);
    case 'cta':
      return renderCta(section, editorMode, isSelected);
    case 'footer':
      return renderFooter(section, editorMode, isSelected);
    default: {
      const exhaustive: never = section;
      void exhaustive;
      return '';
    }
  }
}

export interface CompiledSiteAssets {
  html: string;
  css: string;
  js: string;
  faviconFile?: { filename: string; base64: string };
  assetFiles: { filename: string; base64: string }[];
}

const MIME_TO_EXT: Record<string, string> = {
  png: 'png',
  'x-icon': 'ico',
  'vnd.microsoft.icon': 'ico',
  webp: 'webp',
  jpeg: 'jpg',
};

function extractFaviconFile(
  rawFavicon: string,
): { filename: string; base64: string } | undefined {
  const safe = sanitizeFavicon(rawFavicon);
  if (!safe.startsWith('data:image/')) return undefined;
  const match = safe.match(
    /^data:image\/(png|x-icon|vnd\.microsoft\.icon|webp|jpeg);base64,([A-Za-z0-9+/=]+)$/,
  );
  if (!match) return undefined;
  const subtype = match[1];
  const base64 = match[2];
  if (!subtype || !base64) return undefined;
  const ext = MIME_TO_EXT[subtype] ?? 'png';
  return { filename: `favicon.${ext}`, base64 };
}

function buildCompiledParts(
  project: SiteProject,
  options: CompileSiteOptions = {},
  faviconHrefOverride?: string,
  collector?: ImageAssetCollector,
) {
  const editorMode = Boolean(options.editorMode);
  const selectedSectionId = options.selectedSectionId ?? null;

  const bg = sanitizeColor(project.tokens.bgColor, '#ffffff');
  const surface = sanitizeColor(project.tokens.surfaceColor, '#f8f9fa');
  const text = sanitizeColor(project.tokens.textColor, '#1f1f1f');
  const muted = sanitizeColor(project.tokens.mutedColor, '#444746');
  const accent = sanitizeColor(project.tokens.accentColor, '#0b57d0');
  const radius = clampNumber(project.tokens.borderRadius, 0, 48, 24);
  const fontHeading = sanitizeFontStack(
    project.tokens.fontHeading,
    'Inter, system-ui, -apple-system, sans-serif',
  );
  const fontBody = sanitizeFontStack(
    project.tokens.fontBody,
    'Inter, system-ui, -apple-system, sans-serif',
  );

  const surfaceStyle = project.tokens.surfaceStyle ?? 'solid';
  const isLightGlass = surfaceStyle === 'liquid-glass';
  const isDarkGlass = surfaceStyle === 'smoked-glass';
  const isAnyGlass = isLightGlass || isDarkGlass;
  const pattern = project.tokens.bgPattern ?? 'none';

  const visibleSections = project.sections.filter((s) => s.visible);
  const bodyHtml =
    visibleSections.length > 0
      ? visibleSections
          .map((section) =>
            renderSection(section, editorMode, selectedSectionId, collector),
          )
          .join('\n')
      : `<div class="empty-state"><h2>No visible sections</h2><p>Toggle section visibility or add a new section in the sidebar.</p></div>`;

  const bgLayerHtml =
    pattern === 'fluted-beams'
      ? `<div class="folio-bg-layer folio-fluted-beams" aria-hidden="true"><div class="beam-orb beam-orb-1"></div><div class="beam-orb beam-orb-2"></div><div class="beam-orb beam-orb-3"></div><div class="fluted-overlay"></div></div>`
      : pattern === 'aurora-motion'
        ? `<div class="folio-bg-layer folio-aurora-motion" aria-hidden="true"><div class="aurora-orb aurora-orb-1"></div><div class="aurora-orb aurora-orb-2"></div><div class="aurora-orb aurora-orb-3"></div></div>`
        : '';

  const editorStyles = editorMode
    ? `
    .folio-section {
      position: relative;
      cursor: pointer;
      transition: box-shadow 180ms ease;
    }
    .folio-section:hover:not(.folio-selected) {
      box-shadow: inset 0 0 0 2px rgba(11, 87, 208, 0.28);
    }
    .folio-section.folio-selected {
      box-shadow: inset 0 0 0 2px #0b57d0;
    }
    `
    : '';

  const editorScript = editorMode
    ? `
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (target && target.closest('a')) {
        e.preventDefault();
      }
      var section = target && target.closest('[data-section-id]');
      if (!section) return;
      var id = section.getAttribute('data-section-id');
      if (id && window.parent) {
        window.parent.postMessage({ type: 'FOLIO_SELECT_SECTION', id: id }, '*');
      }
    });
    var scrollRaf = null;
    window.addEventListener('scroll', function () {
      if (scrollRaf !== null) return;
      scrollRaf = window.requestAnimationFrame(function () {
        scrollRaf = null;
        if (window.parent) {
          window.parent.postMessage({ type: 'FOLIO_SCROLL_SYNC', y: window.scrollY || 0 }, '*');
        }
      });
    }, { passive: true });
    window.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'FOLIO_RESTORE_SCROLL' && typeof data.y === 'number' && isFinite(data.y)) {
        window.scrollTo(0, data.y);
      }
      if (data.type === 'FOLIO_SET_SELECTED') {
        var all = document.querySelectorAll('[data-section-id]');
        all.forEach(function (el) {
          el.classList.toggle('folio-selected', el.getAttribute('data-section-id') === data.id);
        });
      }
      if (data.type === 'FOLIO_REPLAY_ANIMATION') {
        var selector = data.id
          ? '[data-section-id="' + String(data.id).replace(/"/g, '') + '"][data-animate]'
          : '[data-animate]';
        var targets = document.querySelectorAll(selector);
        targets.forEach(function (el) {
          el.classList.remove('is-visible');
          void el.offsetWidth;
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              el.classList.add('is-visible');
            });
          });
        });
      }
    });`
    : '';

  const glassStyles = isAnyGlass
    ? `
    .surface-default,
    .surface-surface,
    .surface-accent {
      background: transparent;
    }
    .card,
    .visual-card,
    .nav-inner,
    .marquee-item,
    .btn,
    .eyebrow,
    .card-badge {
      position: relative;
      background: ${
        isLightGlass
          ? 'radial-gradient(ellipse 130% 90% at 50% 0%, rgba(255, 255, 255, 0.180) 0%, rgba(255, 255, 255, 0.100) 45%, rgba(255, 255, 255, 0.050) 100%)'
          : 'radial-gradient(ellipse 130% 90% at 50% 0%, rgba(15, 23, 42, 0.560) 0%, rgba(15, 23, 42, 0.420) 48%, rgba(15, 23, 42, 0.320) 100%)'
      };
      backdrop-filter: blur(14px) saturate(180%);
      -webkit-backdrop-filter: blur(14px) saturate(180%);
      box-shadow: ${
        isLightGlass
          ? '0 15px 45px -11px rgba(0, 0, 0, 0.18), 0 1px 2px rgba(0, 0, 0, 0.09), inset 0 0 8px rgba(255, 255, 255, 0.12), inset 0 4px 8px -4px rgba(0, 0, 0, 0.05), inset 0 -1px 1px rgba(255, 255, 255, 0.16), inset 0 1px 1px rgba(255, 255, 255, 0.70), inset 0 0 0 1px color-mix(in srgb, var(--text) 16%, rgba(255, 255, 255, 0.38))'
          : '0 18px 48px -12px rgba(0, 0, 0, 0.45), 0 1px 2px rgba(0, 0, 0, 0.28), inset 0 0 10px rgba(255, 255, 255, 0.05), inset 0 4px 10px -4px rgba(0, 0, 0, 0.32), inset 0 -1px 1px rgba(255, 255, 255, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.32), inset 0 0 0 1px rgba(255, 255, 255, 0.18)'
      };
      color: var(--text);
      border-color: transparent;
      overflow: hidden;
      isolation: isolate;
    }
    .card,
    .visual-card {
      border-radius: var(--radius, 24px);
    }
    .nav-inner,
    .marquee-item,
    .btn,
    .eyebrow,
    .card-badge {
      border-radius: 9999px;
    }
    .card::before,
    .visual-card::before,
    .nav-inner::before,
    .marquee-item::before,
    .btn::before,
    .eyebrow::before,
    .card-badge::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${
        isLightGlass
          ? 'radial-gradient(ellipse 110% 65% at 50% -15%, rgba(255, 255, 255, 0.550) 0%, rgba(255, 255, 255, 0) 70%)'
          : 'radial-gradient(ellipse 110% 65% at 50% -15%, rgba(255, 255, 255, 0.240) 0%, rgba(255, 255, 255, 0) 70%)'
      };
      opacity: 1.00;
      mix-blend-mode: screen;
      pointer-events: none;
      z-index: 1;
    }
    .card::after,
    .visual-card::after,
    .nav-inner::after,
    .marquee-item::after,
    .btn::after,
    .eyebrow::after,
    .card-badge::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      box-shadow: ${
        isLightGlass
          ? 'inset 0 0 0 0.5px color-mix(in srgb, var(--text) 14%, rgba(255, 255, 255, 0.53)), inset 0 1px 0 rgba(255, 255, 255, 0.800), inset 0 -1px 0 rgba(255, 255, 255, 0.175)'
          : 'inset 0 0 0 0.5px rgba(255, 255, 255, 0.220), inset 0 1px 0 rgba(255, 255, 255, 0.420), inset 0 -1px 0 rgba(255, 255, 255, 0.080)'
      };
      pointer-events: none;
      z-index: 1;
    }
    .card > *,
    .visual-card > *,
    .nav-inner > *,
    .marquee-item > *,
    .btn > *,
    .eyebrow > *,
    .card-badge > * {
      position: relative;
      z-index: 2;
    }
    .btn-primary {
      background: color-mix(in srgb, var(--accent) 82%, transparent);
      color: #ffffff;
    }
    .pricing-highlighted {
      box-shadow: 0 18px 50px -12px rgba(0, 0, 0, 0.28), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 80%, transparent), inset 0 1px 2px rgba(255, 255, 255, 0.55);
    }
    .nav-link,
    .footer-link,
    .footer-tagline,
    .footer-copy,
    .hero-sub,
    .section-sub,
    .card-desc,
    .cta-sub,
    .cta-note,
    .marquee-label,
    .price-period,
    .pricing-features {
      color: var(--muted);
    }
    .nav-link:hover,
    .footer-link:hover {
      color: var(--text);
    }
    @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .card,
      .visual-card,
      .nav-inner,
      .marquee-item,
      .btn,
      .eyebrow,
      .card-badge {
        background: ${
          isLightGlass
            ? 'color-mix(in srgb, var(--surface) 80%, transparent)'
            : 'rgba(15, 23, 42, 0.820)'
        };
      }
    }
    `
    : '';

  const bgIsDark = isDarkColor(bg);
  const beamOpacity = bgIsDark ? '0.45' : '0.28';
  const fluteRibDark = bgIsDark ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.04)';
  const fluteRibLight = bgIsDark
    ? 'rgba(255, 255, 255, 0.04)'
    : 'rgba(255, 255, 255, 0.22)';

  const patternStyles: Record<SiteProject['tokens']['bgPattern'], string> = {
    none: '',
    dots: `
    body {
      background-image: radial-gradient(color-mix(in srgb, var(--text) 12%, transparent) 1px, transparent 1px);
      background-size: 22px 22px;
    }`,
    grid: `
    body {
      background-image:
        linear-gradient(to right, color-mix(in srgb, var(--text) 6%, transparent) 1px, transparent 1px),
        linear-gradient(to bottom, color-mix(in srgb, var(--text) 6%, transparent) 1px, transparent 1px);
      background-size: 36px 36px;
    }`,
    'ambient-glow': `
    body {
      background-image:
        radial-gradient(640px circle at 15% 10%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 60%),
        radial-gradient(560px circle at 85% 22%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 55%);
      background-attachment: fixed;
    }`,
    'fluted-beams': `
    .folio-bg-layer {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }
    main { position: relative; z-index: 1; }
    .beam-orb {
      position: absolute;
      width: 55vw;
      height: 55vh;
      border-radius: 9999px;
      filter: blur(90px);
      opacity: ${beamOpacity};
      will-change: transform;
      bottom: -15%;
    }
    .beam-orb-1 {
      left: 8%;
      background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
      animation: folio-beam-drift-1 16s ease-in-out infinite alternate;
    }
    .beam-orb-2 {
      right: 6%;
      background: radial-gradient(circle, color-mix(in srgb, var(--accent) 72%, #ffffff) 0%, transparent 70%);
      animation: folio-beam-drift-2 20s ease-in-out infinite alternate;
    }
    .beam-orb-3 {
      left: 24%;
      bottom: -22%;
      background: radial-gradient(circle, var(--accent) 0%, transparent 72%);
      animation: folio-beam-drift-3 14s ease-in-out infinite alternate;
    }
    .fluted-overlay {
      position: absolute;
      inset: 0;
      background-image: repeating-linear-gradient(
        90deg,
        ${fluteRibDark} 0px,
        ${fluteRibDark} 2px,
        ${fluteRibLight} 2px,
        ${fluteRibLight} 9px
      );
      mask-image: radial-gradient(ellipse 85% 65% at 50% 85%, #000 0%, rgba(0, 0, 0, 0.5) 45%, transparent 80%);
      -webkit-mask-image: radial-gradient(ellipse 85% 65% at 50% 85%, #000 0%, rgba(0, 0, 0, 0.5) 45%, transparent 80%);
    }
    @keyframes folio-beam-drift-1 {
      from { transform: translate3d(-4%, 2%, 0) scale(1); }
      to { transform: translate3d(8%, -6%, 0) scale(1.12); }
    }
    @keyframes folio-beam-drift-2 {
      from { transform: translate3d(5%, 0%, 0) scale(1.06); }
      to { transform: translate3d(-9%, -5%, 0) scale(0.94); }
    }
    @keyframes folio-beam-drift-3 {
      from { transform: translate3d(-6%, 4%, 0) scale(0.96); }
      to { transform: translate3d(7%, -8%, 0) scale(1.1); }
    }
    @media (prefers-reduced-motion: reduce) {
      .beam-orb { animation: none !important; will-change: auto; }
    }`,
    'aurora-motion': `
    .folio-bg-layer {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }
    main { position: relative; z-index: 1; }
    .aurora-orb {
      position: absolute;
      border-radius: 9999px;
      filter: blur(110px);
      will-change: transform, opacity;
    }
    .aurora-orb-1 {
      width: 55vw;
      height: 55vw;
      left: -10%;
      top: -15%;
      background: radial-gradient(circle, var(--accent) 0%, transparent 65%);
      opacity: 0.24;
      animation: folio-aurora-1 18s ease-in-out infinite alternate;
    }
    .aurora-orb-2 {
      width: 48vw;
      height: 48vw;
      right: -8%;
      top: 12%;
      background: radial-gradient(circle, color-mix(in srgb, var(--accent) 60%, #a855f7) 0%, transparent 65%);
      opacity: 0.2;
      animation: folio-aurora-2 22s ease-in-out infinite alternate;
    }
    .aurora-orb-3 {
      width: 52vw;
      height: 42vw;
      left: 20%;
      bottom: -18%;
      background: radial-gradient(circle, color-mix(in srgb, var(--accent) 55%, #14b8a6) 0%, transparent 68%);
      opacity: 0.16;
      animation: folio-aurora-1 16s ease-in-out infinite alternate-reverse;
    }
    @keyframes folio-aurora-1 {
      from { transform: translate3d(0, 0, 0) scale(1); opacity: 0.22; }
      to { transform: translate3d(10%, 6%, 0) scale(1.14); opacity: 0.3; }
    }
    @keyframes folio-aurora-2 {
      from { transform: translate3d(0, 0, 0) scale(1.05); opacity: 0.18; }
      to { transform: translate3d(-12%, 8%, 0) scale(0.92); opacity: 0.26; }
    }
    @media (prefers-reduced-motion: reduce) {
      .aurora-orb { animation: none !important; will-change: auto; }
    }`,
  };

  const buttonStyle = project.tokens.buttonStyle ?? 'accent';
  const buttonStyleRules =
    buttonStyle === 'contrast'
      ? `
    .btn-primary {
      background: var(--text);
      color: var(--bg);
      border: 1px solid transparent;
    }
    .btn-secondary {
      background: color-mix(in srgb, var(--text) 6%, transparent);
      color: var(--text);
      border: 1px solid color-mix(in srgb, var(--text) 18%, transparent);
    }`
      : buttonStyle === 'outline'
        ? `
    .btn-primary {
      background: transparent;
      color: var(--text);
      border: 1px solid color-mix(in srgb, var(--text) 32%, transparent);
    }
    .btn-primary:hover {
      background: color-mix(in srgb, var(--text) 6%, transparent);
    }
    .btn-secondary {
      background: transparent;
      color: var(--muted);
      border: 1px solid var(--border);
    }`
        : '';

  const meta = project.meta;
  const pageLang = /^[a-z]{2}(?:-[A-Z]{2})?$/.test(meta?.lang ?? '')
    ? meta.lang
    : 'en';
  const pageTitle = meta?.title?.trim() || project.name;
  const pageDesc = meta?.description?.trim() || '';
  const themeColor = sanitizeColor(meta?.themeColor || accent, accent);
  const safeFavicon =
    faviconHrefOverride !== undefined
      ? faviconHrefOverride
      : sanitizeFavicon(meta?.favicon || '');
  const ogTitle = meta?.ogTitle?.trim() || pageTitle;
  const ogDesc = meta?.ogDescription?.trim() || pageDesc;
  const safeOgImage =
    meta?.ogImage?.trim() && /^https?:\/\//i.test(meta.ogImage.trim())
      ? sanitizeUrl(meta.ogImage.trim())
      : '';
  const safeCanonical =
    meta?.canonicalUrl?.trim() && /^https?:\/\//i.test(meta.canonicalUrl.trim())
      ? sanitizeUrl(meta.canonicalUrl.trim())
      : '';

  const headMetaTags = [
    `<meta name="theme-color" content="${escapeHtml(themeColor)}" />`,
    pageDesc
      ? `<meta name="description" content="${escapeHtml(pageDesc)}" />`
      : '',
    safeFavicon
      ? `<link rel="icon" href="${escapeHtml(safeFavicon)}" />`
      : '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
    ogDesc
      ? `<meta property="og:description" content="${escapeHtml(ogDesc)}" />`
      : '',
    safeOgImage && safeOgImage !== '#'
      ? `<meta property="og:image" content="${escapeHtml(safeOgImage)}" />`
      : '',
    safeCanonical && safeCanonical !== '#'
      ? `<meta property="og:url" content="${escapeHtml(safeCanonical)}" />`
      : '',
    `<meta name="twitter:card" content="${
      safeOgImage && safeOgImage !== '#' ? 'summary_large_image' : 'summary'
    }" />`,
    `<meta name="twitter:title" content="${escapeHtml(ogTitle)}" />`,
    ogDesc
      ? `<meta name="twitter:description" content="${escapeHtml(ogDesc)}" />`
      : '',
    safeOgImage && safeOgImage !== '#'
      ? `<meta name="twitter:image" content="${escapeHtml(safeOgImage)}" />`
      : '',
  ]
    .filter(Boolean)
    .join('\n  ');

  const css = `
    :root {
      --bg: ${bg};
      --surface: ${surface};
      --text: ${text};
      --muted: ${muted};
      --accent: ${accent};
      --radius: ${radius}px;
      --font-heading: ${fontHeading};
      --font-body: ${fontBody};
      --border: color-mix(in srgb, var(--text) 10%, transparent);
      --accent-soft: color-mix(in srgb, var(--accent) 14%, transparent);
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
      scrollbar-width: thin;
      scrollbar-color: rgba(100, 116, 139, 0.35) transparent;
    }
    html::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    html::-webkit-scrollbar-track {
      background: transparent;
    }
    html::-webkit-scrollbar-thumb {
      background-color: rgba(100, 116, 139, 0.32);
      border-radius: 9999px;
    }
    html::-webkit-scrollbar-thumb:hover {
      background-color: rgba(100, 116, 139, 0.5);
    }

    body {
      margin: 0;
      font-family: var(--font-body);
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    ${patternStyles[pattern] ?? ''}

    h1, h2, h3, h4 {
      margin: 0;
      font-family: var(--font-heading);
      letter-spacing: -0.025em;
      line-height: 1.12;
    }

    p {
      margin: 0;
    }

    .container {
      width: 100%;
      max-width: 1040px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Section spacing, alignment & surface modifiers */
    .pad-compact { padding-top: 20px; padding-bottom: 20px; }
    .pad-normal { padding-top: 56px; padding-bottom: 56px; }
    .pad-spacious { padding-top: 88px; padding-bottom: 88px; }

    .surface-default { background: transparent; }
    .surface-surface { background: var(--surface); }
    .surface-accent { background: var(--accent-soft); }

    .align-center .section-header,
    .align-center .hero,
    .align-center .cta-card { text-align: center; }
    .align-center .hero-sub,
    .align-center .section-sub,
    .align-center .cta-sub { margin-left: auto; margin-right: auto; }
    .align-center .hero-actions { justify-content: center; }

    .align-left .section-header,
    .align-left .hero,
    .align-left .cta-card { text-align: left; }
    .align-left .hero-actions { justify-content: flex-start; }

    /* Shared UI primitives */
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 28px;
    }
    .card-badge,
    .eyebrow {
      display: inline-flex;
      align-items: center;
      padding: 5px 14px;
      border-radius: 9999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .eyebrow { margin-bottom: 18px; }
    .card-badge {
      align-self: flex-start;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 4px 10px;
      margin-bottom: 8px;
    }
    .card-title { font-size: 18px; font-weight: 600; }
    .card-desc { font-size: 14px; color: var(--muted); margin-top: 6px; }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 9999px;
      padding: 12px 24px;
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease, filter 200ms ease;
    }
    .btn:hover { filter: brightness(0.94); }
    .btn-sm { padding: 8px 18px; font-size: 13px; }
    .btn-block { width: 100%; }
    .btn-primary { background: var(--accent); color: #ffffff; }
    .btn-secondary {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .section-header {
      max-width: 660px;
      margin: 0 auto 40px;
    }
    .align-left .section-header {
      margin-left: 0;
    }
    .section-title { font-size: clamp(1.7rem, 3.2vw, 2.35rem); font-weight: 600; }
    .section-sub { margin-top: 12px; font-size: 15px; color: var(--muted); }

    /* Navbar */
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 12px 20px;
      border-radius: 9999px;
      border: 1px solid var(--border);
      background: color-mix(in srgb, var(--bg) 88%, transparent);
    }
    .nav-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-heading);
      font-size: 16px;
      font-weight: 600;
      color: var(--text);
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    .nav-logo {
      height: 24px;
      width: auto;
      border-radius: 6px;
      object-fit: contain;
    }
    .eyebrow-pill {
      padding: 4px 12px 4px 4px;
      gap: 8px;
    }
    .eyebrow-tag {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      border-radius: 9999px;
      background: var(--accent);
      color: #ffffff;
      font-size: 11px;
      font-weight: 600;
    }
    .eyebrow-text {
      color: var(--text);
      font-size: 12px;
      font-weight: 500;
    }
    .hero-media {
      margin-top: 40px;
      border-radius: var(--radius);
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--surface);
    }
    .hero-split .hero-media {
      margin-top: 0;
    }
    .hero-media img {
      display: block;
      width: 100%;
      height: auto;
      object-fit: cover;
    }
    .bento-img {
      display: block;
      width: 100%;
      height: 160px;
      object-fit: cover;
      border-radius: calc(var(--radius) * 0.65);
      margin-bottom: 14px;
      border: 1px solid var(--border);
    }
    .showcase-media {
      margin-top: 24px;
      border-radius: var(--radius);
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--surface);
    }
    .showcase-media img {
      display: block;
      width: 100%;
      height: auto;
      object-fit: cover;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    .nav-link {
      font-size: 13px;
      font-weight: 500;
      color: var(--muted);
      text-decoration: none;
    }
    .nav-link:hover { color: var(--text); }

    /* Hero */
    .hero-title {
      font-size: clamp(2.1rem, 4.8vw, 3.6rem);
      font-weight: 600;
      letter-spacing: -0.035em;
      line-height: 1.06;
    }
    .hero-sub {
      margin-top: 20px;
      font-size: clamp(1rem, 1.8vw, 1.15rem);
      color: var(--muted);
      max-width: 640px;
    }
    .hero-actions {
      margin-top: 32px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .hero-split {
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 40px;
      align-items: center;
      text-align: left;
    }
    .visual-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 24px;
    }
    .visual-bar {
      width: 48%;
      height: 12px;
      border-radius: 9999px;
      background: var(--accent);
      opacity: 0.85;
      margin-bottom: 18px;
    }
    .visual-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .visual-tile {
      height: 76px;
      border-radius: calc(var(--radius) * 0.55);
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .visual-tile-accent {
      background: var(--accent-soft);
      border-color: transparent;
    }
    .visual-tile-wide {
      grid-column: span 2;
      height: 60px;
    }

    /* Marquee */
    @keyframes folio-marquee {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(-50%, 0, 0); }
    }
    .marquee-label {
      font-size: 12px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      text-align: center;
      margin-bottom: 16px;
    }
    .marquee-viewport {
      overflow: hidden;
      width: 100%;
      mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
      -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
    }
    .marquee-track {
      display: flex;
      width: max-content;
      gap: 14px;
      animation: folio-marquee var(--marquee-dur, 24s) linear infinite;
      will-change: transform;
    }
    .marquee-viewport:hover .marquee-track {
      animation-play-state: paused;
    }
    .marquee-item {
      padding: 10px 22px;
      border-radius: 9999px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 14px;
      font-weight: 600;
      color: var(--muted);
      white-space: nowrap;
    }

    /* Bento Grid */
    .bento-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    .bento-grid .card {
      display: flex;
      flex-direction: column;
    }
    .bento-span-2 { grid-column: span 2; }

    /* Sticky Showcase */
    .showcase-grid {
      display: grid;
      grid-template-columns: 0.9fr 1.1fr;
      gap: 36px;
      align-items: start;
    }
    .showcase-sticky {
      position: sticky;
      top: 32px;
    }
    .showcase-steps {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .showcase-step {
      display: flex;
      gap: 16px;
      align-items: flex-start;
    }
    .step-number {
      font-family: var(--font-heading);
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 6px 10px;
      border-radius: 10px;
      flex-shrink: 0;
    }

    /* Pricing */
    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 18px;
      align-items: stretch;
    }
    .pricing-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
    }
    .pricing-highlighted {
      border-color: var(--accent);
      box-shadow: 0 0 0 1px var(--accent);
    }
    .pricing-price {
      margin-top: 10px;
      display: flex;
      align-items: baseline;
      gap: 4px;
    }
    .price-value {
      font-family: var(--font-heading);
      font-size: 36px;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    .price-period { font-size: 13px; color: var(--muted); }
    .pricing-features {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 14px;
      color: var(--muted);
    }
    .pricing-features li::before {
      content: "✓ ";
      color: var(--accent);
      font-weight: 700;
    }

    /* CTA */
    .cta-card { padding: 56px 32px; }
    .cta-title { font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 600; }
    .cta-sub { margin-top: 14px; max-width: 540px; font-size: 15px; color: var(--muted); }
    .cta-actions { margin-top: 28px; }
    .cta-note { margin-top: 14px; font-size: 12px; color: var(--muted); }

    /* Footer */
    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-top: 12px;
      padding-bottom: 12px;
    }
    .footer-tagline { font-size: 13px; color: var(--muted); margin-top: 6px; }
    .footer-right { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
    .footer-links { display: flex; flex-wrap: wrap; gap: 16px; }
    .footer-link { font-size: 13px; color: var(--muted); text-decoration: none; }
    .footer-link:hover { color: var(--text); }
    .footer-copy { font-size: 12px; color: var(--muted); }

    .empty-state {
      min-height: 70vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 32px;
      color: var(--muted);
    }
    .empty-state h2 { color: var(--text); font-size: 20px; margin-bottom: 8px; }

    /* Responsive */
    @media (max-width: 820px) {
      .hero-split,
      .showcase-grid { grid-template-columns: 1fr; }
      .showcase-sticky { position: static; }
      .bento-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .bento-span-2 { grid-column: span 2; }
      .footer-right { align-items: flex-start; }
    }
    @media (max-width: 560px) {
      .pad-normal { padding-top: 40px; padding-bottom: 40px; }
      .pad-spacious { padding-top: 56px; padding-bottom: 56px; }
      .nav-links { display: none; }
      .cta-card { padding: 40px 20px; }
      .bento-grid { grid-template-columns: 1fr; }
      .bento-span-2 { grid-column: span 1; }
    }

    /* Motion Engine (GPU-composited properties) */
    [data-animate] {
      opacity: 0;
      transition-property: transform, opacity, clip-path, filter;
      transition-duration: var(--anim-dur, 650ms);
      transition-delay: var(--anim-delay, 0ms);
      transition-timing-function: var(--anim-ease, cubic-bezier(0.16, 1, 0.3, 1));
      will-change: transform, opacity;
    }
    [data-animate="fade-up"] { transform: translate3d(0, 24px, 0); }
    [data-animate="blur-in"] { filter: blur(10px); transform: scale(0.985); }
    [data-animate="text-reveal"] { clip-path: inset(0 0 100% 0); transform: translate3d(0, 16px, 0); }
    [data-animate="scale-in"] { transform: scale(0.94); }
    [data-animate="slide-left"] { transform: translate3d(-28px, 0, 0); }
    [data-animate="slide-right"] { transform: translate3d(28px, 0, 0); }
    [data-animate].is-visible {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
      filter: blur(0);
      clip-path: inset(0 0 0 0);
    }

    @media (prefers-reduced-motion: reduce) {
      [data-animate] {
        opacity: 1 !important;
        transform: none !important;
        filter: none !important;
        clip-path: none !important;
        transition: none !important;
        will-change: auto;
      }
      .marquee-track {
        animation: none !important;
        flex-wrap: wrap;
        justify-content: center;
      }
    }
    ${glassStyles}
    ${buttonStyleRules}
    ${editorStyles}
  `.trim();

  const js = `(function () {
  var nodes = document.querySelectorAll('[data-animate]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || typeof IntersectionObserver === 'undefined') {
    nodes.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var once = el.getAttribute('data-once') !== 'false';
        if (entry.isIntersecting) {
          el.classList.add('is-visible');
          if (once) io.unobserve(el);
        } else if (!once) {
          el.classList.remove('is-visible');
        }
      });
    }, { threshold: 0.12 });
    nodes.forEach(function (el) { io.observe(el); });
  }
  ${editorScript}
})();`;

  return { pageLang, pageTitle, headMetaTags, bgLayerHtml, bodyHtml, css, js };
}

export function compileSite(
  project: SiteProject,
  options: CompileSiteOptions = {},
): string {
  const { pageLang, pageTitle, headMetaTags, bgLayerHtml, bodyHtml, css, js } =
    buildCompiledParts(project, options);

  return `<!doctype html>
<html lang="${escapeHtml(pageLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  ${headMetaTags}
  <style>
${css}
  </style>
</head>
<body>
  ${bgLayerHtml}
  <main>
    ${bodyHtml}
  </main>
  <script>
${js}
  </script>
</body>
</html>`;
}

export function compileSiteAssets(project: SiteProject): CompiledSiteAssets {
  const faviconFile = extractFaviconFile(project.meta?.favicon || '');
  const faviconOverride = faviconFile ? `./${faviconFile.filename}` : undefined;
  const collector: ImageAssetCollector = { files: [], map: new Map() };

  const { pageLang, pageTitle, headMetaTags, bgLayerHtml, bodyHtml, css, js } =
    buildCompiledParts(
      project,
      { editorMode: false },
      faviconOverride,
      collector,
    );

  const html = `<!doctype html>
<html lang="${escapeHtml(pageLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  ${headMetaTags}
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  ${bgLayerHtml}
  <main>
    ${bodyHtml}
  </main>
  <script src="./motion.js" defer></script>
</body>
</html>
`;

  return {
    html,
    css: `${css}\n`,
    js: `${js}\n`,
    faviconFile,
    assetFiles: collector.files,
  };
}
