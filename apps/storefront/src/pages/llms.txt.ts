import type { APIRoute } from 'astro';
import { getCatalogProducts } from '../lib/catalog';
import { FAQS } from '../data/faqs';
import { SITE_SEO } from '../data/seo';
import { toAbsoluteUrl } from '../lib/seo';

export const GET: APIRoute = async ({ site }) => {
  const products = await getCatalogProducts();
  const productLines = products.map(
    (p) =>
      `- [${p.name} (${p.weight})](${toAbsoluteUrl(`/product/${p.slug}/`, site)}): ₹${p.price} INR (MRP ₹${p.originalPrice} INR) — ${p.shortDescription}`
  ).join('\n');

  const faqLines = FAQS.map((f) => `- **${f.question}** ${f.answer}`).join('\n');

  const content = `# ${SITE_SEO.siteName}

> ${SITE_SEO.defaultDescription}

## Overview
- Website: ${toAbsoluteUrl('/', site)}
- Origin: Malabar, ${SITE_SEO.organization.addressRegion}, India (since ${SITE_SEO.organization.foundingDate})
- Contact Email: ${SITE_SEO.organization.email}
- Phone / WhatsApp: ${SITE_SEO.organization.telephone}
- Currency: ${SITE_SEO.merchant.currency}
- Dispatch & Delivery: ${SITE_SEO.merchant.handlingDaysMin}–${SITE_SEO.merchant.handlingDaysMax} business days handling; ${SITE_SEO.merchant.transitDaysMin}–${SITE_SEO.merchant.transitDaysMax} business days delivery across India

## Products
${productLines}

## Key Pages
- [Shop All Spices](${toAbsoluteUrl('/shop/', site)})
- [Spice Powders](${toAbsoluteUrl('/product-category/spice-powders/', site)})
- [Our Story](${toAbsoluteUrl('/about/', site)})
- [Our Farm in Malabar](${toAbsoluteUrl('/our-farm/', site)})
- [Contact Us](${toAbsoluteUrl('/lets-keep-in-touch/', site)})
- [Shipping & Delivery Policy](${toAbsoluteUrl('/shipping-delivery-policy/', site)})
- [Refund & Cancellation Policy](${toAbsoluteUrl('/refund-cancellation-policy/', site)})
- [Privacy Policy](${toAbsoluteUrl('/privacy-policy/', site)})
- [Terms & Conditions](${toAbsoluteUrl('/terms-conditions/', site)})
- [Google Shopping Feed](${toAbsoluteUrl('/google-shopping-feed.xml', site)})

## Frequently Asked Questions
${faqLines}
`;

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
