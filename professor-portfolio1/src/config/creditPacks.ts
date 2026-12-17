export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  priceInr: number;
  badge?: string;
  popular?: boolean;
  defaultSelected?: boolean;
  description: string;
}

export const CREDITS_PER_CONNECTION = 10;
export const CUSTOM_CREDIT_RATE_INR = 3.9; // Starter pack rate: ₹3.90 per credit
export const CUSTOM_MIN_INR = 39;
export const CUSTOM_MAX_INR = 5000;

export const CREDIT_PACKS: CreditPackage[] = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 10,
    priceInr: 39,
    description: 'Perfect for trying out your first connection.'
  },
  {
    id: 'popular',
    name: 'Popular Pack',
    credits: 30,
    priceInr: 99,
    badge: 'MOST POPULAR',
    popular: true,
    defaultSelected: true,
    description: 'Ideal for active faculty and researcher collaborations.'
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    credits: 100,
    priceInr: 299,
    badge: 'BEST VALUE',
    description: 'Best for frequent outreach and heavy users.'
  }
];

export const DEFAULT_PACK_ID =
  CREDIT_PACKS.find((p) => p.defaultSelected)?.id || CREDIT_PACKS[1].id;

export const BASELINE_RATE_INR = CREDIT_PACKS[0].priceInr / CREDIT_PACKS[0].credits;

export function getPerCreditRate(pack: CreditPackage): number {
  return pack.priceInr / pack.credits;
}

export function getSavingsPercent(pack: CreditPackage): number {
  const rate = getPerCreditRate(pack);
  if (rate >= BASELINE_RATE_INR) return 0;
  return Math.round(((BASELINE_RATE_INR - rate) / BASELINE_RATE_INR) * 100);
}

export function getConnectionRequestsCount(credits: number): number {
  return Math.floor(credits / CREDITS_PER_CONNECTION);
}

export function calculateGstBreakdown(totalInr: number): {
  subtotal: number;
  gst: number;
  total: number;
} {
  const subtotal = Math.round((totalInr / 1.18) * 100) / 100;
  const gst = Math.round((totalInr - subtotal) * 100) / 100;
  return { subtotal, gst, total: totalInr };
}

export function findCreditPackById(packId: string): CreditPackage | undefined {
  return CREDIT_PACKS.find((p) => p.id === packId);
}
