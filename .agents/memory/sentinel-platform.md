---
name: Sentinel Stop-Loss Platform
description: Architecture decisions and gotchas for the Sentinel TPA stop-loss operations platform
---

## Numeric coercion
Drizzle `numeric` / `decimal` columns return JavaScript strings from Postgres. All route serializers must wrap with `Number()` (e.g. `Number(r.specificDeductible)`) before returning JSON, or Zod schemas will reject the response.

**Why:** `numeric` maps to PG `NUMERIC` which the `pg` driver returns as a string to preserve precision. Zod schemas generated from OpenAPI expect `number`.

**How to apply:** Any new route that reads `numeric` columns must include `Number()` coercion in the serializer function.

## Dashboard raw SQL
The dashboard uses `db.execute(sql\`...\`)` for aggregation queries (monthly claims totals, cases by condition) because Drizzle's query builder doesn't support `GROUP BY` + `SUM` easily. All other routes use the Drizzle query builder.

**Why:** Dashboard aggregations need PostgreSQL-specific `DATE_TRUNC`, `TO_CHAR`, and `CAST` expressions.

## Monthly chart lookback window
The dashboard `/api/dashboard/summary` monthly claims chart uses an 18-month lookback (not 6 months) so historical seed data (dated Jan-Dec 2025) is visible when the current date is 2026.

## Case number format
Cases: `SL-{year}-{XXXX}` (padded 4 digits). Members: `MBR-{timestamp}`. Medical claims: `MC-{timestamp}`. Pharmacy claims: `PC-{timestamp}`. All generated server-side on insert.

## Contract-first pattern
OpenAPI spec (`lib/api-spec/openapi.yaml`) is the source of truth. After any change: run `pnpm --filter @workspace/api-spec run codegen` to regenerate `@workspace/api-zod` and `@workspace/api-client-react`. Never add routes without updating the spec.

## Seed data scope
14 cases covering: Cancer (breast, NHL, myeloma), NICU (preterm, CHD), Transplant (kidney, liver eval), Dialysis (ESRD), Hemophilia (A severe, B), Gene Therapy (SMA/Zolgensma $2.1M), Major Trauma. 10 employers, 4 carriers, 50 members.
