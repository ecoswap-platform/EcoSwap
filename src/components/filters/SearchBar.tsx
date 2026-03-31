"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { useLanguage } from "@/providers/language.context";

interface Props {
  onSearch: (value: string) => void;
  defaultValue?: string;
}

export default function SearchBar({ onSearch, defaultValue = "" }: Props) {
  const { t } = useLanguage();
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [history, setHistory] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [show, setShow] = useState(false);

  const debouncedQuery = useDebounce(query);

  // Sync if defaultValue changes (e.g. URL query param changes)
  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  /* Load search history */
  useEffect(() => {
    const stored = localStorage.getItem("search-history");
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  /* Fetch suggestions when typing */
  useEffect(() => {
    if (!debouncedQuery) {
      setSuggestions([]);
      return;
    }

    fetch(`/api/items/suggestions?q=${debouncedQuery}`)
      .then((res) => res.json())
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
  }, [debouncedQuery]);

  const handleChange = (value: string) => {
    setQuery(value);
    setShow(true);
    // Don't trigger onSearch on every keystroke — only on submit/select
  };

  const handleSubmit = (value: string) => {
    if (!value.trim()) return;
    setShow(false);
    saveToHistory(value);
    onSearch(value);
  };

  const handleSelect = (value: string) => {
    setQuery(value);
    setShow(false);
    saveToHistory(value);
    onSearch(value);
  };

  const saveToHistory = (value: string) => {
    const updated = [value, ...history.filter((h) => h !== value)].slice(0, 5);
    setHistory(updated);
    localStorage.setItem("search-history", JSON.stringify(updated));
  };

  const list = query ? suggestions : history;

  return (
    <div className="relative w-full">
      {/* INPUT */}
      <div className="flex h-12 items-center rounded-full border px-4 shadow-md focus-within:border-green-600">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:"#9ca3af",flexShrink:0}}>
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => setShow(true)}
          onBlur={() => setTimeout(() => setShow(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSubmit(query);
          }}
          placeholder={t("search.placeholder")}
          className="ml-2 w-full bg-transparent text-sm outline-none text-gray-900"
        />
        {/* Clear button */}
        {query && (
          <button
            onMouseDown={(e) => {
              e.preventDefault();
              setQuery("");
              setSuggestions([]);
              setShow(false);
            }}
            className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-500 hover:bg-gray-300 text-xs font-bold"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* SUGGESTIONS / HISTORY DROPDOWN */}
      {show && list.length > 0 && (
        <div className="absolute top-14 z-50 w-full overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl text-gray-900">
          {/* Label */}
          <div className="px-4 pt-2 pb-1">
            <span className="text-[10px] font-800 uppercase tracking-wider text-gray-400">
              {query ? t("search.suggestions") : t("search.recentSearches")}
            </span>
          </div>

          {list.map((item: any) => {
            const value = typeof item === "string" ? item : item.title;
            return (
              <div
                key={value}
                onMouseDown={() => handleSelect(value)}
                className="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
              >
                <span className="text-gray-400 text-xs">{query ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>}</span>
                <span className="font-medium">{value}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}