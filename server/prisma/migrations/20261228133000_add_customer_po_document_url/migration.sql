-- Align existing databases with the optional document URL in schema.prisma.
ALTER TABLE "customer_purchase_orders" ADD COLUMN IF NOT EXISTS "document_url" TEXT;
