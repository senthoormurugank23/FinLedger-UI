# FinLedger — Phase-Wise Project Plan

**Project Title:** FinLedger — Multi-Tenant Expense & Approval Workflow Engine\
**Target Stack:** .NET 10 (ASP.NET Core Web API) + Angular 21 + EF Core + SQL Server / PostgreSQL\
**Goal:** Build a production-grade, portfolio-ready B2B SaaS application demonstrating multi-tenancy, RBAC, configurable approval state machines, file handling, and audit logging.

---

## High-Level Roadmap

| Phase       | Name                      | Focus                                                                                                                         | Estimated Effort   |
| ----------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Phase 0** | Plan & Design _(Current)_ | Fine-tune requirements, flowcharts, RBAC matrix, and DB schema                                                                | Planning           |
| **Phase 1** | Stack Upgrade & Baseline  | Upgrade `backend` (.NET 9 → .NET 10) & `angular` (v19 → v21), Docker/DB setup, Clean Architecture wiring                      | Foundation         |
| **Phase 2** | Auth & Multi-Tenancy      | Tenant onboarding, JWT auth with `TenantId` + `Role` claims, EF Core Global Query Filters, User invite/management             | Core Security      |
| **Phase 3** | Policy & Expense Core     | Expense categories, approval policy rules (amount thresholds), Expense CRUD + Receipt upload                                  | Core Domain        |
| **Phase 4** | Approval Workflow Engine  | State machine (`Draft` → `PendingManager` → `PendingFinance` → `Approved`/`Rejected`), Approval Queue UI, Immutable Audit Log | Key Differentiator |
| **Phase 5** | Dashboard, Analytics & UX | Spend-by-category charts, SLA/pending indicators, timeline view, CSV export                                                   | Portfolio Polish   |
| **Phase 6** | Testing, Docker & Docs    | Unit/Integration tests, `docker-compose.yml`, Seed data, README with architecture diagrams & screenshots                      | Release Ready      |

---

## Detailed Phase Breakdown

### Phase 0: Project Plan & Architecture Review _(We are here)_

- Finalize feature scope (MVP vs. nice-to-haves).
- Review end-to-end **Expense & Approval Flowchart**.
- Review **RBAC Diagram & Permission Matrix**.
- Confirm database choice (SQL Server or PostgreSQL) and file storage strategy (local disk for dev / S3-compatible interface).

### Phase 1: Environment & Tech Stack Upgrade

- **Backend (**`backend/`**):**
  - Inspect existing `.NET 9` template structure (`HortNet`) and rename/refactor namespaces to `FinLedger`.
  - Upgrade target framework to `net10.0` and update NuGet packages (`EF Core 10`, `Swashbuckle`/`OpenAPI`, `FluentValidation`, etc.).
  - Set up global exception handling (`ProblemDetails`) and structured logging.
- **Frontend (**`angular/`**):**
  - Upgrade Angular 19 workspace (`angular/sample`) to **Angular 21**.
  - Configure standalone components, Signals-based state/services, route guards, and HTTP interceptors (Auth + Tenant + Error handling).
  - Set up UI styling / component library (e.g., Angular Material / Tailwind CSS — to be confirmed).
- **Infrastructure:**
  - Add `docker-compose.yml` for the database so local setup is one command.

### Phase 2: Multi-Tenancy & Authentication

- **Tenant Registration:** A new company signs up → creates a `Tenant` record + initial `TenantAdmin` user.
- **JWT Authentication:** Access token includes `UserId`, `TenantId`, `Email`, and `Role`.
- **Tenant Isolation:**
  - `ICurrentTenantService` extracts `TenantId` from `HttpContext.User`.
  - EF Core `ITenantEntity` interface + Global Query Filter (`e => e.TenantId == _currentTenant.Id`) ensures zero cross-company data leakage.
- **User Management:** `TenantAdmin` can create/invite users within their own tenant and assign roles (`Employee`, `Manager`, `Finance`, `TenantAdmin`).

### Phase 3: Expense Submission & Policy Configuration

- **Approval Policy Rules (**`TenantAdmin`**):**
  - Configure threshold rules per tenant (e.g., `<= $500` → Manager only; `> $500` → Manager + Finance; auto-flag above max limit).
- **Expense Categories:** Seed default categories (Travel, Meals, Software, Equipment, Other) + allow Admin customization.
- **Expense Creation (**`Employee`**):**
  - Reactive form with amount, currency, category, date, merchant, description, and receipt upload (`.pdf`, `.jpg`, `.png`).
  - Save as `Draft` or `Submit` directly.

### Phase 4: Approval State Machine & Audit Trail

- **Workflow State Machine:**
  - On `Submit`, the backend evaluates the tenant's active policy rule and transitions the expense to `PendingManager` (or `PendingFinance` if configured).
  - `Manager` approves → transitions to `PendingFinance` (if amount &gt; threshold) OR `Approved` (if within Manager limit).
  - `Finance` approves → transitions to `Approved` (and optionally `Reimbursed`).
  - Any approver can `Reject` with a mandatory comment → transitions to `Rejected` (Employee can edit & resubmit).
- **Immutable Audit Log:**
  - Every state transition records `ExpenseId`, `TenantId`, `ActorUserId`, `Action`, `FromStatus`, `ToStatus`, `Comment`, and `TimestampUtc`.

### Phase 5: Analytics Dashboard & User Experience

- **Role-Tailored Dashboards:**
  - **Employee:** My Expenses summary, status pills, visual approval timeline per expense.
  - **Manager / Finance:** Pending Approval Queue with quick receipt preview modal and one-click Approve / Reject.
  - **TenantAdmin / Finance:** Monthly spend trend, spend by category chart, top spenders, CSV export.

### Phase 6: Verification & Portfolio Packaging

- Backend unit tests for **Policy Engine** & **State Machine** transitions + integration tests for **Tenant Isolation**.
- Seed script (`DemoSeeder`) creating 2 sample tenants (`Acme Corp`, `Stark Labs`) with realistic expenses for instant demoing.
- Root `README.md` with architecture diagram, setup steps, and API documentation.
