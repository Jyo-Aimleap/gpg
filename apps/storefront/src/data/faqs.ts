export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: 'Are your spice powders really 100% pure?',
    answer:
      'Yes. Each jar contains only the single spice on the label — no fillers, colours, anti-caking agents or preservatives.',
  },
  {
    question: 'Where do your spices come from?',
    answer:
      'From our family farm and trusted growers in the Malabar region of Kerala, a region famous for nutmeg, cardamom and pepper for centuries.',
  },
  {
    question: 'How should I store the powder?',
    answer:
      'Close the lid tightly after use and keep the jar in a cool, dry place away from direct sunlight to preserve aroma.',
  },
  {
    question: 'How long does delivery take?',
    answer:
      'Orders are packed fresh and dispatched within 1–3 business days across India. See our Shipping & Delivery Policy for full details.',
  },
  {
    question: 'Can I return or cancel an order?',
    answer:
      'Please read our Refund & Cancellation Policy, or message us on WhatsApp and we will help.',
  },
];
