"use client";

import React, { useMemo, useState } from "react";

type WorkOrderStage =
  | "RECEIVED"
  | "DIAGNOSIS"
  | "WAITING_PARTS"
  | "IN_PROGRESS"
  | "QUALITY_CHECK"
  | "READY"
  | "DELIVERED";

type WorkOrderPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

interface WorkOrderPart {
  id: string;
  partNumber: string;
  partName: string;
  quantity: number;
  unitPrice: number;
  issued: boolean;
}

interface WorkOrderItem {
  id: string;
  orderNumber: string;
  stage: WorkOrderStage;
  priority: WorkOrderPriority;
  complaint: string;
  customerName: string;
  vehicleLabel: string;
  vin: string;
  technicianId: string | null;
  technicianName: string | null;
  parts: WorkOrderPart[];
  receivedAt: string;
}

const STAGE_COLUMNS: Array<{ key: WorkOrderStage; label: string; color: string }> = [
  { key: "RECEIVED", label: "تم الاستلام", color: "border-t-slate-500" },
  { key: "DIAGNOSIS", label: "الفحص والتشخيص", color: "border-t-blue-600" },
  { key: "WAITING_PARTS", label: "بانتظار قطع الغيار", color: "border-t-amber-500" },
  { key: "IN_PROGRESS", label: "قيد التنفيذ", color: "border-t-purple-700" },
  { key: "QUALITY_CHECK", label: "فحص الجودة", color: "border-t-indigo-600" },
  { key: "READY", label: "جاهز للتسليم", color: "border-t-emerald-600" },
  { key: "DELIVERED", label: "تم التسليم", color: "border-t-slate-700" },
];

const PRIORITY_BADGE: Record<WorkOrderPriority, { label: string; className: string }> = {
  LOW: { label: "منخفضة", className: "bg-slate-100 text-slate-700" },
  NORMAL: { label: "عادية", className: "bg-blue-50 text-blue-700" },
  HIGH: { label: "مرتفعة", className: "bg-amber-50 text-amber-700" },
  URGENT: { label: "عاجلة", className: "bg-red-50 text-red-700" },
};

export default function WorkOrdersKanbanPage({
  initialOrders = [],
  technicians = [],
}: {
  initialOrders?: WorkOrderItem[];
  technicians?: Array<{ id: string; name: string }>;
}) {
  const [orders, setOrders] = useState<WorkOrderItem[]>(initialOrders);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<WorkOrderItem | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.vehicleLabel.toLowerCase().includes(q) ||
        o.vin.toLowerCase().includes(q)
    );
  }, [orders, search]);

  async function moveOrderStage(orderId: string, nextStage: WorkOrderStage) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stage: nextStage } : o))
    );
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: nextStage }),
    });
  }

  async function assignTechnician(orderId: string, technicianId: string) {
    const tech = technicians.find((t) => t.id === technicianId) ?? null;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, technicianId: tech?.id ?? null, technicianName: tech?.name ?? null }
          : o
      )
    );
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ technicianId: technicianId || null }),
    });
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">أوامر الصيانة</h1>
          <p className="text-xs text-slate-600">
            متابعة مراحل الصيانة من الاستلام حتى التسليم، وتعيين الفنيين وربط قطع الغيار
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الأمر أو العميل أو رقم الشاسيه..."
            className="w-72 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-purple-700 focus:outline-none"
          />
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`rounded-md px-3 py-1.5 font-medium ${
                view === "kanban" ? "bg-purple-700 text-white" : "text-slate-700"
              }`}
            >
              لوحة كانبان
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`rounded-md px-3 py-1.5 font-medium ${
                view === "list" ? "bg-purple-700 text-white" : "text-slate-700"
              }`}
            >
              عرض القائمة
            </button>
          </div>
        </div>
      </header>

      {view === "kanban" ? (
        <section className="flex gap-4 overflow-x-auto pb-4">
          {STAGE_COLUMNS.map((col) => {
            const items = filteredOrders.filter((o) => o.stage === col.key);
            return (
              <div
                key={col.key}
                className={`w-72 shrink-0 rounded-xl border border-slate-200 border-t-4 bg-white p-3 shadow-sm ${col.color}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800">{col.label}</h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {items.map((order) => (
                    <article
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-purple-400"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-800">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            PRIORITY_BADGE[order.priority].className
                          }`}
                        >
                          {PRIORITY_BADGE[order.priority].label}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900">
                        {order.vehicleLabel}
                      </p>
                      <p className="text-xs text-slate-600">{order.customerName}</p>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-700">
                        {order.complaint}
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                        <span>
                          الفني: {order.technicianName ?? "غير معيّن"}
                        </span>
                        <span>قطع الغيار: {order.parts.length}</span>
                      </div>
                    </article>
                  ))}
                  {items.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">
                      لا توجد أوامر في هذه المرحلة
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="px-4 py-3">رقم الأمر</th>
                <th className="px-4 py-3">العميل</th>
                <th className="px-4 py-3">السيارة</th>
                <th className="px-4 py-3">المرحلة</th>
                <th className="px-4 py-3">الفني المسؤول</th>
                <th className="px-4 py-3">قطع الغيار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-purple-800">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3">{order.customerName}</td>
                  <td className="px-4 py-3">{order.vehicleLabel}</td>
                  <td className="px-4 py-3">
                    {STAGE_COLUMNS.find((c) => c.key === order.stage)?.label}
                  </td>
                  <td className="px-4 py-3">
                    {order.technicianName ?? "غير معيّن"}
                  </td>
                  <td className="px-4 py-3">{order.parts.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {selectedOrder && (
        <aside className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                تفاصيل الأمر {selectedOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
              >
                إغلاق
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  نقل المرحلة
                </label>
                <select
                  value={selectedOrder.stage}
                  onChange={(e) =>
                    moveOrderStage(selectedOrder.id, e.target.value as WorkOrderStage)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {STAGE_COLUMNS.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  تعيين الفني المسؤول
                </label>
                <select
                  value={selectedOrder.technicianId ?? ""}
                  onChange={(e) =>
                    assignTechnician(selectedOrder.id, e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">غير معيّن</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold text-slate-700">
                  قطع الغيار المرتبطة ({selectedOrder.parts.length})
                </h4>
                <ul className="space-y-1 text-xs text-slate-600">
                  {selectedOrder.parts.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <span>
                        {p.partName} ({p.partNumber}) × {p.quantity}
                      </span>
                      <span className={p.issued ? "text-emerald-700" : "text-amber-700"}>
                        {p.issued ? "تم الصرف" : "بانتظار الصرف"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </aside>
      )}
    </main>
  );
}
