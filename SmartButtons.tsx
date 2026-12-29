import React from "react";
import Link from "next/link";
import { FileText, Wrench, User, Package } from "lucide-react";

export interface SmartButtonItem {
  label: string;
  count: number;
  href: string;
  icon: "invoice" | "order" | "customer" | "inventory";
}

const ICONS = {
  invoice: FileText,
  order: Wrench,
  customer: User,
  inventory: Package,
};

export function SmartButtons({ items }: { items: SmartButtonItem[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm transition hover:border-purple-400 hover:bg-purple-50"
          >
            <Icon className="h-4 w-4 text-purple-700" />
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-slate-900">{item.count}</span>
              <span className="text-xs text-slate-600">{item.label}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
