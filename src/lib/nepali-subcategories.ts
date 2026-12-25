export type NepaliSubCategoryKey =
  | 'dewani-faisla'
  | 'faujdari-faisla'
  | 'writ-faisla'
  | 'dewani'
  | 'faujdari'
  | 'writ';

export type NepaliSubCategoryParentType = 'NEPALI_MUKHYA_SAMACHAR' | 'NEPALI_NAJIRHARU';
export type NepaliSubCategoryRouteSlug = 'mukhya-faisla' | 'najirharu';

export interface NepaliSubCategoryDef {
  key: NepaliSubCategoryKey;
  parentType: NepaliSubCategoryParentType;
  parentLabel: string;
  parentRouteSlug: NepaliSubCategoryRouteSlug;
  parentWpCategoryId: number;
  label: string;
  wpName: string;
  wpSlug: string;
  description: string;
}

export const NEPALI_SUBCATEGORIES: readonly NepaliSubCategoryDef[] = [
  {
    key: 'dewani-faisla',
    parentType: 'NEPALI_MUKHYA_SAMACHAR',
    parentLabel: 'मुख्य फैसला',
    parentRouteSlug: 'mukhya-faisla',
    parentWpCategoryId: 63,
    label: 'देवानी फैसला',
    wpName: 'देवानी फैसला',
    wpSlug: 'dewani-faisla',
    description: 'प्रमुख देवानी मुद्दाका महत्वपूर्ण फैसलाहरू',
  },
  {
    key: 'faujdari-faisla',
    parentType: 'NEPALI_MUKHYA_SAMACHAR',
    parentLabel: 'मुख्य फैसला',
    parentRouteSlug: 'mukhya-faisla',
    parentWpCategoryId: 63,
    label: 'फौजदारी फैसला',
    wpName: 'फौजदारी फैसला',
    wpSlug: 'faujdari-faisla',
    description: 'प्रमुख फौजदारी मुद्दाका महत्वपूर्ण फैसलाहरू',
  },
  {
    key: 'writ-faisla',
    parentType: 'NEPALI_MUKHYA_SAMACHAR',
    parentLabel: 'मुख्य फैसला',
    parentRouteSlug: 'mukhya-faisla',
    parentWpCategoryId: 63,
    label: 'रिट फैसला',
    wpName: 'रिट फैसला',
    wpSlug: 'writ-faisla',
    description: 'प्रमुख रिट निवेदन सम्बन्धी महत्वपूर्ण फैसलाहरू',
  },
  {
    key: 'dewani',
    parentType: 'NEPALI_NAJIRHARU',
    parentLabel: 'नजिरहरु',
    parentRouteSlug: 'najirharu',
    parentWpCategoryId: 57,
    label: 'देवानी',
    wpName: 'देवानी',
    wpSlug: 'dewani-najir',
    description: 'सर्वोच्च अदालतका देवानी सम्बन्धी स्थापित नजिरहरू',
  },
  {
    key: 'faujdari',
    parentType: 'NEPALI_NAJIRHARU',
    parentLabel: 'नजिरहरु',
    parentRouteSlug: 'najirharu',
    parentWpCategoryId: 57,
    label: 'फौजदारी',
    wpName: 'फौजदारी',
    wpSlug: 'faujdari-najir',
    description: 'सर्वोच्च अदालतका फौजदारी सम्बन्धी स्थापित नजिरहरू',
  },
  {
    key: 'writ',
    parentType: 'NEPALI_NAJIRHARU',
    parentLabel: 'नजिरहरु',
    parentRouteSlug: 'najirharu',
    parentWpCategoryId: 57,
    label: 'रिट',
    wpName: 'रिट',
    wpSlug: 'writ-najir',
    description: 'सर्वोच्च अदालतका रिट सम्बन्धी स्थापित नजिरहरू',
  },
] as const;

export const NEPALI_SUBCATEGORY_KEYS = [
  'dewani-faisla',
  'faujdari-faisla',
  'writ-faisla',
  'dewani',
  'faujdari',
  'writ',
] as const;

/** Normalizes Devanagari vowel combinations (e.g. ा + ै -> ौ) for reliable matching. */
export function normalizeNepaliLabel(value: string): string {
  return value.replace(/\u093e\u0948/g, '\u094c').normalize('NFC').trim();
}

export function getSubCategoryDef(key: string | undefined | null): NepaliSubCategoryDef | null {
  if (!key) return null;
  return NEPALI_SUBCATEGORIES.find((item) => item.key === key) ?? null;
}

export function getSubCategoriesForType(type: string | undefined | null): NepaliSubCategoryDef[] {
  if (!type) return [];
  return NEPALI_SUBCATEGORIES.filter((item) => item.parentType === type);
}

export function getSubCategoriesForRouteSlug(routeSlug: string | undefined | null): NepaliSubCategoryDef[] {
  if (!routeSlug) return [];
  return NEPALI_SUBCATEGORIES.filter((item) => item.parentRouteSlug === routeSlug);
}

export function isValidSubCategoryForType(
  key: string | undefined | null,
  type: string | undefined | null
): key is NepaliSubCategoryKey {
  if (!key || !type) return false;
  return NEPALI_SUBCATEGORIES.some((item) => item.key === key && item.parentType === type);
}

export interface WpCategoryLike {
  id?: number;
  slug?: string;
  name?: string;
  parent?: number;
  count?: number;
}

/** Matches a WordPress category record to a canonical Nepali sub-category definition. */
export function matchWpCategoryToSubDef(cat: WpCategoryLike): NepaliSubCategoryDef | null {
  const slug = cat.slug?.trim().toLowerCase();
  if (slug) {
    const bySlug = NEPALI_SUBCATEGORIES.find((def) => def.wpSlug === slug || def.key === slug);
    if (bySlug) return bySlug;
  }
  if (cat.name) {
    const normName = normalizeNepaliLabel(cat.name);
    const byParentAndName = NEPALI_SUBCATEGORIES.find(
      (def) =>
        normalizeNepaliLabel(def.wpName) === normName &&
        (cat.parent === undefined || cat.parent === def.parentWpCategoryId)
    );
    if (byParentAndName) return byParentAndName;
  }
  return null;
}

/** Finds the WordPress category entry matching a canonical sub-category key. */
export function findWpCategoryForSubKey<T extends WpCategoryLike>(
  key: NepaliSubCategoryKey,
  wpCategories: readonly T[]
): T | null {
  const def = getSubCategoryDef(key);
  if (!def) return null;

  const bySlug = wpCategories.find((c) => c.slug?.trim().toLowerCase() === def.wpSlug);
  if (bySlug) return bySlug;

  const targetName = normalizeNepaliLabel(def.wpName);
  const byParentAndName = wpCategories.find(
    (c) =>
      c.name &&
      normalizeNepaliLabel(c.name) === targetName &&
      (c.parent === undefined || c.parent === def.parentWpCategoryId)
  );
  if (byParentAndName) return byParentAndName;

  return null;
}

/** Resolves a post's Nepali sub-category from its WP category IDs and/or embedded terms. */
export function resolvePostSubCategory(
  postCategoryIds: readonly number[] | undefined,
  wpCategories: readonly WpCategoryLike[],
  embeddedTerms?: readonly WpCategoryLike[]
): NepaliSubCategoryDef | null {
  if (embeddedTerms && embeddedTerms.length > 0) {
    for (const term of embeddedTerms) {
      const matched = matchWpCategoryToSubDef(term);
      if (matched) return matched;
    }
  }
  if (postCategoryIds && postCategoryIds.length > 0 && wpCategories.length > 0) {
    for (const catId of postCategoryIds) {
      const cat = wpCategories.find((c) => c.id === catId);
      if (!cat) continue;
      const matched = matchWpCategoryToSubDef(cat);
      if (matched) return matched;
    }
  }
  return null;
}

/** Returns all existing WordPress category IDs belonging to sub-categories of a parent type. */
export function getSubCategoryWpIdsForType(
  parentType: NepaliSubCategoryParentType,
  wpCategories: readonly WpCategoryLike[]
): number[] {
  const defs = getSubCategoriesForType(parentType);
  const ids: number[] = [];
  for (const def of defs) {
    const found = findWpCategoryForSubKey(def.key, wpCategories);
    if (found?.id) ids.push(found.id);
  }
  return ids;
}
