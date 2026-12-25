import { describe, it, expect } from 'vitest';
import {
  NEPALI_SUBCATEGORIES,
  getSubCategoriesForType,
  getSubCategoriesForRouteSlug,
  getSubCategoryDef,
  isValidSubCategoryForType,
  findWpCategoryForSubKey,
  resolvePostSubCategory,
  getSubCategoryWpIdsForType,
  normalizeNepaliLabel,
} from '../nepali-subcategories';

describe('Nepali Sub-categories', () => {
  it('defines the 3 sub-options for मुख्य फैसला and 3 sub-options for नजिरहरु', () => {
    expect(NEPALI_SUBCATEGORIES).toHaveLength(6);

    const mukhya = getSubCategoriesForType('NEPALI_MUKHYA_SAMACHAR');
    expect(mukhya.map((s) => s.label)).toEqual([
      'देवानी फैसला',
      'फौजदारी फैसला',
      'रिट फैसला',
    ]);
    expect(mukhya.every((s) => s.parentWpCategoryId === 63)).toBe(true);

    const najir = getSubCategoriesForType('NEPALI_NAJIRHARU');
    expect(najir.map((s) => s.label)).toEqual([
      'देवानी',
      'फौजदारी',
      'रिट',
    ]);
    expect(najir.every((s) => s.parentWpCategoryId === 57)).toBe(true);

    expect(getSubCategoriesForRouteSlug('mukhya-faisla')).toEqual(mukhya);
    expect(getSubCategoriesForRouteSlug('najirharu')).toEqual(najir);
  });

  it('validates sub-category membership strictly against parent post type', () => {
    expect(isValidSubCategoryForType('dewani-faisla', 'NEPALI_MUKHYA_SAMACHAR')).toBe(true);
    expect(isValidSubCategoryForType('faujdari-faisla', 'NEPALI_MUKHYA_SAMACHAR')).toBe(true);
    expect(isValidSubCategoryForType('writ-faisla', 'NEPALI_MUKHYA_SAMACHAR')).toBe(true);
    expect(isValidSubCategoryForType('dewani', 'NEPALI_NAJIRHARU')).toBe(true);
    expect(isValidSubCategoryForType('faujdari', 'NEPALI_NAJIRHARU')).toBe(true);
    expect(isValidSubCategoryForType('writ', 'NEPALI_NAJIRHARU')).toBe(true);

    expect(isValidSubCategoryForType('dewani', 'NEPALI_MUKHYA_SAMACHAR')).toBe(false);
    expect(isValidSubCategoryForType('dewani-faisla', 'NEPALI_NAJIRHARU')).toBe(false);
    expect(isValidSubCategoryForType('dewani-faisla', 'NEPALI_SAMANYA_SAMACHAR')).toBe(false);
    expect(isValidSubCategoryForType('unknown', 'NEPALI_MUKHYA_SAMACHAR')).toBe(false);
  });

  it('normalizes Devanagari ा+ै vs ौ when matching WP categories by name', () => {
    expect(normalizeNepaliLabel('फाैजदारी फैसला')).toBe('फौजदारी फैसला');
    expect(normalizeNepaliLabel('फाैजदारी')).toBe('फौजदारी');

    const wpCats = [
      { id: 201, name: 'देवानी फैसला', slug: 'dewani-faisla', parent: 63 },
      { id: 202, name: 'फाैजदारी फैसला', slug: 'custom-slug', parent: 63 },
      { id: 203, name: 'देवानी', slug: 'dewani-najir', parent: 57 },
      { id: 204, name: 'फाैजदारी', slug: 'faujdari-najir', parent: 57 },
    ];

    expect(findWpCategoryForSubKey('dewani-faisla', wpCats)?.id).toBe(201);
    expect(findWpCategoryForSubKey('faujdari-faisla', wpCats)?.id).toBe(202);
    expect(findWpCategoryForSubKey('dewani', wpCats)?.id).toBe(203);
    expect(findWpCategoryForSubKey('faujdari', wpCats)?.id).toBe(204);
    expect(getSubCategoryWpIdsForType('NEPALI_MUKHYA_SAMACHAR', wpCats)).toEqual([201, 202]);
  });

  it('resolves post sub-category from embedded terms or WP categories list', () => {
    const fromEmbedded = resolvePostSubCategory(
      [63, 301],
      [],
      [{ id: 63, slug: 'highlight', name: 'हाइलाइट' }, { id: 301, slug: 'writ-faisla', name: 'रिट फैसला' }]
    );
    expect(fromEmbedded?.key).toBe('writ-faisla');

    const fromWpList = resolvePostSubCategory(
      [57, 401],
      [{ id: 401, slug: 'writ-najir', name: 'रिट', parent: 57 }]
    );
    expect(fromWpList?.key).toBe('writ');
    expect(getSubCategoryDef('writ')?.parentType).toBe('NEPALI_NAJIRHARU');
  });
});
