// Centralized Pricing Constants & Helpers for CROVO SPACE
// Canonical unified pricing: Single Term = 49 EGP, Full Platform (2 terms) = 99 EGP, Bundle (2 platforms) = 199 EGP.

export const SINGLE_TERM_PRICE = 49;
export const FULL_PLATFORM_PRICE = 99;
export const BUNDLE_PLATFORMS_PRICE = 199;

export interface PricingConfigDefaults {
  qureoOldPrice: number;
  qureoOfferPrice: number;
  finOldPrice: number;
  finOfferPrice: number;
  bundleOldPrice: number;
  bundleOfferPrice: number;
  singleTermPrice: number;
  fullPlatformPrice: number;
  bundlePrice: number;
  offerDurationHours: number;
  offerEndsAt: string;
  afterOfferMode: 'regular_price' | 'extended_offer';
  offerActive: boolean;
}

export const DEFAULT_PRICING_CONFIG: PricingConfigDefaults = {
  qureoOldPrice: FULL_PLATFORM_PRICE,
  qureoOfferPrice: FULL_PLATFORM_PRICE,
  finOldPrice: FULL_PLATFORM_PRICE,
  finOfferPrice: FULL_PLATFORM_PRICE,
  bundleOldPrice: BUNDLE_PLATFORMS_PRICE,
  bundleOfferPrice: BUNDLE_PLATFORMS_PRICE,
  singleTermPrice: SINGLE_TERM_PRICE,
  fullPlatformPrice: FULL_PLATFORM_PRICE,
  bundlePrice: BUNDLE_PLATFORMS_PRICE,
  offerDurationHours: 48,
  offerEndsAt: new Date(Date.now() - 3600_000).toISOString(), // Expired offer state / canonical pricing
  afterOfferMode: 'regular_price',
  offerActive: false,
};

export function getPricingLabel(type: 'single' | 'full' | 'bundle'): { title: string; price: number } {
  switch (type) {
    case 'single':
      return { title: 'حل ترم واحد', price: SINGLE_TERM_PRICE };
    case 'full':
      return { title: 'حل المنصة بالكامل (ترمين)', price: FULL_PLATFORM_PRICE };
    case 'bundle':
      return { title: 'حل المنصتين معاً', price: BUNDLE_PLATFORMS_PRICE };
  }
}
