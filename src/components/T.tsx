"use client";
// Tiny client-side translation wrapper.
// Used in Server Components to render translated text via client hydration.
// On first server render it falls back to the English key value,
// then hydrates with the user's selected language.

import { useLanguage } from "@/providers/language.context";

// Map of fallback English strings for SSR
const FALLBACKS: Record<string, string> = {
  "items.itemDetails":       "Item Details",
  "items.condition":         "Condition",
  "items.urgency":           "Urgency",
  "items.listed":            "Listed",
  "items.location":          "Location",
  "items.lookingToSwap":     "Looking to swap for:",
  "items.views":             "views",
  "items.reportItem":        "Report this item",
  "items.alreadyTraded":     "Already Traded",
  "items.browseAll":         "Browse all",
  "items.similarItemsSub":   "You might also like",
  "items.approximateLocation": "Approximate location",
  "items.brandNew":          "Brand New",
  "items.likeNew":           "Like New",
  "items.good":              "Good",
  "items.fair":              "Fair",
  "items.highUrgency":       "High Urgency",
  "items.mediumUrgency":     "Medium Urgency",
  "items.lowUrgency":        "Low Urgency",
  "badges.available":        "Available",
  "badges.wanted":           "Wanted",
  "badges.traded":           "Traded",
  "badges.urgentBadge":      "URGENT",
  "itemDetail.browse":       "Browse",
  "itemDetail.safetyTips":   "Safety tips",
  "itemDetail.meetPublic":   "Meet in a public place",
  "itemDetail.inspectItem":  "Inspect the item before exchanging",
  "itemDetail.avoidPayments":"Avoid advance payments",
  "itemDetail.sendMessage":  "Send a Message",
  "itemDetail.rating":       "Rating",
  "itemDetail.swapsDone":    "Swaps done",
  "itemDetail.activeListings":"Active listings",
  "profile.verified":        "Verified",
  "common.status":           "Status",
  "donations.title":         "Donation Campaigns",
  "donations.subtitle":      "Community-led drives collecting items for good causes",
  "donations.active":          "Active",
  "donations.fulfilled":       "Fulfilled",
  "donations.cancelled":       "Cancelled",
  "donations.donationCampaign":"Donation Campaign",
  "donations.iWantToDonate": "I Want to Donate",
  "donations.safetyTips":    "Safety tips",
  "donations.itemsNeeded":   "item types needed",
  "donations.pickupLocation":"Pickup / Drop-off Location",
};

export default function T({ k }: { k: string }) {
  const { t } = useLanguage();
  return <>{t(k) || FALLBACKS[k] || k}</>;
}
