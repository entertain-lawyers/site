export const ACT_CATEGORIES = [
  { value: 'CONSTITUTION', label: 'Constitution' },
  { value: 'ACTS', label: 'Acts' },
  { value: 'RULES_REGULATIONS', label: 'Rules / Regulations' },
  { value: 'ORDINANCE', label: 'Ordinance' },
  { value: 'POLICIES', label: 'Policies' },
  { value: 'INTERNATIONAL_TREATIES', label: 'International Treaties' },
  { value: 'HISTORICAL_DOCUMENTS', label: 'Historical Documents' },
  { value: 'OTHERS', label: 'Others' },
] as const;

export const NEPALI_ACT_CATEGORIES = [
  { value: 'NE_CONSTITUTION', label: 'संविधान (Constitution)', shortLabel: 'संविधान' },
  { value: 'NE_ACTS', label: 'ऐन (Acts)', shortLabel: 'ऐन' },
  { value: 'NE_RULES_REGULATIONS', label: 'नियम/विनियम (Rules / Regulations)', shortLabel: 'नियम/विनियम' },
  { value: 'NE_ORDINANCE', label: 'अध्यादेश (Ordinance)', shortLabel: 'अध्यादेश' },
  { value: 'NE_POLICIES', label: 'नीतिहरू (Policies)', shortLabel: 'नीतिहरू' },
  { value: 'NE_INTERNATIONAL_TREATIES', label: 'अन्तर्राष्ट्रिय सन्धिहरू (International Treaties)', shortLabel: 'अन्तर्राष्ट्रिय सन्धिहरू' },
  { value: 'NE_HISTORICAL_DOCUMENTS', label: 'ऐतिहासिक दस्तावेजहरू (Historical Documents)', shortLabel: 'ऐतिहासिक दस्तावेजहरू' },
  { value: 'NE_OTHERS', label: 'अन्य (Others)', shortLabel: 'अन्य' },
] as const;

export const ALL_ACT_CATEGORIES = [...ACT_CATEGORIES, ...NEPALI_ACT_CATEGORIES] as const;

export type EnglishActCategoryValue = (typeof ACT_CATEGORIES)[number]['value'];
export type NepaliActCategoryValue = (typeof NEPALI_ACT_CATEGORIES)[number]['value'];
export type ActCategoryValue = (typeof ALL_ACT_CATEGORIES)[number]['value'];

export function isNepaliActCategory(category: string): boolean {
  return category.startsWith('NE_');
}
