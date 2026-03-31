"use client";

import Link from "next/link";
import { useLanguage } from "@/providers/language.context";
import { PackagePlus } from "lucide-react";

export default function SwapCtaBanner() {
  const { t } = useLanguage();
  return (
    <div className="relative my-6 overflow-hidden rounded-3xl bg-gradient-to-br from-green-900 to-green-700 px-8 py-8 md:px-10">
      <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-8 right-28 h-32 w-32 rounded-full bg-white/[.04]" />
      <div className="relative z-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="mb-1 text-lg font-black text-white flex items-center gap-2">
            <PackagePlus size={20} strokeWidth={2} />
            Got something to swap?
          </h3>
          <p className="max-w-sm text-sm leading-relaxed text-white/75">
            {t("items.listAnItemDesc")}
          </p>
        </div>
        <Link href="/items/add">
          <button className="cursor-pointer flex items-center gap-2 flex-shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-bold text-green-900 shadow-[0_4px_16px_rgba(0,0,0,.15)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,.2)]">
            {t("items.postFree")}
          </button>
        </Link>
      </div>
    </div>
  );
}
