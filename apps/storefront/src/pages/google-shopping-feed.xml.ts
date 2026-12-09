import type { APIRoute } from 'astro';
import { getCatalogProducts } from '../lib/catalog';
import { SITE_SEO } from '../data/seo';
import { toAbsoluteUrl } from '../lib/seo';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function parseShippingWeight(weight: string): string | undefined {
  const match = weight.match(/(\d+(?:\.\d+)?)\s*g/i);
  return match ? `${match[1]} g` : undefined;
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = toAbsoluteUrl('/', site);
  const { merchant, siteName, defaultDescription } = SITE_SEO;
  const products = await getCatalogProducts();

  const items = products.map((product) => {
    const link = toAbsoluteUrl(`/product/${product.slug}/`, site);
    const imageLink = toAbsoluteUrl(product.image, site);
    const shippingWeight = parseShippingWeight(product.weight);

    return `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(`${product.name} (${product.weight})`)}</g:title>
      <g:description>${escapeXml(product.shortDescription)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:availability>in_stock</g:availability>
      <g:price>${product.price.toFixed(2)} ${merchant.currency}</g:price>
      <g:brand>${escapeXml(siteName)}</g:brand>
      <g:condition>new</g:condition>
      <g:google_product_category>${escapeXml(merchant.googleProductCategory)}</g:google_product_category>
      <g:product_type>${escapeXml(product.categoryName)}</g:product_type>
      ${shippingWeight ? `<g:shipping_weight>${escapeXml(shippingWeight)}</g:shipping_weight>` : ''}
      <g:identifier_exists>false</g:identifier_exists>
    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(defaultDescription)}</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
