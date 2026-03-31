"use client";
import { useLanguage } from "@/providers/language.context";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserContext } from "@/providers/user.context";
import Navbar from "@/components/navbar/Navbar";
import DonationCampaignForm from "@/components/donations/DonationCampaignForm";

export default function NewDonationPage() {
    const { t } = useLanguage();
    const router = useRouter();
    // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
    const { authState } = useUserContext();

    // Auth guard — redirect when context resolves to logged-out
    useEffect(() => {
        if (authState === "out") router.replace("/login?redirectTo=/donations/new");
    }, [authState]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <DonationCampaignForm />
            {/* Page header */}
            {/* <div className="bg-[var(--card)] border-b border-[var(--border)] py-6 px-4">
                <div className="max-w-2xl mx-auto">
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--brand)] mb-1">
                        Donation Campaign
                    </p>
                    <h1 className="text-2xl font-black text-[var(--text)]">Post a Donation Campaign</h1>
                    <p className="text-sm text-[var(--muted)] mt-1">
                        Tell the community what items you need and why. Anyone can respond and donate.
                    </p>
                </div>
            </div> */}

            {/* Form card */}
            {/* <main className="flex-1 px-4 py-8">
                <div
                    className="
            max-w-2xl mx-auto
            rounded-2xl p-6 sm:p-8
            shadow-[0_2px_12px_var(--shadow)]
          "
                >
                    <DonationCampaignForm />
                </div>
            </main> */}
        </div>
    );
}
