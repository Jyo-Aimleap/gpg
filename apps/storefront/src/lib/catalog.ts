import {
  PRODUCTS,
  TAG_LABELS,
  type Product,
  type ProductVariant,
  type SpecialityBadge,
} from '../data/products';
import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_KEY, medusa } from './medusa';

export interface CatalogCategory {
  slug: string;
  name: string;
}

export interface CatalogTag {
  slug: string;
  label: string;
}

const DEFAULT_CARD_BGS = ['#e05336', '#1f6b3a', '#6ab439'];

let catalogPromise: Promise<Product[]> | null = null;

function formatTagLabel(slug: string): string {
  if (TAG_LABELS[slug]) return TAG_LABELS[slug];
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function parseSpecialities(raw: unknown): SpecialityBadge[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is SpecialityBadge =>
        Boolean(item && typeof item === 'object' && 'label' in item && 'icon' in item)
    )
    .map((item) => ({
      label: String(item.label),
      icon: item.icon,
    }));
}

function parseHighlights(raw: unknown, fallbackDesc: string): string[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((item) => String(item));
  }
  return fallbackDesc ? [fallbackDesc] : ['100% pure single-origin Malabar spice'];
}

function mapMedusaProduct(raw: any, index: number): Product {
  const meta = (raw.metadata || {}) as Record<string, unknown>;
  const fallback = PRODUCTS.find((p) => p.slug === raw.handle);

  const variants: ProductVariant[] = (raw.variants || []).map((v: any) => ({
    id: v.id,
    title: v.title || '55g Jar',
    sku: v.sku || undefined,
    price: Number(
      v.calculated_price?.calculated_amount ??
        v.prices?.find((p: any) => p.currency_code === 'inr')?.amount ??
        fallback?.price ??
        0
    ),
  }));

  const defaultVariant = variants[0];
  const price = defaultVariant?.price || fallback?.price || 0;
  const originalPrice = Number(meta.original_price_inr ?? fallback?.originalPrice ?? price);
  const discountPct =
    originalPrice > price && originalPrice > 0
      ? `-${Math.round(((originalPrice - price) / originalPrice) * 100)}%`
      : '';
  const discountBadge = String(meta.discount_badge ?? fallback?.discountBadge ?? discountPct);

  const primaryCategory = raw.categories?.[0];
  const categorySlug =
    primaryCategory?.handle || fallback?.categorySlug || 'spice-powders';
  const categoryName =
    primaryCategory?.name || fallback?.categoryName || 'Spice Powders';

  const tags: string[] =
    Array.isArray(raw.tags) && raw.tags.length > 0
      ? raw.tags.map((t: any) => String(t.value)).filter(Boolean)
      : fallback?.tags || [];

  const image =
    raw.thumbnail || raw.images?.[0]?.url || fallback?.image || '/images/jars/nutmeg.webp';

  const accentImage = String(
    meta.accent_image ?? fallback?.accentImage ?? '/images/spices/nutmeg.webp'
  );

  const specialities = parseSpecialities(meta.specialities);

  return {
    id: raw.id,
    variantId: defaultVariant?.id,
    variants,
    slug: raw.handle,
    name: raw.title,
    price,
    originalPrice,
    discountBadge,
    image,
    categorySlug,
    categoryName,
    tags,
    shortDescription: raw.description || fallback?.shortDescription || '',
    highlights: parseHighlights(meta.highlights, raw.description || ''),
    weight: String(meta.weight ?? defaultVariant?.title ?? fallback?.weight ?? '55g Jar'),
    benefitTag: String(meta.benefit_tag ?? fallback?.benefitTag ?? '+ 100% pure malabar'),
    cardBg: String(
      meta.card_bg ?? fallback?.cardBg ?? DEFAULT_CARD_BGS[index % DEFAULT_CARD_BGS.length]
    ),
    ratingCount: String(meta.rating_count ?? fallback?.ratingCount ?? '4.9'),
    accentImage,
    specialities: specialities.length > 0 ? specialities : fallback?.specialities || [],
  };
}

async function fetchCatalogFromMedusa(): Promise<Product[]> {
  if (!MEDUSA_PUBLISHABLE_KEY) {
    console.warn(
      '[catalog] PUBLIC_MEDUSA_PUBLISHABLE_KEY is not set; falling back to static PRODUCTS.'
    );
    return PRODUCTS;
  }

  try {
    const { regions } = await medusa.store.region.list();
    const inrRegion =
      regions?.find((r: any) => r.currency_code?.toLowerCase() === 'inr') ||
      regions?.[0];

    const res = await medusa.store.product.list({
      ...(inrRegion ? { region_id: inrRegion.id } : {}),
      limit: 100,
      fields: '+variants.calculated_price,+categories,+tags,+metadata,+images',
    } as any);

    const rawProducts = res.products || [];
    if (rawProducts.length === 0) {
      console.warn(
        `[catalog] Medusa (${MEDUSA_BACKEND_URL}) returned 0 products; falling back to static PRODUCTS.`
      );
      return PRODUCTS;
    }

    return rawProducts.map(mapMedusaProduct);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(
      `[catalog] Could not fetch products from Medusa (${MEDUSA_BACKEND_URL}): ${msg}. Falling back to static PRODUCTS.`
    );
    return PRODUCTS;
  }
}

/**
 * Returns the storefront product catalog from Medusa (cached once per static build),
 * falling back to static PRODUCTS if the backend is unavailable.
 */
export async function getCatalogProducts(): Promise<Product[]> {
  if (import.meta.env.DEV) {
    return fetchCatalogFromMedusa();
  }
  if (!catalogPromise) {
    catalogPromise = fetchCatalogFromMedusa();
  }
  return catalogPromise;
}

export async function getCatalogCategories(): Promise<CatalogCategory[]> {
  const products = await getCatalogProducts();
  const bySlug = new Map<string, string>();
  for (const p of products) {
    if (p.categorySlug && !bySlug.has(p.categorySlug)) {
      bySlug.set(p.categorySlug, p.categoryName || p.categorySlug);
    }
  }
  return Array.from(bySlug.entries()).map(([slug, name]) => ({ slug, name }));
}

export async function getCatalogTags(): Promise<CatalogTag[]> {
  const products = await getCatalogProducts();
  const seen = new Set<string>();
  for (const p of products) {
    for (const tag of p.tags) {
      seen.add(tag);
    }
  }
  return Array.from(seen).map((slug) => ({
    slug,
    label: formatTagLabel(slug),
  }));
}

export { formatTagLabel };
