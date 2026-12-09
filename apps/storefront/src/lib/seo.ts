import type { Product } from '../data/products';
import type { FaqItem } from '../data/faqs';
import { SITE_SEO } from '../data/seo';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function toAbsoluteUrl(pathOrUrl: string, site?: URL | string): string {
  const base = site ? String(site) : SITE_SEO.siteUrl;
  return new URL(pathOrUrl, base).toString();
}

export function buildOrganizationSchema(site?: URL | string) {
  const org = SITE_SEO.organization;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: org.name,
    url: toAbsoluteUrl('/', site),
    logo: toAbsoluteUrl(org.logo, site),
    description: SITE_SEO.defaultDescription,
    foundingDate: org.foundingDate,
    address: {
      '@type': 'PostalAddress',
      addressRegion: org.addressRegion,
      addressCountry: org.addressCountry,
    },
    areaServed: org.areaServed,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: org.telephone,
      email: org.email,
      contactType: 'customer service',
    },
  };
}

export function buildWebsiteSchema(site?: URL | string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_SEO.siteName,
    url: toAbsoluteUrl('/', site),
    description: SITE_SEO.defaultDescription,
    inLanguage: 'en-IN',
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[], site?: URL | string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path, site),
    })),
  };
}

function parseGrams(weight: string): number | undefined {
  const match = weight.match(/(\d+(?:\.\d+)?)\s*g/i);
  return match ? Number(match[1]) : undefined;
}

export function buildProductSchema(product: Product, site?: URL | string) {
  const grams = parseGrams(product.weight);
  const merchant = SITE_SEO.merchant;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    sku: product.id,
    name: product.name,
    image: toAbsoluteUrl(product.image, site),
    description: product.shortDescription,
    category: product.categoryName,
    countryOfOrigin: {
      '@type': 'Country',
      name: 'India',
    },
    ...(grams
      ? {
          weight: {
            '@type': 'QuantitativeValue',
            value: grams,
            unitCode: 'GRM',
          },
        }
      : {}),
    brand: {
      '@type': 'Brand',
      name: SITE_SEO.siteName,
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: merchant.currency,
      price: product.price,
      itemCondition: 'https://schema.org/NewCondition',
      availability: 'https://schema.org/InStock',
      url: toAbsoluteUrl(`/product/${product.slug}/`, site),
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: merchant.country,
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: merchant.handlingDaysMin,
            maxValue: merchant.handlingDaysMax,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: merchant.transitDaysMin,
            maxValue: merchant.transitDaysMax,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: merchant.country,
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnLink: toAbsoluteUrl(merchant.returnPolicyUrl, site),
      },
    },
  };
}

export function buildCollectionSchema(
  opts: {
    name: string;
    description: string;
    path: string;
    products: Product[];
  },
  site?: URL | string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: toAbsoluteUrl(opts.path, site),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.products.length,
      itemListElement: opts.products.map((product, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: toAbsoluteUrl(`/product/${product.slug}/`, site),
        name: product.name,
      })),
    },
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildWebPageSchema(
  opts: {
    type?: 'WebPage' | 'AboutPage' | 'ContactPage';
    name: string;
    description: string;
    path: string;
  },
  site?: URL | string
) {
  return {
    '@context': 'https://schema.org',
    '@type': opts.type ?? 'WebPage',
    name: opts.name,
    description: opts.description,
    url: toAbsoluteUrl(opts.path, site),
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_SEO.siteName,
      url: toAbsoluteUrl('/', site),
    },
  };
}
