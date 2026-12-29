# مركز صيانة المجموعة الألمانية (Germany Group Maintenance)

نظام إدارة مركز صيانة السيارات مبني على **Next.js App Router + TypeScript + Tailwind CSS + Prisma (PostgreSQL) + Redis** بتصميم واجهات مستوحى من **Odoo UX**.

## هيكل المشروع المقترح
```
germany-group-maintenance/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   └── (dashboard)/
│   │       ├── layout.tsx
│   │       ├── customers/page.tsx
│   │       ├── orders/page.tsx
│   │       ├── inventory/page.tsx
│   │       └── accounting/page.tsx
│   └── components/
│       └── odoo/
│           ├── SmartButtons.tsx
│           └── StatusBadge.tsx
├── .env.example
├── package.json
├── vercel.json
├── render.yaml
└── README.md
```

## خطوات التشغيل المحلي
1. تثبيت الاعتمادات:
   ```bash
   npm install
   ```
2. نسخ ملف البيئة وتعبئة القيم:
   ```bash
   cp .env.example .env
   ```
3. دفع مخطط قاعدة البيانات:
   ```bash
   npx prisma generate && npx prisma db push
   ```
4. تشغيل خادم التطوير:
   ```bash
   npm run dev
   ```

## النشر المجاني للتجربة (قبل الانتقال لسيرفر مدفوع)
- **الواجهة والتطبيق (Full-stack):** ربط مستودع GitHub مباشرة مع **Vercel** (يستخدم `vercel.json` ويمنح رابط معاينة تلقائي). أو استخدام **Render** عبر ملف `render.yaml`.
- **قاعدة البيانات (PostgreSQL):** إنشاء مشروع مجاني على **Neon** أو **Supabase** ووضع الرابط في `DATABASE_URL`.
- **الذاكرة المؤقتة (Redis):** إنشاء قاعدة مجانية على **Upstash** ووضع `REDIS_URL` و`UPSTASH_REDIS_REST_URL` و`UPSTASH_REDIS_REST_TOKEN`.
