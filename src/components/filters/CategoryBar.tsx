"use client";

import Image from "next/image";
import { useLanguage } from "@/providers/language.context";

const CATEGORY_DATA = [
  { key: "all",          value: undefined,          emoji: "📦",  image: undefined },
  { key: "books",        value: "books",            emoji: "📚",  image: "/categories/books.png" },
  { key: "clothes",      value: "clothes",          emoji: "👕",  image: "/categories/clothes.png" },
  { key: "electronics",  value: "electronics",      emoji: "💻",  image: "/categories/electronic.png" },
  { key: "furniture",    value: "furniture",        emoji: "🛋️",  image: "/categories/furniture.png" },
  { key: "food",         value: "food",             emoji: "🥗",  image: "/categories/foods.png" },
  { key: "vehicles",     value: "vehicles",         emoji: "🚗",  image: "/categories/vehical.jpg" },
  { key: "kitchen",      value: "kitchen",          emoji: "🍳",  image: "/categories/kitchen.jpg"},
  { key: "tools",        value: "tools",            emoji: "🔧",  image: "/categories/tools.jpg"},
  { key: "medical",      value: "medical",          emoji: "💊",  image: "/categories/medical.jpg"},
  { key: "sportsFitness",value: "sports-fitness",   emoji: "⚽",  image: "/categories/sports-fitness.png" },
  { key: "toysGames",    value: "toys-games",       emoji: "🎮",  image: "/categories/toys-games.png" },
  { key: "others",       value: "others",           emoji: "🌀",  image: "/categories/other.png" },
];

interface Props {
  activeCategory?: string;
  onCategorySelect: (category?: string) => void;
}

export default function CategoryBar({ activeCategory, onCategorySelect }: Props) {
  const { t } = useLanguage();

  return (
    <div className="border-b border-gray-200 bg-white shadow-sm">
      <div
        className="mx-auto flex max-w-screen-2xl overflow-x-auto px-4 sm:px-6"
        style={{ scrollbarWidth: "none" }}
      >
        {CATEGORY_DATA.map((cat) => {
          const isActive =
            cat.value === undefined
              ? activeCategory === undefined
              : activeCategory === cat.value;

          const label = t(`categories.${cat.key}`);

          return (
            <button
              key={cat.key}
              onClick={() => onCategorySelect(isActive ? undefined : cat.value)}
              className={`
                group cursor-pointer flex shrink-0 flex-col items-center gap-1.5
                border-b-[3px] px-4 py-3.5 outline-none transition-all duration-150
                ${isActive
                  ? "border-green-600 bg-green-50"
                  : "border-transparent hover:border-green-200 hover:bg-green-50/60"}
              `}
            >
              <div className={`
                flex h-13 w-13 items-center justify-center rounded-[14px]
                text-2xl transition-all duration-150
                ${isActive ? "scale-105 bg-green-100" : "bg-gray-100 group-hover:bg-green-50"}
              `}>
                {cat.image ? (
                  <Image src={cat.image} alt={label} width={36} height={36} className="object-contain" />
                ) : (
                  <span>{cat.emoji}</span>
                )}
              </div>
              <span className={`
                whitespace-nowrap text-center text-[11px] font-semibold leading-tight
                transition-colors duration-150
                ${isActive ? "text-green-700" : "text-gray-600 group-hover:text-green-700"}
              `}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
