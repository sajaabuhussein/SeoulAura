import { SORTS, type Sort } from '../../../domain/catalog/types.ts';
import { visualSection } from '../../visual/tag.ts';
import { SORT_OPTIONS } from './shopCopy.ts';

/** One removable "Filtered by" chip. */
export interface ActiveFilter {
  readonly key: string;
  readonly label: string;
  readonly remove: () => void;
}

interface ToolbarProps {
  readonly filters: readonly ActiveFilter[];
  readonly sort: Sort;
  readonly onSort: (sort: Sort) => void;
}

/** Row above the grid: active filter chips (when any) and the sort menu. */
export function Toolbar({ filters, sort, onSort }: ToolbarProps) {
  return (
    <div {...visualSection('toolbar')} className="flex flex-wrap items-center justify-between gap-[12px] border-b border-petal pb-[20px]">
      {filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-[8px] text-[13px]">
          <span className="font-semibold">Filtered by:</span>
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              aria-label={`Remove filter: ${filter.label.replace('&', 'and')}`}
              onClick={filter.remove}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-[8px] rounded-full border-0 bg-blush px-[14px] py-0 font-body text-[12px] font-semibold text-wine"
            >
              {filter.label} ✕
            </button>
          ))}
        </div>
      )}
      <label className="ml-auto flex items-center gap-[10px] text-[13px] font-semibold">
        Sort by
        <select
          value={sort}
          onChange={(event) => {
            const next = SORTS.find((value) => value === event.target.value);
            if (next !== undefined) {
              onSort(next);
            }
          }}
          className="min-h-[40px] rounded-full border-[1.5px] border-solid border-wine bg-cream px-[14px] py-0 font-body text-[13px] text-wine"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
