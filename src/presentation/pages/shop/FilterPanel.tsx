import { CATEGORIES, CATEGORY_LABELS, SHOP_SKIN_FILTERS, type Category, type ShopQuery, type ShopSkinFilter } from '../../../domain/catalog/types.ts';
import { skinTypeLabel } from '../../catalogLabels.ts';
import { PillLink } from '../../components/Pill.tsx';
import { cx } from '../../cx.ts';
import { visualSection } from '../../visual/tag.ts';

interface FilterPanelProps {
  readonly query: ShopQuery;
  readonly onToggleCategory: (category: Category) => void;
  readonly onSelectSkin: (skin: ShopSkinFilter | undefined) => void;
}

/** Left column: category checkboxes, skin type pills and the quiz call-to-action. */
export function FilterPanel({ query, onToggleCategory, onSelectSkin }: FilterPanelProps) {
  return (
    <aside {...visualSection('filters')} aria-label="Filters" className="flex min-w-0 max-w-full flex-[1_1_240px] flex-col gap-[32px]">
      <fieldset className="m-0 flex flex-col gap-[4px] border-0 p-0">
        <legend className="mb-[12px] p-0 font-display text-[22px]">Category</legend>
        {CATEGORIES.map((category) => (
          <label key={category} className="flex min-h-[40px] cursor-pointer items-center gap-[12px] text-[14px]">
            <input
              type="checkbox"
              checked={query.categories.includes(category)}
              onChange={() => {
                onToggleCategory(category);
              }}
              className="m-0 h-[18px] w-[18px] accent-wine"
            />
            {CATEGORY_LABELS[category]}
          </label>
        ))}
      </fieldset>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-[14px] p-0 font-display text-[22px]">Skin type</legend>
        <div className="flex flex-wrap gap-[8px]">
          {SHOP_SKIN_FILTERS.map((skin) => {
            const selected = query.skin === skin;
            return (
              <button
                key={skin}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  onSelectSkin(selected ? undefined : skin);
                }}
                className={cx(
                  'min-h-[40px] cursor-pointer rounded-full border-[1.5px] border-solid border-wine px-[16px] py-0 font-body text-[13px] font-semibold',
                  selected ? 'bg-wine text-cream' : 'bg-transparent text-wine',
                )}
              >
                {skinTypeLabel(skin)}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="flex flex-col items-start gap-[10px] rounded-[24px] bg-wine px-[24px] py-[26px] text-cream [--focus-ring:var(--color-petal)]">
        <div className="font-script text-[32px] leading-none text-petal">not sure?</div>
        <div className="font-display text-[22px] leading-[1.15]">Get a routine made for your skin</div>
        <PillLink to="/quiz" variant="petal" className="mt-[6px] min-h-[44px] px-[20px] text-[12px] tracking-[1.5px]">
          TAKE THE QUIZ
        </PillLink>
      </div>
    </aside>
  );
}
