"use client";

import { useLanguage } from "@/providers/language.context";

interface ActiveFilter { label: string; onRemove: () => void; }

interface Props {
  resultCount: number;
  activeFilters?: ActiveFilter[];
  sortValue?: string;
  onSortChange?: (val: string) => void;
}

export default function ItemsToolbar({ resultCount, activeFilters = [], sortValue = "newest", onSortChange }: Props) {
  const { t } = useLanguage();
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-gray-500">
          {t("search.showing")} <strong className="font-bold text-gray-900">{resultCount}</strong> {t("search.items")}
        </span>
        {activeFilters.map((f) => (
          <button key={f.label} onClick={f.onRemove}
            className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 transition-colors hover:bg-green-100">
            {f.label} <span className="text-sm leading-none opacity-60">×</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <select value={sortValue} onChange={(e) => onSortChange?.(e.target.value)}
          className="h-9 cursor-pointer rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 outline-none transition-colors focus:border-green-600">
          <option value="newest">{t("sort.newest")}</option>
          <option value="closest">{t("sort.closest")}</option>
          <option value="urgent">{t("sort.urgent")}</option>
          <option value="popular">{t("sort.popular")}</option>
        </select>
      </div>
    </div>
  );
}
