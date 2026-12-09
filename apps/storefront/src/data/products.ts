export interface SpecialityBadge {
  label: string;
  icon: 'aroma' | 'moon' | 'bowl' | 'flame' | 'shield' | 'pan' | 'spark' | 'cup' | 'leaf';
}

export interface ProductVariant {
  id: string;
  title: string;
  sku?: string;
  price: number;
}

export interface Product {
  id: string;
  variantId?: string;
  variants?: ProductVariant[];
  slug: string;
  name: string;
  price: number;
  originalPrice: number;
  discountBadge: string;
  image: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  shortDescription: string;
  highlights: string[];
  weight: string;
  benefitTag: string;
  cardBg: string;
  ratingCount: string;
  accentImage: string;
  specialities: SpecialityBadge[];
}

export const PRODUCTS: Product[] = [
  {
    id: '108',
    slug: 'nutmeg-powder',
    name: 'Nutmeg Powder',
    price: 169,
    originalPrice: 210,
    discountBadge: '-20%',
    image: '/images/jars/nutmeg.webp',
    categorySlug: 'spice-powders',
    categoryName: 'Spice Powders',
    tags: [
      'ground-nutmeg',
      'jaathikka-podi',
      'kerala-spices',
      'malabar-nutmeg',
      'nutmeg-powder',
      'organic-spices',
      'pure-nutmeg',
    ],
    shortDescription:
      'Authentic Malabar nutmeg powder, traditionally hand-milled to preserve its natural aroma, warmth and rich flavour. Made from carefully selected nutmeg sourced from the certified Malabar region, with no additives or fillers.',
    highlights: [
      '100% pure single-origin Malabar nutmeg (Jaathikka Podi)',
      'Hand-selected, naturally dried, and small-batch milled',
      'No fillers, colours, anti-caking agents, or preservatives',
    ],
    weight: '55g Jar',
    benefitTag: '+ rich malabar aroma',
    cardBg: '#e05336',
    ratingCount: '4.9',
    accentImage: '/images/spices/nutmeg.webp',
    specialities: [
      { label: 'warm malabar aroma', icon: 'aroma' },
      { label: 'calming bedtime milk', icon: 'moon' },
      { label: 'payasam & baking', icon: 'bowl' },
    ],
  },
  {
    id: '109',
    slug: 'black-pepper-powder',
    name: 'Black Pepper Powder',
    price: 199,
    originalPrice: 250,
    discountBadge: '-20%',
    image: '/images/jars/pepper.webp',
    categorySlug: 'spice-powders',
    categoryName: 'Spice Powders',
    tags: ['malabar-black-pepper-powder', 'kerala-spices', 'organic-spices'],
    shortDescription:
      "Experience the bold aroma and natural warmth of authentic Malabar black pepper. Grandpa's Garden Black Pepper Powder is made from carefully selected peppercorns and finely ground to preserve its distinctive flavour, making it an essential spice for everyday cooking.",
    highlights: [
      'Single-origin Malabar peppercorns with rich piperine warmth',
      'Finely ground in small batches for maximum freshness',
      '100% pure — nothing added, ever',
    ],
    weight: '55g Jar',
    benefitTag: '+ bold piperine warmth',
    cardBg: '#1f6b3a',
    ratingCount: '4.9',
    accentImage: '/images/spices/pepper.webp',
    specialities: [
      { label: 'bold piperine heat', icon: 'flame' },
      { label: 'natural immunity', icon: 'shield' },
      { label: 'rasam & stir-fries', icon: 'pan' },
    ],
  },
  {
    id: '111',
    slug: 'cardamom-powder',
    name: 'Cardamom Powder',
    price: 199,
    originalPrice: 265,
    discountBadge: '-25%',
    image: '/images/jars/cardamom.webp',
    categorySlug: 'spice-powders',
    categoryName: 'Spice Powders',
    tags: ['kerala-spices', 'organic-spices'],
    shortDescription:
      "Experience the rich aroma and distinctive flavour of authentic Malabar cardamom. Grandpa's Garden Cardamom Powder is made from premium Kerala cardamom and is perfect for adding a naturally fragrant touch to your favourite dishes and beverages.",
    highlights: [
      'Aromatic green Kerala cardamom pods, freshly milled',
      'Ideal for chai, payasam, baking, and traditional curries',
      'Sealed tight to lock in essential oils',
    ],
    weight: '55g Jar',
    benefitTag: '+ fragrant green pods',
    cardBg: '#6ab439',
    ratingCount: '5.0',
    accentImage: '/images/spices/cardamom.webp',
    specialities: [
      { label: 'queen of spices', icon: 'spark' },
      { label: 'chai & filter coffee', icon: 'cup' },
      { label: 'fresh green pods', icon: 'leaf' },
    ],
  },
];

export const TAG_LABELS: Record<string, string> = {
  'ground-nutmeg': 'Ground Nutmeg',
  'jaathikka-podi': 'Jaathikka Podi',
  'kerala-spices': 'Kerala Spices',
  'malabar-black-pepper-powder': 'Malabar Black Pepper Powder',
  'malabar-nutmeg': 'Malabar Nutmeg',
  'nutmeg-powder': 'Nutmeg Powder',
  'organic-spices': 'Organic Spices',
  'pure-nutmeg': 'Pure Nutmeg',
};
