# Sentinel

Stop-loss operations platform for Third Party Administrators (TPAs) — manage large claimants, reimbursements, renewals, and carrier relationships from one command center.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/sentinel run dev` — run the React frontend (port 18756, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed database with realistic stop-loss data
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter routing, TanStack Query, shadcn/ui, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for all endpoints)
- `lib/db/src/schema/` — Drizzle table definitions (carriers, employers, members, policies, cases, medical-claims, pharmacy-claims, reimbursements, renewals, tasks, notes, documents)
- `artifacts/api-server/src/routes/` — Express route handlers (one file per domain)
- `artifacts/sentinel/src/pages/` — React pages (Dashboard, Cases, CaseDetail, Claims, Employers, EmployerDetail, Policies, Reimbursements, Renewals, Reports, Search)
- `artifacts/sentinel/src/components/` — Shared UI components (badges, AccumulationBar, Sidebar, etc.)

## Architecture decisions

- Contract-first: OpenAPI spec drives both generated Zod validators (`@workspace/api-zod`) and React Query hooks (`@workspace/api-client-react`). Never add a route without updating the spec and re-running codegen.
- Numeric fields (deductibles, amounts) stored as `numeric` in Postgres and coerced with `Number()` in route handlers before JSON serialization — prevents Zod parse failures.
- Case numbers auto-generated as `SL-{year}-{XXXX}` server-side; member IDs as `MBR-{timestamp}`; claim numbers as `MC-{timestamp}` / `PC-{timestamp}`.
- Express 5 patterns: wildcard routes use `/{*splat}`, early returns use `res.status().json(); return;`, all handlers typed `Promise<void>`.
- Dashboard uses raw SQL via `db.execute(sql\`...\`)` for aggregation queries; all other routes use Drizzle query builder.

## Product

- **Dashboard (Command Center)**: 7 KPI cards, monthly claims bar chart, active cases by condition pie chart, priority work queue, upcoming filing deadlines, missing documentation alerts
- **Cases**: Filterable list with accumulation progress bars; detail view with Claims, Documents, Tasks, Notes, Reimbursements tabs
- **Claims**: Separate medical and pharmacy claim views with search and filtering
- **Employers**: Portfolio view with covered lives and active case counts; detail with policy summary
- **Policies**: Stop-loss policy list with deductibles, lasers, contract basis
- **Reimbursements**: Pipeline tracking (Expected → Submitted → Partial → Received) with outstanding balances
- **Renewals**: Risk-stratified renewal pipeline with loss ratios and proposed deductible changes
- **Reports**: Monthly large claimants, reimbursement pipeline by carrier, renewal planning
- **Global Search**: Cross-entity search (cases, members, employers, carriers)

## Seed data

10 employers, 4 carriers (Sun Life, HCSC, Tokio Marine, Voya), 50 members, 14 cases covering:
Cancer, NICU, Transplant, Dialysis, Hemophilia, Gene Therapy ($2.1M Zolgensma), Major Trauma

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml` before editing routes
- `pnpm --filter @workspace/db run push` for schema changes; use `push-force` if column conflicts arise
- Dashboard monthly chart uses 18-month lookback window to show historical seed data (claims dated in 2025)
- Drizzle `numeric` columns return strings from Postgres — always wrap with `Number()` in route serializers

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
