import { cache } from 'react';
import {
  defaultLocale,
  dictionary,
  getDictionaryForLocale,
  type Dictionary,
  type Locale,
} from './i18n-dict';

export {
  defaultLocale,
  dictionary,
  getDictionaryForLocale,
  type Dictionary,
  type Locale,
};

/**
 * Locale is now route-driven (/nepali/* uses 'ne' in client chrome, all
 * other routes default to 'en') so public pages never read cookies() during
 * SSR and remain fully static / ISR-cacheable.
 */
export const getLocale = cache(async function getLocale(): Promise<Locale> {
  return defaultLocale;
});

export const getDictionary = cache(async function getDictionary(
  locale: Locale = defaultLocale
): Promise<Dictionary> {
  return getDictionaryForLocale(locale);
});
