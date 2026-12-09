export interface PageSeoConfig {
  title: string;
  description: string;
  ogImage?: string;
  ogType?: 'website' | 'product';
  noindex?: boolean;
}

export const SITE_SEO = {
  siteName: "My Grandpa's Garden",
  siteUrl: 'https://mygrandpasgarden.com',
  defaultTitle: "My Grandpa's Garden – Hand-milled Malabar spices from Kerala",
  defaultDescription:
    'Hand-milled Malabar spices from our family farm in Kerala. Nutmeg, cardamom and black pepper — 100% pure, nothing added, since 1954.',
  defaultOgImage: '/images/media/gg-hero-sq-poster.jpg',
  locale: 'en_IN',
  themeColor: '#173f27',
  organization: {
    name: "My Grandpa's Garden",
    url: 'https://mygrandpasgarden.com',
    logo: '/images/media/cropped-ChatGPT-Image-Sep-2-2026-11_56_45-PM-600x200.webp',
    foundingDate: '1954',
    telephone: '+91-99956-55165',
    email: 'hello@mygrandpasgarden.com',
    addressRegion: 'Kerala',
    addressCountry: 'IN',
    areaServed: 'IN',
  },
  merchant: {
    currency: 'INR',
    country: 'IN',
    handlingDaysMin: 1,
    handlingDaysMax: 3,
    transitDaysMin: 2,
    transitDaysMax: 7,
    returnPolicyUrl: '/refund-cancellation-policy/',
    googleProductCategory:
      'Food, Beverages & Tobacco > Food Items > Seasonings & Spices > Herbs & Spices',
  },
} as const;

export const PAGE_SEO = {
  home: {
    title: SITE_SEO.defaultTitle,
    description: SITE_SEO.defaultDescription,
    ogImage: SITE_SEO.defaultOgImage,
  },
  shop: {
    title: "Shop All Spices – My Grandpa's Garden",
    description:
      'Shop small-batch, hand-milled Malabar spices from Kerala. Pure nutmeg, cardamom and black pepper powders with zero fillers or additives.',
  },
  about: {
    title: "Our Story – My Grandpa's Garden",
    description:
      'Discover the 70-year family heritage behind My Grandpa’s Garden — cultivating and hand-milling single-origin Malabar spices in Kerala since 1954.',
    ogImage: '/images/media/WhatsApp-Image-2026-09-21-at-1.57.37-PM-768x1365.webp',
  },
  ourFarm: {
    title: "Our Farm in Malabar – My Grandpa's Garden",
    description:
      'Explore our shaded family spice grove in Malabar, Kerala. Learn how our nutmeg, cardamom and black pepper are grown, harvested by hand and slow-dried.',
    ogImage: '/images/media/WhatsApp-Image-2026-09-21-at-1.57.38-PM-1-768x1365.webp',
  },
  contact: {
    title: "Contact Us – My Grandpa's Garden",
    description:
      'Get in touch with My Grandpa’s Garden for spice orders, wholesale enquiries or harvest updates. Reach us by email, phone or WhatsApp.',
  },
  cart: {
    title: "Your Cart – My Grandpa's Garden",
    description: 'Review your selected Malabar spice jars before proceeding to checkout.',
    noindex: true,
  },
  checkout: {
    title: "Fast Checkout – My Grandpa's Garden",
    description: 'Complete your My Grandpa’s Garden spice order in under 60 seconds.',
    noindex: true,
  },
  myAccount: {
    title: "My Account – My Grandpa's Garden",
    description: 'Sign in to view your orders, saved addresses and account details.',
    noindex: true,
  },
  authCallback: {
    title: "Signing in with Google – My Grandpa's Garden",
    description: 'Completing Google authentication for My Grandpa’s Garden.',
    noindex: true,
  },
  privacyPolicy: {
    title: "Privacy Policy – My Grandpa's Garden",
    description:
      'Read how My Grandpa’s Garden collects, uses and protects your personal information when shopping for Malabar spices.',
  },
  refundPolicy: {
    title: "Refund & Cancellation Policy – My Grandpa's Garden",
    description:
      'Learn about order cancellations, damaged or incorrect items, and refund timelines at My Grandpa’s Garden.',
  },
  shippingPolicy: {
    title: "Shipping & Delivery Policy – My Grandpa's Garden",
    description:
      'Find dispatch times and estimated delivery windows across Kerala and India for My Grandpa’s Garden spice orders.',
  },
  termsConditions: {
    title: "Terms & Conditions – My Grandpa's Garden",
    description:
      'Review the terms and conditions governing website use, pricing and spice orders at My Grandpa’s Garden.',
  },
} satisfies Record<string, PageSeoConfig>;

const CATEGORY_SEO_OVERRIDES: Record<string, PageSeoConfig> = {
  'spice-powders': {
    title: "Spice Powders – My Grandpa's Garden",
    description:
      'Browse 100% pure, hand-milled Malabar spice powders from Kerala — nutmeg, cardamom and black pepper packed fresh in glass jars.',
  },
};

export function getCategorySeo(slug: string, name: string): PageSeoConfig {
  return (
    CATEGORY_SEO_OVERRIDES[slug] ?? {
      title: `${name} – My Grandpa's Garden`,
      description: `Shop pure ${name.toLowerCase()} hand-milled in small batches from our family farm in Malabar, Kerala.`,
    }
  );
}

export function getTagSeo(label: string): PageSeoConfig {
  return {
    title: `${label} – My Grandpa's Garden`,
    description: `Explore ${label.toLowerCase()} spices — 100% pure, single-origin Malabar harvests from our Kerala family farm since 1954.`,
  };
}
