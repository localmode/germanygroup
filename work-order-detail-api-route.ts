import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const STAGES = [
  "RECEIVED",
  "DIAGNOSIS",
  "WAITING_PARTS",
  "IN_PROGRESS",
  "QUALITY_CHECK",
  "READY",
  "DELIVERED",
  "CANCELLED",
] as const;

const patchOrderSchema = z.object({
  stage: z.enum(STAGES).optional(),
  stageNote: z.string().optional(),
  diagnosisNotes: z.string().optional(),
  technicianId: z.string().nullable().optional(),
  addPart: z
    .object({
      partNumber: z.string().min(1, "يرجى إدخال رقم القطعة"),
      partName: z.string().min(1, "يرجى إدخال اسم القطعة"),
      quantity: z.number().int().positive(),
      unitPrice: z.number().nonnegative(),
    })
    .optional(),
  issuePartId: z.string().optional(),
});

// جلب تفاصيل أمر صيانة محدد
export async function GET(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, "orders:read")) {
    return NextResponse.json({ error: "ليست لديك صلاحية عرض أمر الصيانة" }, { status: 403 });
  }

  const order = await prisma.workOrder.findUnique({
    where: { id: context.params.id },
    include: {
      technician: { select: { id: true, name: true, email: true } },
      parts: { orderBy: { createdAt: "desc" } },
      stageLogs: { orderBy: { changedAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "أمر الصيانة غير موجود" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

// تحديث المرحلة أو تعيين الفني أو ربط وصرف قطع الغيار
export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "البيانات المدخلة غير صالحة", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await prisma.workOrder.findUnique({ where: { id: context.params.id } });
  if (!existing) {
    return NextResponse.json({ error: "أمر الصيانة غير موجود" }, { status: 404 });
  }

  // التحقق من الصلاحيات لكل عملية
  if (parsed.data.stage && !hasPermission(session.user.role, "orders:update_status")) {
    return NextResponse.json({ error: "ليست لديك صلاحية تغيير مرحلة أمر الصيانة" }, { status: 403 });
  }
  if (parsed.data.technicianId !== undefined && !hasPermission(session.user.role, "orders:assign")) {
    return NextResponse.json({ error: "ليست لديك صلاحية تعيين الفنيين" }, { status: 403 });
  }
  if (parsed.data.addPart && !hasPermission(session.user.role, "orders:update_status")) {
    return NextResponse.json({ error: "ليست لديك صلاحية ربط قطع الغيار" }, { status: 403 });
  }
  if (parsed.data.issuePartId && !hasPermission(session.user.role, "inventory:issue_parts")) {
    return NextResponse.json({ error: "ليست لديك صلاحية صرف قطع الغيار من المخزن" }, { status: 403 });
  }

  if (parsed.data.addPart) {
    await prisma.workOrderPart.create({
      data: {
        workOrderId: existing.id,
        partNumber: parsed.data.addPart.partNumber,
        partName: parsed.data.addPart.partName,
        quantity: parsed.data.addPart.quantity,
        unitPrice: parsed.data.addPart.unitPrice,
      },
    });
  }

  if (parsed.data.issuePartId) {
    await prisma.workOrderPart.update({
      where: { id: parsed.data.issuePartId },
      data: {
        issued: true,
        issuedById: session.user.id,
        issuedAt: new Date(),
      },
    });
  }

  const updated = await prisma.workOrder.update({
    where: { id: existing.id },
    data: {
      stage: parsed.data.stage ?? existing.stage,
      diagnosisNotes: parsed.data.diagnosisNotes ?? existing.diagnosisNotes,
      technicianId:
        parsed.data.technicianId !== undefined
          ? parsed.data.technicianId
          : existing.technicianId,
      deliveredAt:
        parsed.data.stage === "DELIVERED" ? new Date() : existing.deliveredAt,
      stageLogs:
        parsed.data.stage && parsed.data.stage !== existing.stage
          ? {
              create: {
                fromStage: existing.stage,
                toStage: parsed.data.stage,
                note: parsed.data.stageNote ?? "تم نقل أمر الصيانة إلى مرحلة جديدة",
                changedById: session.user.id,
              },
            }
          : undefined,
    },
    include: {
      technician: { select: { id: true, name: true } },
      parts: { orderBy: { createdAt: "desc" } },
      stageLogs: { orderBy: { changedAt: "desc" } },
    },
  });

  return NextResponse.json({ order: updated });
}
