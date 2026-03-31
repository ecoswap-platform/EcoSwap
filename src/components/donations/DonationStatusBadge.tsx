"use client";

const STATUS_CFG = {
    active: { label: "Active", bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
    fulfilled: { label: "Fulfilled", bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400" },
    cancelled: { label: "Cancelled", bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-400" },
};

export default function DonationStatusBadge({
    status,
}: {
    status: "active" | "fulfilled" | "cancelled";
}) {
    const cfg = STATUS_CFG[status] ?? STATUS_CFG.active;

    return (
        <span
            className={`
        inline-flex items-center gap-1.5
        px-2.5 py-1 rounded-full
        text-[11px] font-bold tracking-wide
        ${cfg.bg} ${cfg.text}
      `}
        >
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
}
