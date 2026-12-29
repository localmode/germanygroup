import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const createOrderSchema = z.object({
  customerId: z.string().min(1, "يرجى تحديد العميل"),
  vehicleId: z.string().min(1, "يرجى تحديد السيارة"),
  complaint: z.string().min(5, "يرجى إدخال وصف واضح لشكوى العميل"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  odometerIn: z.number().int().nonnegative().optional(),
  technicianId: z.string().optional(),
  expectedAt: z.string().datetime().optional(),
});

// جلب قائمة أوامر الصيانة مع التصفية والبحث
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, "orders:read")) {
    return NextResponse.json({ error: "ليست لديك صلاحية عرض أوامر الصيانة" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const stage = searchParams.get("stage");
  const technicianId = searchParams.get("technicianId");
  const query = searchParams.get("q")?.trim();

  const where: Record<string, unknown> = {};
  if (stage) where.stage = stage;
  if (technicianId) where.technicianId = technicianId;
  if (session.user.role === "TECHNICIAN" && !technicianId) {
    where.technicianId = session.user.id;
  }
  if (query) {
    where.OR = [
      { orderNumber: { contains: query, mode: "insensitive" } },
      { complaint: { contains: query, mode: "insensitive" } },
    ];
  }

  const orders = await prisma.workOrder.findMany({
    where,
    include: {
      technician: { select: { id: true, name: true, email: true } },
      parts: true,
      stageLogs: { orderBy: { changedAt: "desc" }, take: 5 },
    },
    orderBy: [{ priority: "desc" }, { receivedAt: "desc" }],
  });

  return NextResponse.json({ orders });
}

// إنشاء أمر صيانة جديد في مرحلة الاستلام
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, "orders:create")) {
    return NextResponse.json({ error: "ليست لديك صلاحية إنشاء أمر صيانة" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "البيانات المدخلة غير صالحة", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.technicianId && !hasPermission(session.user.role, "orders:assign")) {
    return NextResponse.json(
      { error: "ليست لديك صلاحية تعيين الفنيين" },
      { status: 403 }
    );
  }

  const count = await prisma.workOrder.count();
  const year = new Date().getFullYear();
  const orderNumber = `WO-${year}-${String(count + 1).padStart(4, "0")}`;

  const created = await prisma.workOrder.create({
    data: {
      orderNumber,
      customerId: parsed.data.customerId,
      vehicleId: parsed.data.vehicleId,
      complaint: parsed.data.complaint,
      priority: parsed.data.priority,
      odometerIn: parsed.data.odometerIn,
      technicianId: parsed.data.technicianId ?? null,
      expectedAt: parsed.data.expectedAt ? new Date(parsed.data.expectedAt) : null,
      createdById: session.user.id,
      stage: "RECEIVED",
      stageLogs: {
        create: {
          fromStage: null,
          toStage: "RECEIVED",
          note: "تم استلام السيارة وفتح أمر الصيانة",
          changedById: session.user.id,
        },
      },
    },
    include: {
      technician: { select: { id: true, name: true } },
      parts: true,
      stageLogs: true,
    },
  });

  return NextResponse.json({ order: created }, { status: 201 });
}
