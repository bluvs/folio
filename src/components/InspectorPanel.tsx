import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Globe, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { createSectionId } from '../data/defaultProject';
import { useBuilderStore } from '../store/useBuilderStore';
import { compressImageFile } from '../utils/media';
import {
  sanitizeColor,
  sanitizeFavicon,
  sanitizeImageUrl,
  sanitizeUrl,
} from '../utils/sanitize';
import type {
  AnimationType,
  BentoItem,
  BgPattern,
  ButtonStyle,
  EasingType,
  NavLink,
  PricingTier,
  SectionStyle,
  ShowcaseStep,
  SurfaceStyle,
  ThemePreset,
} from '../types/builder';

type InspectorTab = 'section' | 'tokens' | 'site';

interface InspectorPanelProps {
  onReplayAnimation: (sectionId: string) => void;
}

const ANIMATION_OPTIONS: { value: AnimationType; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'fade-up', label: 'Fade Up' },
  { value: 'blur-in', label: 'Blur In' },
  { value: 'text-reveal', label: 'Text Reveal' },
  { value: 'scale-in', label: 'Scale In' },
  { value: 'slide-left', label: 'Slide Left' },
  { value: 'slide-right', label: 'Slide Right' },
];

const EASING_OPTIONS: { value: EasingType; label: string }[] = [
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Expo Out (Smooth)' },
  { value: 'cubic-bezier(0.22, 1, 0.36, 1)', label: 'Quint Out (Snappy)' },
];

const THEME_PRESETS: {
  value: Exclude<ThemePreset, 'custom'>;
  label: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  fontHeading: string;
  fontBody: string;
}[] = [
  {
    value: 'clean-light',
    label: 'Clean Light',
    bgColor: '#ffffff',
    surfaceColor: '#f8f9fa',
    textColor: '#1f1f1f',
    mutedColor: '#444746',
    accentColor: '#0b57d0',
    fontHeading: 'Inter, system-ui, sans-serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
  {
    value: 'dark-minimal',
    label: 'Dark Minimal',
    bgColor: '#0f1115',
    surfaceColor: '#181b22',
    textColor: '#f1f3f4',
    mutedColor: '#9aa0a6',
    accentColor: '#8ab4f8',
    fontHeading: 'Inter, system-ui, sans-serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
  {
    value: 'editorial',
    label: 'Editorial',
    bgColor: '#faf8f5',
    surfaceColor: '#f1ede6',
    textColor: '#1e1b18',
    mutedColor: '#5c534a',
    accentColor: '#7c4a2d',
    fontHeading: 'Georgia, "Times New Roman", serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
  {
    value: 'swiss-mono',
    label: 'Swiss Mono',
    bgColor: '#ffffff',
    surfaceColor: '#f4f4f5',
    textColor: '#09090b',
    mutedColor: '#52525b',
    accentColor: '#18181b',
    fontHeading: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
  {
    value: 'midnight',
    label: 'Midnight',
    bgColor: '#0b1120',
    surfaceColor: '#131d35',
    textColor: '#e2e8f0',
    mutedColor: '#94a3b8',
    accentColor: '#38bdf8',
    fontHeading: 'Inter, system-ui, sans-serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
  {
    value: 'warm-paper',
    label: 'Warm Paper',
    bgColor: '#fdfbf7',
    surfaceColor: '#f5efe6',
    textColor: '#292524',
    mutedColor: '#57534e',
    accentColor: '#b45309',
    fontHeading: 'Georgia, "Times New Roman", serif',
    fontBody: 'Inter, system-ui, sans-serif',
  },
];

const SURFACE_STYLE_OPTIONS: { value: SurfaceStyle; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'liquid-glass', label: 'Liquid Glass' },
  { value: 'smoked-glass', label: 'Smoked Glass' },
];

const BG_PATTERN_OPTIONS: { value: BgPattern; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'dots', label: 'Dots' },
  { value: 'grid', label: 'Grid' },
  { value: 'ambient-glow', label: 'Ambient Glow' },
  { value: 'fluted-beams', label: 'Fluted Beams' },
  { value: 'aurora-motion', label: 'Aurora Motion' },
];

const BUTTON_STYLE_OPTIONS: { value: ButtonStyle; label: string }[] = [
  { value: 'accent', label: 'Accent' },
  { value: 'contrast', label: 'Contrast' },
  { value: 'outline', label: 'Outline' },
];

const FONT_PAIRINGS = [
  {
    id: 'inter',
    label: 'Inter (Geometric)',
    heading: 'Inter, system-ui, sans-serif',
    body: 'Inter, system-ui, sans-serif',
  },
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    heading: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    body: 'Inter, system-ui, sans-serif',
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Serif',
    heading: 'Georgia, "Times New Roman", serif',
    body: 'Inter, system-ui, sans-serif',
  },
];

const INPUT_CLASS =
  'w-full rounded-xl border border-[#e3e3e3] bg-[#f8f9fa] px-3 py-2 text-sm text-[#1f1f1f] transition-colors focus:border-[#0b57d0] focus:bg-white focus:outline-none';

const COMPACT_INPUT_CLASS =
  'w-full rounded-lg border border-[#e3e3e3] bg-white px-2.5 py-1.5 text-xs text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none';

function SegmentedPills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-[#444746]">{label}</span>
      <div
        className="grid gap-1 rounded-full bg-[#f0f4f9] p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`cursor-pointer truncate rounded-full px-1.5 py-1 text-[11px] font-medium transition-colors ${
              value === opt.value
                ? 'bg-white text-[#1f1f1f] shadow-xs'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImageField({
  label,
  value,
  onChange,
  maxWidth = 1200,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  maxWidth?: number;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const safePreview = sanitizeImageUrl(value);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const compressed = await compressImageFile(file, maxWidth, 0.82);
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-[#444746]">{label}</span>
      <input
        type="text"
        placeholder="https://example.com/image.webp"
        value={value.startsWith('data:') ? '' : value}
        onChange={(e) => {
          setError(null);
          onChange(e.target.value);
        }}
        className={COMPACT_INPUT_CLASS}
      />
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#f0f4f9] px-3 py-1 text-[11px] font-medium text-[#1f1f1f] transition-colors hover:bg-[#e3e9f2] disabled:opacity-60"
        >
          <Upload className="h-3 w-3" />
          {busy ? 'Compressing...' : 'Upload'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              onChange('');
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e3e3e3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#444746] hover:bg-red-50 hover:text-red-600"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>
      {safePreview && (
        <div className="overflow-hidden rounded-lg border border-[#e3e3e3] bg-[#f8f9fa]">
          <img
            src={safePreview}
            alt=""
            className="max-h-20 w-full object-cover"
          />
        </div>
      )}
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}

function ColorTokenField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-[#444746]">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} hex value`}
          className="w-[82px] rounded-lg border border-[#e3e3e3] bg-[#f8f9fa] px-2 py-1 font-mono text-[11px] text-[#1f1f1f] focus:border-[#0b57d0] focus:bg-white focus:outline-none"
        />
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#0b57d0'}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-md border border-[#e3e3e3] bg-transparent p-0.5"
        />
      </div>
    </label>
  );
}

function LinksListEditor({
  links,
  onChange,
}: {
  links: NavLink[];
  onChange: (next: NavLink[]) => void;
}) {
  return (
    <div className="space-y-2 border-t border-[#e3e3e3] pt-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
          Links ({links.length})
        </span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...links,
              { id: createSectionId('lnk'), label: 'New Link', href: '#' },
            ])
          }
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#d3e3fd]"
        >
          <Plus className="h-3 w-3" /> Add
        </button>
      </div>
      {links.map((link) => (
        <div
          key={link.id}
          className="flex items-center gap-1.5 rounded-xl border border-[#e3e3e3] bg-[#f8f9fa] p-1.5"
        >
          <input
            type="text"
            value={link.label}
            placeholder="Label"
            onChange={(e) =>
              onChange(
                links.map((l) =>
                  l.id === link.id ? { ...l, label: e.target.value } : l,
                ),
              )
            }
            className={COMPACT_INPUT_CLASS}
          />
          <input
            type="text"
            value={link.href}
            placeholder="#href"
            onChange={(e) =>
              onChange(
                links.map((l) =>
                  l.id === link.id ? { ...l, href: e.target.value } : l,
                ),
              )
            }
            className={COMPACT_INPUT_CLASS}
          />
          <button
            type="button"
            onClick={() => onChange(links.filter((l) => l.id !== link.id))}
            aria-label={`Remove ${link.label}`}
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

const LANG_OPTIONS = [
  { value: 'en', label: 'English (en)' },
  { value: 'pl', label: 'Polski (pl)' },
  { value: 'de', label: 'Deutsch (de)' },
  { value: 'es', label: 'Español (es)' },
  { value: 'fr', label: 'Français (fr)' },
];

const ALLOWED_FAVICON_TYPES = new Set([
  'image/png',
  'image/x-icon',
  'image/vnd.microsoft.icon',
  'image/webp',
  'image/jpeg',
]);
const MAX_FAVICON_BYTES = 200 * 1024;

export function InspectorPanel({ onReplayAnimation }: InspectorPanelProps) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('section');
  const [faviconError, setFaviconError] = useState<string | null>(null);
  const [ogImageFailed, setOgImageFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readerRef = useRef<FileReader | null>(null);

  const project = useBuilderStore((s) => s.project);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const updateMeta = useBuilderStore((s) => s.updateMeta);
  const updateTokens = useBuilderStore((s) => s.updateTokens);
  const updateSectionContent = useBuilderStore((s) => s.updateSectionContent);
  const updateSectionStyle = useBuilderStore((s) => s.updateSectionStyle);
  const updateSectionAnimation = useBuilderStore((s) => s.updateSectionAnimation);

  useEffect(() => {
    setOgImageFailed(false);
  }, [project.meta.ogImage]);

  useEffect(() => {
    return () => {
      if (readerRef.current && readerRef.current.readyState === FileReader.LOADING) {
        readerRef.current.abort();
      }
      readerRef.current = null;
    };
  }, []);

  const handleFaviconUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFaviconError(null);
    if (!ALLOWED_FAVICON_TYPES.has(file.type)) {
      setFaviconError('Only PNG, ICO, WebP, or JPEG raster icons are allowed.');
      return;
    }
    if (file.size > MAX_FAVICON_BYTES) {
      setFaviconError('File exceeds 200KB limit.');
      return;
    }

    if (readerRef.current && readerRef.current.readyState === FileReader.LOADING) {
      readerRef.current.abort();
    }

    const reader = new FileReader();
    readerRef.current = reader;
    reader.onload = () => {
      readerRef.current = null;
      const result = typeof reader.result === 'string' ? reader.result : '';
      const safe = sanitizeFavicon(result);
      if (!safe) {
        setFaviconError('Invalid or unsupported image data.');
        return;
      }
      updateMeta({ favicon: safe });
    };
    reader.onerror = () => {
      readerRef.current = null;
      setFaviconError('Failed to read favicon file.');
    };
    reader.readAsDataURL(file);
  };

  const selectedSection =
    project.sections.find((s) => s.id === selectedSectionId) ?? null;

  const safePreviewFavicon = sanitizeFavicon(project.meta.favicon);
  const safeOgImageUrl =
    project.meta.ogImage.trim() && /^https?:\/\//i.test(project.meta.ogImage.trim())
      ? sanitizeUrl(project.meta.ogImage.trim())
      : '';
  const embedAccent = sanitizeColor(project.meta.themeColor, '#0b57d0');
  const embedTitle = project.meta.ogTitle.trim() || project.meta.title.trim() || project.name;
  const embedDesc = project.meta.ogDescription.trim() || project.meta.description.trim();

  const currentFontPairingId =
    FONT_PAIRINGS.find((p) => p.heading === project.tokens.fontHeading)?.id ?? 'inter';

  const updateBentoItem = (itemId: string, patch: Partial<BentoItem>) => {
    if (!selectedSection || selectedSection.type !== 'bento-grid') return;
    updateSectionContent(selectedSection.id, {
      items: selectedSection.content.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item,
      ),
    });
  };

  const updateStep = (stepId: string, patch: Partial<ShowcaseStep>) => {
    if (!selectedSection || selectedSection.type !== 'sticky-showcase') return;
    updateSectionContent(selectedSection.id, {
      steps: selectedSection.content.steps.map((step) =>
        step.id === stepId ? { ...step, ...patch } : step,
      ),
    });
  };

  const updateTier = (tierId: string, patch: Partial<PricingTier>) => {
    if (!selectedSection || selectedSection.type !== 'pricing') return;
    updateSectionContent(selectedSection.id, {
      tiers: selectedSection.content.tiers.map((tier) =>
        tier.id === tierId ? { ...tier, ...patch } : tier,
      ),
    });
  };

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-l border-[#e3e3e3] bg-[#f8f9fa]">
      {/* Tabs (sticky) */}
      <div className="sticky top-0 z-10 shrink-0 border-b border-[#e3e3e3] bg-[#f8f9fa] p-2">
        <div className="grid w-full grid-cols-3 gap-1 rounded-full bg-[#f0f4f9] p-1">
          <button
            type="button"
            onClick={() => setInspectorTab('section')}
            className={`cursor-pointer rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${
              inspectorTab === 'section'
                ? 'bg-white text-[#1f1f1f] shadow-xs'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            Section
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('tokens')}
            className={`cursor-pointer rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${
              inspectorTab === 'tokens'
                ? 'bg-white text-[#1f1f1f] shadow-xs'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            Design
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('site')}
            className={`cursor-pointer rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${
              inspectorTab === 'site'
                ? 'bg-white text-[#1f1f1f] shadow-xs'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            Site
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4">
        {inspectorTab === 'section' ? (
          selectedSection ? (
            <div className="space-y-4">
              {/* Content Editor */}
              <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                    Content
                  </p>
                  <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 font-mono text-[10px] text-[#444746]">
                    {selectedSection.type}
                  </span>
                </div>

                {selectedSection.type === 'navbar' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">Brand</span>
                      <input
                        type="text"
                        value={selectedSection.content.brand}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            brand: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <ImageField
                      label="Logo Image"
                      value={selectedSection.content.logoUrl ?? ''}
                      onChange={(logoUrl) =>
                        updateSectionContent(selectedSection.id, { logoUrl })
                      }
                      maxWidth={256}
                    />
                    <SegmentedPills<'accent' | 'outline'>
                      label="CTA Style"
                      value={selectedSection.content.ctaVariant ?? 'accent'}
                      options={[
                        { value: 'accent', label: 'Accent' },
                        { value: 'outline', label: 'Outline' },
                      ]}
                      onChange={(ctaVariant) =>
                        updateSectionContent(selectedSection.id, { ctaVariant })
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">CTA</span>
                        <input
                          type="text"
                          value={selectedSection.content.ctaLabel}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              ctaLabel: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">URL</span>
                        <input
                          type="text"
                          value={selectedSection.content.ctaUrl}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              ctaUrl: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                    </div>
                    <LinksListEditor
                      links={selectedSection.content.links}
                      onChange={(links) =>
                        updateSectionContent(selectedSection.id, { links })
                      }
                    />
                  </div>
                )}

                {selectedSection.type === 'hero' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">
                          Badge Tag
                        </span>
                        <input
                          type="text"
                          placeholder="NEW"
                          value={selectedSection.content.badgeTag ?? ''}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              badgeTag: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">Badge</span>
                        <input
                          type="text"
                          value={selectedSection.content.eyebrow}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              eyebrow: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Headline (Enter for line break)
                      </span>
                      <textarea
                        rows={2}
                        value={selectedSection.content.headline}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            headline: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <ImageField
                      label="Feature Image"
                      value={selectedSection.content.imageUrl ?? ''}
                      onChange={(imageUrl) =>
                        updateSectionContent(selectedSection.id, { imageUrl })
                      }
                    />
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Subheadline
                      </span>
                      <textarea
                        rows={3}
                        value={selectedSection.content.subheadline}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            subheadline: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <SegmentedPills
                      label="Layout"
                      value={selectedSection.content.layout}
                      options={[
                        { value: 'centered', label: 'Centered' },
                        { value: 'split', label: 'Split' },
                      ]}
                      onChange={(layout) =>
                        updateSectionContent(selectedSection.id, { layout })
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">
                          Primary CTA
                        </span>
                        <input
                          type="text"
                          value={selectedSection.content.primaryCtaLabel}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              primaryCtaLabel: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">URL</span>
                        <input
                          type="text"
                          value={selectedSection.content.primaryCtaUrl}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              primaryCtaUrl: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">
                          Secondary CTA
                        </span>
                        <input
                          type="text"
                          value={selectedSection.content.secondaryCtaLabel}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              secondaryCtaLabel: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">URL</span>
                        <input
                          type="text"
                          value={selectedSection.content.secondaryCtaUrl}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              secondaryCtaUrl: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {selectedSection.type === 'marquee' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">Label</span>
                      <input
                        type="text"
                        value={selectedSection.content.label}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            label: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <SegmentedPills
                      label="Speed"
                      value={selectedSection.content.speed}
                      options={[
                        { value: 'slow', label: 'Slow' },
                        { value: 'normal', label: 'Normal' },
                        { value: 'fast', label: 'Fast' },
                      ]}
                      onChange={(speed) =>
                        updateSectionContent(selectedSection.id, { speed })
                      }
                    />
                    <div className="space-y-2 border-t border-[#e3e3e3] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                          Items ({selectedSection.content.items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionContent(selectedSection.id, {
                              items: [...selectedSection.content.items, 'New Brand'],
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#d3e3fd]"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      </div>
                      {selectedSection.content.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={item}
                            onChange={(e) => {
                              const next = [...selectedSection.content.items];
                              next[idx] = e.target.value;
                              updateSectionContent(selectedSection.id, { items: next });
                            }}
                            className={COMPACT_INPUT_CLASS}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSectionContent(selectedSection.id, {
                                items: selectedSection.content.items.filter(
                                  (_, i) => i !== idx,
                                ),
                              })
                            }
                            aria-label={`Remove item ${idx + 1}`}
                            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedSection.type === 'bento-grid' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">Badge</span>
                      <input
                        type="text"
                        value={selectedSection.content.eyebrow}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            eyebrow: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Heading
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.heading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            heading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Subheading
                      </span>
                      <textarea
                        rows={2}
                        value={selectedSection.content.subheading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            subheading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>

                    <div className="space-y-2 border-t border-[#e3e3e3] pt-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                          Cards ({selectedSection.content.items.length})
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionContent(selectedSection.id, {
                              items: [
                                ...selectedSection.content.items,
                                {
                                  id: createSectionId('bento'),
                                  badge: 'New',
                                  title: 'Feature title',
                                  description: 'Short, focused feature description.',
                                  span: 1,
                                },
                              ],
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#d3e3fd]"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      </div>
                      {selectedSection.content.items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="space-y-2 rounded-xl border border-[#e3e3e3] bg-[#f8f9fa] p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#444746]">
                              Card {idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <select
                                value={item.span}
                                aria-label={`Card ${idx + 1} span`}
                                onChange={(e) =>
                                  updateBentoItem(item.id, {
                                    span: Number(e.target.value) === 2 ? 2 : 1,
                                  })
                                }
                                className="rounded-lg border border-[#e3e3e3] bg-white px-2 py-0.5 text-[11px] text-[#1f1f1f]"
                              >
                                <option value={1}>1 col</option>
                                <option value={2}>2 cols</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSectionContent(selectedSection.id, {
                                    items: selectedSection.content.items.filter(
                                      (i) => i.id !== item.id,
                                    ),
                                  })
                                }
                                aria-label={`Delete card ${idx + 1}`}
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <input
                            type="text"
                            placeholder="Tag"
                            value={item.badge ?? ''}
                            onChange={(e) =>
                              updateBentoItem(item.id, { badge: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <input
                            type="text"
                            placeholder="Title"
                            value={item.title}
                            onChange={(e) =>
                              updateBentoItem(item.id, { title: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <textarea
                            rows={2}
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) =>
                              updateBentoItem(item.id, {
                                description: e.target.value,
                              })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <ImageField
                            label="Card Image"
                            value={item.imageUrl ?? ''}
                            onChange={(imageUrl) =>
                              updateBentoItem(item.id, { imageUrl })
                            }
                            maxWidth={800}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedSection.type === 'sticky-showcase' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Heading
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.heading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            heading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Subheading
                      </span>
                      <textarea
                        rows={2}
                        value={selectedSection.content.subheading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            subheading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <ImageField
                      label="Showcase Image"
                      value={selectedSection.content.imageUrl ?? ''}
                      onChange={(imageUrl) =>
                        updateSectionContent(selectedSection.id, { imageUrl })
                      }
                      maxWidth={960}
                    />
                    <div className="space-y-2 border-t border-[#e3e3e3] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                          Steps ({selectedSection.content.steps.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionContent(selectedSection.id, {
                              steps: [
                                ...selectedSection.content.steps,
                                {
                                  id: createSectionId('step'),
                                  number: String(
                                    selectedSection.content.steps.length + 1,
                                  ).padStart(2, '0'),
                                  title: 'Next step',
                                  description: 'Describe what happens here.',
                                },
                              ],
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#d3e3fd]"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      </div>
                      {selectedSection.content.steps.map((step, idx) => (
                        <div
                          key={step.id}
                          className="space-y-1.5 rounded-xl border border-[#e3e3e3] bg-[#f8f9fa] p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={step.number}
                              onChange={(e) =>
                                updateStep(step.id, { number: e.target.value })
                              }
                              className="w-12 rounded-lg border border-[#e3e3e3] bg-white px-2 py-1 text-center font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateSectionContent(selectedSection.id, {
                                  steps: selectedSection.content.steps.filter(
                                    (s) => s.id !== step.id,
                                  ),
                                })
                              }
                              aria-label={`Remove step ${idx + 1}`}
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={step.title}
                            onChange={(e) =>
                              updateStep(step.id, { title: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <textarea
                            rows={2}
                            value={step.description}
                            onChange={(e) =>
                              updateStep(step.id, { description: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedSection.type === 'pricing' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Heading
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.heading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            heading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Subheading
                      </span>
                      <textarea
                        rows={2}
                        value={selectedSection.content.subheading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            subheading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <div className="space-y-2 border-t border-[#e3e3e3] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                          Tiers ({selectedSection.content.tiers.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionContent(selectedSection.id, {
                              tiers: [
                                ...selectedSection.content.tiers,
                                {
                                  id: createSectionId('tier'),
                                  name: 'Pro',
                                  price: '$39',
                                  period: '/mo',
                                  description: 'For growing teams.',
                                  features: ['Feature one', 'Feature two'],
                                  ctaLabel: 'Get Pro',
                                  ctaUrl: '#pro',
                                  highlighted: false,
                                },
                              ],
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#d3e3fd]"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      </div>
                      {selectedSection.content.tiers.map((tier) => (
                        <div
                          key={tier.id}
                          className="space-y-2 rounded-xl border border-[#e3e3e3] bg-[#f8f9fa] p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={tier.name}
                              onChange={(e) =>
                                updateTier(tier.id, { name: e.target.value })
                              }
                              className={COMPACT_INPUT_CLASS}
                            />
                            <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[11px] text-[#444746]">
                              <input
                                type="checkbox"
                                checked={Boolean(tier.highlighted)}
                                onChange={(e) =>
                                  updateTier(tier.id, {
                                    highlighted: e.target.checked,
                                  })
                                }
                                className="accent-[#0b57d0]"
                              />
                              Featured
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateSectionContent(selectedSection.id, {
                                  tiers: selectedSection.content.tiers.filter(
                                    (t) => t.id !== tier.id,
                                  ),
                                })
                              }
                              aria-label={`Remove ${tier.name}`}
                              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              placeholder="$19"
                              value={tier.price}
                              onChange={(e) =>
                                updateTier(tier.id, { price: e.target.value })
                              }
                              className={COMPACT_INPUT_CLASS}
                            />
                            <input
                              type="text"
                              placeholder="/mo"
                              value={tier.period}
                              onChange={(e) =>
                                updateTier(tier.id, { period: e.target.value })
                              }
                              className={COMPACT_INPUT_CLASS}
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Description"
                            value={tier.description}
                            onChange={(e) =>
                              updateTier(tier.id, { description: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <textarea
                            rows={3}
                            placeholder="One feature per line"
                            value={tier.features.join('\n')}
                            onChange={(e) =>
                              updateTier(tier.id, {
                                features: e.target.value.split('\n'),
                              })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                          <input
                            type="text"
                            placeholder="Button label"
                            value={tier.ctaLabel}
                            onChange={(e) =>
                              updateTier(tier.id, { ctaLabel: e.target.value })
                            }
                            className={COMPACT_INPUT_CLASS}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedSection.type === 'cta' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Heading
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.heading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            heading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">Body</span>
                      <textarea
                        rows={2}
                        value={selectedSection.content.subheading}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            subheading: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">
                          Button Label
                        </span>
                        <input
                          type="text"
                          value={selectedSection.content.buttonLabel}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              buttonLabel: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#444746]">
                          Button URL
                        </span>
                        <input
                          type="text"
                          value={selectedSection.content.buttonUrl}
                          onChange={(e) =>
                            updateSectionContent(selectedSection.id, {
                              buttonUrl: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Footnote
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.secondaryNote ?? ''}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            secondaryNote: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>
                )}

                {selectedSection.type === 'footer' && (
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">Brand</span>
                      <input
                        type="text"
                        value={selectedSection.content.brand}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            brand: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Tagline
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.tagline}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            tagline: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#444746]">
                        Copyright
                      </span>
                      <input
                        type="text"
                        value={selectedSection.content.copyright}
                        onChange={(e) =>
                          updateSectionContent(selectedSection.id, {
                            copyright: e.target.value,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <LinksListEditor
                      links={selectedSection.content.links}
                      onChange={(links) =>
                        updateSectionContent(selectedSection.id, { links })
                      }
                    />
                  </div>
                )}
              </div>

              {/* Layout & Style Card */}
              <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                  Layout & Style
                </p>
                <SegmentedPills<SectionStyle['padding']>
                  label="Padding"
                  value={selectedSection.style.padding}
                  options={[
                    { value: 'compact', label: 'Compact' },
                    { value: 'normal', label: 'Normal' },
                    { value: 'spacious', label: 'Spacious' },
                  ]}
                  onChange={(padding) =>
                    updateSectionStyle(selectedSection.id, { padding })
                  }
                />
                <SegmentedPills<SectionStyle['align']>
                  label="Alignment"
                  value={selectedSection.style.align}
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'center', label: 'Center' },
                  ]}
                  onChange={(align) =>
                    updateSectionStyle(selectedSection.id, { align })
                  }
                />
                <SegmentedPills<SectionStyle['surface']>
                  label="Surface"
                  value={selectedSection.style.surface}
                  options={[
                    { value: 'default', label: 'Default' },
                    { value: 'surface', label: 'Surface' },
                    { value: 'accent', label: 'Accent' },
                  ]}
                  onChange={(surface) =>
                    updateSectionStyle(selectedSection.id, { surface })
                  }
                />
              </div>

              {/* Scroll Animation Controls */}
              <div className="space-y-4 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                    Scroll Animation
                  </p>
                  <button
                    type="button"
                    onClick={() => onReplayAnimation(selectedSection.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#d3e3fd] px-2.5 py-1 text-[11px] font-medium text-[#0842a0] transition-colors hover:bg-[#bdd4fb]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Replay
                  </button>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#444746]">Effect</span>
                  <select
                    value={selectedSection.animation.type}
                    onChange={(e) =>
                      updateSectionAnimation(selectedSection.id, {
                        type: e.target.value as AnimationType,
                      })
                    }
                    className={INPUT_CLASS}
                  >
                    {ANIMATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#444746]">Easing</span>
                  <select
                    value={selectedSection.animation.easing}
                    onChange={(e) =>
                      updateSectionAnimation(selectedSection.id, {
                        easing: e.target.value as EasingType,
                      })
                    }
                    className={INPUT_CLASS}
                  >
                    {EASING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#444746]">Duration</span>
                    <span className="font-mono text-[#1f1f1f]">
                      {selectedSection.animation.durationMs}ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={150}
                    max={1600}
                    step={50}
                    value={selectedSection.animation.durationMs}
                    onChange={(e) =>
                      updateSectionAnimation(selectedSection.id, {
                        durationMs: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#0b57d0]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#444746]">Delay</span>
                    <span className="font-mono text-[#1f1f1f]">
                      {selectedSection.animation.delayMs}ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={800}
                    step={20}
                    value={selectedSection.animation.delayMs}
                    onChange={(e) =>
                      updateSectionAnimation(selectedSection.id, {
                        delayMs: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#0b57d0]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between pt-1">
                  <span className="text-xs font-medium text-[#444746]">
                    Trigger once
                  </span>
                  <input
                    type="checkbox"
                    checked={selectedSection.animation.triggerOnce}
                    onChange={(e) =>
                      updateSectionAnimation(selectedSection.id, {
                        triggerOnce: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#0b57d0]"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e3e3e3] bg-white p-4 text-center text-xs text-[#444746]">
              Select a section from the sidebar or canvas to edit its content, style,
              and animation.
            </div>
          )
        ) : inspectorTab === 'tokens' ? (
          <div className="space-y-4">
            {/* 1. Color Theme (6 presets — never overrides surfaceStyle or bgPattern) */}
            <div className="space-y-2.5 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                  Color Theme
                </p>
                {project.tokens.theme === 'custom' && (
                  <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[10px] font-medium text-[#444746]">
                    Custom
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_PRESETS.map((preset) => {
                  const active = project.tokens.theme === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        updateTokens({
                          theme: preset.value,
                          bgColor: preset.bgColor,
                          surfaceColor: preset.surfaceColor,
                          textColor: preset.textColor,
                          mutedColor: preset.mutedColor,
                          accentColor: preset.accentColor,
                          fontHeading: preset.fontHeading,
                          fontBody: preset.fontBody,
                        })
                      }
                      className={`inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#0b57d0] bg-[#d3e3fd]/60 text-[#0842a0]'
                          : 'border-[#e3e3e3] bg-[#f8f9fa] text-[#1f1f1f] hover:bg-[#f0f4f9]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-[#e3e3e3]"
                        style={{ backgroundColor: preset.bgColor }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Surface Style (orthogonal to Color Theme) */}
            <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Surface & Buttons
              </p>
              <SegmentedPills<SurfaceStyle>
                label="Surface Style"
                value={project.tokens.surfaceStyle ?? 'solid'}
                options={SURFACE_STYLE_OPTIONS}
                onChange={(surfaceStyle) => updateTokens({ surfaceStyle })}
              />
              <SegmentedPills<ButtonStyle>
                label="Button Style"
                value={project.tokens.buttonStyle ?? 'accent'}
                options={BUTTON_STYLE_OPTIONS}
                onChange={(buttonStyle) => updateTokens({ buttonStyle })}
              />
            </div>

            {/* 3. Background Pattern */}
            <div className="space-y-2.5 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Background Pattern
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {BG_PATTERN_OPTIONS.map((opt) => {
                  const active = project.tokens.bgPattern === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateTokens({ bgPattern: opt.value })}
                      className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#0b57d0] bg-[#d3e3fd]/60 text-[#0842a0]'
                          : 'border-[#e3e3e3] bg-[#f8f9fa] text-[#1f1f1f] hover:bg-[#f0f4f9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Palette Colors (manual edit sets theme: 'custom') */}
            <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Palette
              </p>
              <ColorTokenField
                label="Background"
                value={project.tokens.bgColor}
                onChange={(bgColor) => updateTokens({ theme: 'custom', bgColor })}
              />
              <ColorTokenField
                label="Surface"
                value={project.tokens.surfaceColor}
                onChange={(surfaceColor) =>
                  updateTokens({ theme: 'custom', surfaceColor })
                }
              />
              <ColorTokenField
                label="Text"
                value={project.tokens.textColor}
                onChange={(textColor) => updateTokens({ theme: 'custom', textColor })}
              />
              <ColorTokenField
                label="Accent"
                value={project.tokens.accentColor}
                onChange={(accentColor) =>
                  updateTokens({ theme: 'custom', accentColor })
                }
              />
            </div>

            {/* Shape & Typography */}
            <div className="space-y-4 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Shape & Typography
              </p>
              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#444746]">
                    Border Radius
                  </span>
                  <span className="font-mono text-[#1f1f1f]">
                    {project.tokens.borderRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  step={2}
                  value={project.tokens.borderRadius}
                  onChange={(e) =>
                    updateTokens({ borderRadius: Number(e.target.value) })
                  }
                  className="w-full accent-[#0b57d0]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#444746]">
                  Font Pairing
                </span>
                <select
                  value={currentFontPairingId}
                  onChange={(e) => {
                    const pairing = FONT_PAIRINGS.find(
                      (p) => p.id === e.target.value,
                    );
                    if (!pairing) return;
                    updateTokens({
                      fontHeading: pairing.heading,
                      fontBody: pairing.body,
                    });
                  }}
                  className={INPUT_CLASS}
                >
                  {FONT_PAIRINGS.map((pairing) => (
                    <option key={pairing.id} value={pairing.id}>
                      {pairing.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1. Browser Tab Preview */}
            <div className="space-y-2 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Browser Tab Preview
              </p>
              <div className="rounded-xl border border-[#e3e3e3] bg-[#e9edf4] px-2 pt-2">
                <div className="flex max-w-[230px] items-center gap-2 rounded-t-lg bg-white px-3 py-1.5 shadow-2xs">
                  {safePreviewFavicon ? (
                    <img
                      src={safePreviewFavicon}
                      alt=""
                      className="h-3.5 w-3.5 shrink-0 rounded-xs object-contain"
                    />
                  ) : (
                    <Globe className="h-3.5 w-3.5 shrink-0 text-[#444746]" />
                  )}
                  <span className="truncate text-[11px] font-medium text-[#1f1f1f]">
                    {project.meta.title.trim() || project.name}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. General & Favicon */}
            <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                General & Favicon
              </p>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">Page Title</span>
                <input
                  type="text"
                  value={project.meta.title}
                  onChange={(e) => updateMeta({ title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">
                  Meta Description
                </span>
                <textarea
                  rows={2}
                  value={project.meta.description}
                  onChange={(e) => updateMeta({ description: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">Language</span>
                <select
                  value={project.meta.lang}
                  onChange={(e) => updateMeta({ lang: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {LANG_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5 border-t border-[#e3e3e3] pt-3">
                <span className="text-xs font-medium text-[#444746]">
                  Favicon (URL or PNG/ICO)
                </span>
                <input
                  type="text"
                  placeholder="https://example.com/favicon.png"
                  value={
                    project.meta.favicon.startsWith('data:')
                      ? ''
                      : project.meta.favicon
                  }
                  onChange={(e) => {
                    setFaviconError(null);
                    updateMeta({ favicon: e.target.value });
                  }}
                  className={COMPACT_INPUT_CLASS}
                />
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/webp,image/jpeg"
                    onChange={handleFaviconUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#f0f4f9] px-3 py-1.5 text-[11px] font-medium text-[#1f1f1f] transition-colors hover:bg-[#e3e9f2]"
                  >
                    <Upload className="h-3 w-3" />
                    Upload PNG/ICO
                  </button>
                  {project.meta.favicon && (
                    <button
                      type="button"
                      onClick={() => {
                        setFaviconError(null);
                        updateMeta({ favicon: '' });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e3e3e3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#444746] hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>
                {project.meta.favicon.startsWith('data:') && (
                  <p className="text-[10px] text-[#0b57d0]">
                    Embedded raster icon loaded (stored locally).
                  </p>
                )}
                {faviconError && (
                  <p className="text-[11px] text-red-600">{faviconError}</p>
                )}
              </div>
            </div>

            {/* 3. Link Preview */}
            <div className="space-y-2 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Link Preview
              </p>
              <div
                className="overflow-hidden rounded-2xl border border-[#e3e3e3] bg-[#f8f9fa]"
                style={{ borderLeft: `4px solid ${embedAccent}` }}
              >
                {safeOgImageUrl && safeOgImageUrl !== '#' && !ogImageFailed && (
                  <img
                    src={safeOgImageUrl}
                    alt=""
                    onError={() => setOgImageFailed(true)}
                    className="max-h-32 w-full border-b border-[#e3e3e3] object-cover"
                  />
                )}
                {safeOgImageUrl && safeOgImageUrl !== '#' && ogImageFailed && (
                  <div className="border-b border-dashed border-[#e3e3e3] bg-[#f0f4f9] px-3 py-3 text-center text-[11px] text-[#444746]">
                    Image preview unavailable
                  </div>
                )}
                <div className="px-3 py-2.5">
                  <p className="truncate text-[11px] text-[#444746]">
                    {project.meta.canonicalUrl.trim() || 'your-site.com'}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold leading-snug text-[#0b57d0]">
                    {embedTitle}
                  </p>
                  {embedDesc && (
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#444746]">
                      {embedDesc}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Social / Open Graph */}
            <div className="space-y-3 rounded-2xl border border-[#e3e3e3] bg-white p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                Social / Open Graph
              </p>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">
                  Preview Title
                </span>
                <input
                  type="text"
                  placeholder={project.meta.title || 'Falls back to Page Title'}
                  value={project.meta.ogTitle}
                  onChange={(e) => updateMeta({ ogTitle: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">
                  Preview Description
                </span>
                <textarea
                  rows={2}
                  placeholder="Falls back to Meta Description"
                  value={project.meta.ogDescription}
                  onChange={(e) => updateMeta({ ogDescription: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">
                  Preview Image URL
                </span>
                <input
                  type="text"
                  placeholder="https://example.com/og-banner.png"
                  value={project.meta.ogImage}
                  onChange={(e) => updateMeta({ ogImage: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#444746]">
                  Canonical URL
                </span>
                <input
                  type="text"
                  placeholder="https://example.com/"
                  value={project.meta.canonicalUrl}
                  onChange={(e) => updateMeta({ canonicalUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <ColorTokenField
                label="Link Accent Color"
                value={project.meta.themeColor}
                onChange={(themeColor) => updateMeta({ themeColor })}
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
