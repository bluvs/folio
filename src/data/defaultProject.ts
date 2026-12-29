import type {
  SectionData,
  SectionStyle,
  SectionType,
  SiteMeta,
  SiteProject,
} from '../types/builder';

export const DEFAULT_SITE_META: SiteMeta = {
  title: 'Studio North — Product Launch',
  description:
    'Ship fast, accessible landing pages with refined scroll choreography and zero runtime bloat.',
  lang: 'en',
  favicon: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  themeColor: '#0b57d0',
  canonicalUrl: '',
};

export const DEFAULT_SECTION_STYLE: SectionStyle = {
  padding: 'normal',
  align: 'center',
  surface: 'default',
};

export interface SectionCatalogItem {
  type: SectionType;
  label: string;
  description: string;
}

export const SECTION_CATALOG: SectionCatalogItem[] = [
  { type: 'navbar', label: 'Navbar', description: 'Brand wordmark, links, and CTA' },
  { type: 'hero', label: 'Hero', description: 'Headline, subcopy, and actions' },
  { type: 'marquee', label: 'Marquee', description: 'Infinite scrolling logo/tag strip' },
  { type: 'bento-grid', label: 'Bento Grid', description: 'Asymmetric feature card grid' },
  { type: 'sticky-showcase', label: 'Sticky Showcase', description: 'Split sticky intro with steps' },
  { type: 'pricing', label: 'Pricing', description: 'Clean multi-tier plan cards' },
  { type: 'cta', label: 'Call to Action', description: 'Focused conversion banner' },
  { type: 'footer', label: 'Footer', description: 'Brand summary and legal links' },
];

export function createStarterProject(): SiteProject {
  return {
    id: 'folio-starter-001',
    name: 'Studio North — Product Launch',
    updatedAt: Date.now(),
    meta: { ...DEFAULT_SITE_META },
    tokens: {
      theme: 'clean-light',
      surfaceStyle: 'solid',
      bgPattern: 'none',
      buttonStyle: 'accent',
      bgColor: '#ffffff',
      surfaceColor: '#f8f9fa',
      textColor: '#1f1f1f',
      mutedColor: '#444746',
      accentColor: '#0b57d0',
      fontHeading: 'Inter, system-ui, sans-serif',
      fontBody: 'Inter, system-ui, sans-serif',
      borderRadius: 24,
    },
    sections: [
      {
        id: 'sec-hero-1',
        type: 'hero',
        label: 'Hero',
        visible: true,
        style: { padding: 'spacious', align: 'center', surface: 'default' },
        animation: {
          type: 'fade-up',
          durationMs: 700,
          delayMs: 0,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          triggerOnce: true,
        },
        content: {
          eyebrow: 'Introducing Version 2.0',
          headline: 'Clarity meets motion for modern product teams',
          subheadline:
            'Ship fast, accessible landing pages with refined scroll choreography and zero runtime bloat. Designed to export as clean, portable HTML, CSS, and JavaScript.',
          primaryCtaLabel: 'Get Early Access',
          primaryCtaUrl: '#get-started',
          secondaryCtaLabel: 'Explore Features',
          secondaryCtaUrl: '#features',
          layout: 'centered',
        },
      },
      {
        id: 'sec-bento-1',
        type: 'bento-grid',
        label: 'Bento Grid',
        visible: true,
        style: { padding: 'normal', align: 'center', surface: 'default' },
        animation: {
          type: 'scale-in',
          durationMs: 650,
          delayMs: 100,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          triggerOnce: true,
        },
        content: {
          eyebrow: 'Capabilities',
          heading: 'Everything you need, nothing you do not',
          subheading:
            'Structured design tokens and hardware-accelerated transitions work together out of the box.',
          items: [
            {
              id: 'bento-1',
              badge: 'Motion',
              title: 'Precision Scroll Choreography',
              description:
                'Configure fade, blur, slide, and reveal timing per section using CSS custom properties and IntersectionObserver.',
              span: 2,
            },
            {
              id: 'bento-2',
              badge: 'System',
              title: 'Unified Design Tokens',
              description:
                'Adjust surface polarity, accent hue, font pairing, and corner radius globally in one calm inspector.',
              span: 1,
            },
            {
              id: 'bento-3',
              badge: 'Output',
              title: 'Zero-Bloat Export',
              description:
                'Download a self-contained static bundle ready for any host, with no framework lock-in.',
              span: 1,
            },
            {
              id: 'bento-4',
              badge: 'Accessibility',
              title: 'Reduced Motion Ready',
              description:
                'Every exported page respects prefers-reduced-motion automatically so content stays legible for everyone.',
              span: 2,
            },
          ],
        },
      },
      {
        id: 'sec-cta-1',
        type: 'cta',
        label: 'Call to Action',
        visible: true,
        style: { padding: 'normal', align: 'center', surface: 'default' },
        animation: {
          type: 'blur-in',
          durationMs: 600,
          delayMs: 80,
          easing: 'ease-out',
          triggerOnce: true,
        },
        content: {
          heading: 'Ready to publish something enduring?',
          subheading:
            'Start with a clean layout, tune every transition, and export production-ready code in seconds.',
          buttonLabel: 'Start Your Project',
          buttonUrl: 'mailto:hello@example.com',
          secondaryNote: 'No account required. Works entirely in your browser.',
        },
      },
    ],
  };
}

export function createSectionId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createSectionTemplate(type: SectionType): SectionData {
  const uid = createSectionId(type);

  switch (type) {
    case 'navbar':
      return {
        id: uid,
        type: 'navbar',
        label: 'Navbar',
        visible: true,
        style: { padding: 'compact', align: 'left', surface: 'default' },
        animation: {
          type: 'none',
          durationMs: 400,
          delayMs: 0,
          easing: 'ease-out',
          triggerOnce: true,
        },
        content: {
          brand: 'Studio North',
          links: [
            { id: `${uid}-l1`, label: 'Features', href: '#features' },
            { id: `${uid}-l2`, label: 'Showcase', href: '#showcase' },
            { id: `${uid}-l3`, label: 'Pricing', href: '#pricing' },
          ],
          ctaLabel: 'Get Started',
          ctaUrl: '#cta',
        },
      };

    case 'hero':
      return {
        id: uid,
        type: 'hero',
        label: 'Hero',
        visible: true,
        style: { padding: 'spacious', align: 'center', surface: 'default' },
        animation: {
          type: 'fade-up',
          durationMs: 700,
          delayMs: 0,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          triggerOnce: true,
        },
        content: {
          eyebrow: 'New Release',
          headline: 'Build websites with quiet confidence',
          subheadline:
            'A focused headline and clear action to guide visitors into your product story.',
          primaryCtaLabel: 'Get Started',
          primaryCtaUrl: '#start',
          secondaryCtaLabel: 'Learn More',
          secondaryCtaUrl: '#learn',
          layout: 'centered',
        },
      };

    case 'marquee':
      return {
        id: uid,
        type: 'marquee',
        label: 'Marquee',
        visible: true,
        style: { padding: 'compact', align: 'center', surface: 'surface' },
        animation: {
          type: 'fade-up',
          durationMs: 550,
          delayMs: 0,
          easing: 'ease-out',
          triggerOnce: true,
        },
        content: {
          label: 'Trusted by thoughtful product teams',
          items: [
            'Linearly',
            'Northstar',
            'Craftwork',
            'Meridian',
            'Aperture',
            'Kinetix',
          ],
          speed: 'normal',
        },
      };

    case 'bento-grid':
      return {
        id: uid,
        type: 'bento-grid',
        label: 'Bento Grid',
        visible: true,
        style: { padding: 'normal', align: 'center', surface: 'default' },
        animation: {
          type: 'scale-in',
          durationMs: 650,
          delayMs: 80,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          triggerOnce: true,
        },
        content: {
          eyebrow: 'Highlights',
          heading: 'Designed for clarity and speed',
          subheading: 'Organize key capabilities in a balanced grid layout.',
          items: [
            {
              id: `${uid}-item-1`,
              badge: 'Fast',
              title: 'Instant First Paint',
              description: 'Clean HTML and minimal CSS keep load times effortlessly low.',
              span: 1,
            },
            {
              id: `${uid}-item-2`,
              badge: 'Flexible',
              title: 'Composable Blocks',
              description:
                'Reorder, refine, and toggle sections without touching a build pipeline.',
              span: 2,
            },
          ],
        },
      };

    case 'sticky-showcase':
      return {
        id: uid,
        type: 'sticky-showcase',
        label: 'Sticky Showcase',
        visible: true,
        style: { padding: 'normal', align: 'left', surface: 'default' },
        animation: {
          type: 'fade-up',
          durationMs: 650,
          delayMs: 0,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          triggerOnce: true,
        },
        content: {
          heading: 'From concept to shipped site in three steps',
          subheading:
            'A streamlined visual workflow that keeps design tokens, copy, and motion in sync.',
          steps: [
            {
              id: `${uid}-s1`,
              number: '01',
              title: 'Compose your layout',
              description: 'Drop in sections for your hero, features, pricing, and CTA.',
            },
            {
              id: `${uid}-s2`,
              number: '02',
              title: 'Tune tokens & motion',
              description: 'Pick a curated theme preset and refine per-section transitions.',
            },
            {
              id: `${uid}-s3`,
              number: '03',
              title: 'Export clean code',
              description: 'Ship a lightweight static bundle with zero framework lock-in.',
            },
          ],
        },
      };

    case 'pricing':
      return {
        id: uid,
        type: 'pricing',
        label: 'Pricing',
        visible: true,
        style: { padding: 'normal', align: 'center', surface: 'default' },
        animation: {
          type: 'fade-up',
          durationMs: 650,
          delayMs: 60,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          triggerOnce: true,
        },
        content: {
          heading: 'Simple, transparent pricing',
          subheading: 'Start free and scale only when your team grows.',
          tiers: [
            {
              id: `${uid}-t1`,
              name: 'Starter',
              price: '$0',
              period: '/mo',
              description: 'For personal launches and lightweight landing pages.',
              features: [
                'All 8 responsive sections',
                'Clean HTML/CSS/JS export',
                'Reduced-motion support',
              ],
              ctaLabel: 'Start Free',
              ctaUrl: '#start',
              highlighted: false,
            },
            {
              id: `${uid}-t2`,
              name: 'Studio',
              price: '$19',
              period: '/mo',
              description: 'For design teams shipping polished client sites.',
              features: [
                'Custom design token presets',
                'Advanced motion curves',
                'Priority email support',
              ],
              ctaLabel: 'Choose Studio',
              ctaUrl: '#studio',
              highlighted: true,
            },
          ],
        },
      };

    case 'cta':
      return {
        id: uid,
        type: 'cta',
        label: 'Call to Action',
        visible: true,
        style: { padding: 'normal', align: 'center', surface: 'default' },
        animation: {
          type: 'fade-up',
          durationMs: 600,
          delayMs: 0,
          easing: 'ease-out',
          triggerOnce: true,
        },
        content: {
          heading: 'Take the next step',
          subheading:
            'Invite readers to try your product, join a waitlist, or get in touch.',
          buttonLabel: 'Continue',
          buttonUrl: '#continue',
          secondaryNote: 'Free to explore and customize.',
        },
      };

    case 'footer':
      return {
        id: uid,
        type: 'footer',
        label: 'Footer',
        visible: true,
        style: { padding: 'compact', align: 'left', surface: 'surface' },
        animation: {
          type: 'none',
          durationMs: 400,
          delayMs: 0,
          easing: 'ease-out',
          triggerOnce: true,
        },
        content: {
          brand: 'Studio North',
          tagline: 'Crafted with clarity and minimal weight.',
          copyright: '© 2026 Studio North. All rights reserved.',
          links: [
            { id: `${uid}-f1`, label: 'Privacy', href: '#privacy' },
            { id: `${uid}-f2`, label: 'Terms', href: '#terms' },
            { id: `${uid}-f3`, label: 'Contact', href: 'mailto:hello@example.com' },
          ],
        },
      };
  }
}

export const DEFAULT_PROJECT: SiteProject = createStarterProject();
