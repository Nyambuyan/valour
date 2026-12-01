-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateIndex
CREATE INDEX "Product_nameEn_trgm_idx" ON "Product" USING GIN ("nameEn" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "Product_nameMn_trgm_idx" ON "Product" USING GIN ("nameMn" gin_trgm_ops);
