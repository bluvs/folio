export type AnimationType =
  | 'none'
  | 'fade-up'
  | 'blur-in'
  | 'text-reveal'
  | 'scale-in'
  | 'slide-left'
  | 'slide-right';

export type EasingType =
  | 'ease-out'
  | 'cubic-bezier(0.16, 1, 0.3, 1)'
  | 'cubic-bezier(0.22, 1, 0.36, 1)';

export interface AnimationConfig {
  type: AnimationType;
  durationMs: number;
  delayMs: number;
  easing: EasingType;
  triggerOnce: boolean;
}

export interface SectionStyle {
  padding: 'compact' | 'normal' | 'spacious';
  align: 'left' | 'center';
  surface: 'default' | 'surface' | 'accent';
}

export type ThemePreset =
  | 'clean-light'
  | 'dark-minimal'
  | 'editorial'
  | 'swiss-mono'
  | 'midnight'
  | 'warm-paper'
  | 'custom';

export type SurfaceStyle = 'solid' | 'liquid-glass' | 'smoked-glass';

export type BgPattern =
  | 'none'
  | 'dots'
  | 'grid'
  | 'ambient-glow'
  | 'fluted-beams'
  | 'aurora-motion';

export type ButtonStyle = 'accent' | 'contrast' | 'outline';

export interface DesignTokens {
  theme: ThemePreset;
  surfaceStyle: SurfaceStyle;
  bgPattern: BgPattern;
  buttonStyle?: ButtonStyle;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  fontHeading: string;
  fontBody: string;
  borderRadius: number;
}

export type SectionType =
  | 'navbar'
  | 'hero'
  | 'marquee'
  | 'bento-grid'
  | 'sticky-showcase'
  | 'pricing'
  | 'cta'
  | 'footer';

export interface NavLink {
  id: string;
  label: string;
  href: string;
}

export interface NavbarContent {
  brand: string;
  logoUrl?: string;
  links: NavLink[];
  ctaLabel: string;
  ctaUrl: string;
  ctaVariant?: 'accent' | 'outline';
}

export interface HeroContent {
  eyebrow: string;
  badgeTag?: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  secondaryCtaLabel: string;
  secondaryCtaUrl: string;
  layout: 'centered' | 'split';
  imageUrl?: string;
  imageAlt?: string;
}

export interface MarqueeContent {
  label: string;
  items: string[];
  speed: 'slow' | 'normal' | 'fast';
}

export interface BentoItem {
  id: string;
  title: string;
  description: string;
  badge?: string;
  imageUrl?: string;
  span: 1 | 2;
}

export interface BentoGridContent {
  eyebrow: string;
  heading: string;
  subheading: string;
  items: BentoItem[];
}

export interface ShowcaseStep {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface StickyShowcaseContent {
  heading: string;
  subheading: string;
  imageUrl?: string;
  steps: ShowcaseStep[];
}

export interface PricingTier {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaUrl?: string;
  highlighted?: boolean;
}

export interface PricingContent {
  heading: string;
  subheading: string;
  tiers: PricingTier[];
}

export interface CtaContent {
  heading: string;
  subheading: string;
  buttonLabel: string;
  buttonUrl: string;
  secondaryNote?: string;
}

export interface FooterContent {
  brand: string;
  tagline: string;
  copyright: string;
  links: NavLink[];
}

export interface BaseSection<TType extends SectionType, TContent> {
  id: string;
  type: TType;
  label: string;
  visible: boolean;
  style: SectionStyle;
  animation: AnimationConfig;
  content: TContent;
}

export type NavbarSectionData = BaseSection<'navbar', NavbarContent>;
export type HeroSectionData = BaseSection<'hero', HeroContent>;
export type MarqueeSectionData = BaseSection<'marquee', MarqueeContent>;
export type BentoGridSectionData = BaseSection<'bento-grid', BentoGridContent>;
export type StickyShowcaseSectionData = BaseSection<
  'sticky-showcase',
  StickyShowcaseContent
>;
export type PricingSectionData = BaseSection<'pricing', PricingContent>;
export type CtaSectionData = BaseSection<'cta', CtaContent>;
export type FooterSectionData = BaseSection<'footer', FooterContent>;

export type SectionData =
  | NavbarSectionData
  | HeroSectionData
  | MarqueeSectionData
  | BentoGridSectionData
  | StickyShowcaseSectionData
  | PricingSectionData
  | CtaSectionData
  | FooterSectionData;

export interface SiteMeta {
  title: string;
  description: string;
  lang: string;
  favicon: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  themeColor: string;
  canonicalUrl: string;
}

export interface SiteProject {
  id: string;
  name: string;
  updatedAt: number;
  meta: SiteMeta;
  tokens: DesignTokens;
  sections: SectionData[];
}
