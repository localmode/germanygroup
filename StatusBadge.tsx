import React from "react";

export type BadgeStatus =
  | "UNPAID"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "NEW"
  | "DIAGNOSING"
  | "WAITING_PARTS"
  | "IN_PROGRESS"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

const STATUS_STYLES: Record<BadgeStatus, { label: string; className: string }> = {
  UNPAID: { label: "غير مدفوع", className: "bg-amber-100 text-amber-800 border-amber-200" },
  PARTIAL: { label: "مدفوع جزئياً", className: "bg-blue-100 text-blue-800 border-blue-200" },
  PAID: { label: "مدفوع", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  OVERDUE: { label: "متأخر", className: "bg-red-100 text-red-800 border-red-200" },
  NEW: { label: "جديد", className: "bg-slate-100 text-slate-800 border-slate-200" },
  DIAGNOSING: { label: "تشخيص", className: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  WAITING_PARTS: { label: "بانتظار قطع", className: "bg-orange-100 text-orange-800 border-orange-200" },
  IN_PROGRESS: { label: "قيد التنفيذ", className: "bg-sky-100 text-sky-800 border-sky-200" },
  READY: { label: "جاهز للتسليم", className: "bg-teal-100 text-teal-800 border-teal-200" },
  DELIVERED: { label: "تم التسليم", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  CANCELLED: { label: "ملغي", className: "bg-zinc-200 text-zinc-700 border-zinc-300" },
};

export function StatusBadge({ status }: { status: BadgeStatus }) {
  const cfg = STATUS_STYLES[status] ?? {
    label: status,
    className: "bg-gray-100 text-gray-800 border-gray-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
