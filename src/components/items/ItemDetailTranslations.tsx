"use client";
// This component renders translated labels for the item detail page.
// It's used via a thin client boundary inside the server-rendered page.

import { useLanguage } from "@/providers/language.context";

export function useItemTranslations() {
  const { t } = useLanguage();
  return {
    itemDetails:       t("items.itemDetails"),
    condition:         t("items.condition"),
    urgency:           t("items.urgency"),
    listed:            t("items.listed"),
    location:          t("items.location"),
    lookingToSwap:     t("items.lookingToSwap"),
    views:             t("items.views"),
    reportItem:        t("items.reportItem"),
    alreadyTraded:     t("items.alreadyTraded"),
    browseAll:         t("items.browseAll"),
    similarItemsSub:   t("items.similarItemsSub"),
    approximateLocation: t("items.approximateLocation"),
    browse:            t("itemDetail.browse"),
    safetyTips:        t("itemDetail.safetyTips"),
    meetPublic:        t("itemDetail.meetPublic"),
    inspectItem:       t("itemDetail.inspectItem"),
    avoidPayments:     t("itemDetail.avoidPayments"),
    sendMessage:       t("itemDetail.sendMessage"),
    rating:            t("itemDetail.rating"),
    swapsDone:         t("itemDetail.swapsDone"),
    activeListings:    t("itemDetail.activeListings"),
    urgentBadge:       t("badges.urgentBadge"),
    verified:          t("profile.verified"),
    brandNew:          t("items.brandNew"),
    likeNew:           t("items.likeNew"),
    good:              t("items.good"),
    fair:              t("items.fair"),
    highUrgency:       t("items.highUrgency"),
    mediumUrgency:     t("items.mediumUrgency"),
    lowUrgency:        t("items.lowUrgency"),
    youMightLike:      t("items.similarItemsSub"),
  };
}

// Renders translated item detail labels via a client boundary
export default function ItemDetailTranslations({ render }: { 
  render: (translations: ReturnType<typeof useItemTranslations>) => React.ReactNode 
}) {
  const translations = useItemTranslations();
  return <>{render(translations)}</>;
}
