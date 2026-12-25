'use client';

import {
  getSubCategoriesForType,
  type NepaliSubCategoryKey,
} from '@/lib/nepali-subcategories';

interface NepaliSubCategoryPickerProps {
  postType: string;
  value: NepaliSubCategoryKey | '';
  onChange: (next: NepaliSubCategoryKey | '') => void;
}

/**
 * Pill selector for Nepali sub-options under मुख्य फैसला and नजिरहरु.
 * Renders nothing for post types that do not have sub-categories.
 */
export default function NepaliSubCategoryPicker({
  postType,
  value,
  onChange,
}: NepaliSubCategoryPickerProps) {
  const options = getSubCategoriesForType(postType);
  if (options.length === 0) return null;

  return (
    <div>
      <label className="block text-sm font-bold text-navy dark:text-white mb-2">
        उप-वर्ग (Sub-category)
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="उप-वर्ग छान्नुहोस्">
        <button
          type="button"
          onClick={() => onChange('')}
          aria-pressed={value === ''}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
            value === ''
              ? 'bg-navy text-white border-navy dark:bg-white dark:text-navy dark:border-white'
              : 'bg-white dark:bg-zinc-900 text-text-secondary border-black/10 dark:border-white/10 hover:border-accent hover:text-accent'
          }`}
        >
          सामान्य (All)
        </button>
        {options.map((opt) => {
          const selected = value === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChange(opt.key)}
              aria-pressed={selected}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors font-nepali ${
                selected
                  ? 'bg-accent text-white border-accent shadow-xs'
                  : 'bg-white dark:bg-zinc-900 text-navy dark:text-slate-200 border-black/10 dark:border-white/10 hover:border-accent hover:text-accent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
