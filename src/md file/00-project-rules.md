# FinLedger — Project Rules & Coding Standards

All development across **.NET 10 (Backend)** and **Angular 21 (Frontend)** must strictly follow these rules:

---

### 1. Readable & Understandable Code
- Use clear, descriptive names for classes, methods, variables, and components.
- Keep functions focused and avoid unnecessary over-engineering or cryptic shorthand.

### 2. Strict Commenting Limit
- **Small functions:** Maximum **1 line** of comment explaining its purpose.
- **Large functions:** Maximum **2 lines** of comments — **never more than 2 lines**.
- Do not add redundant comments on obvious lines.

### 3. Strictly Typed API Models in Angular (No `any`)
- Always define TypeScript `interface` / `model` types for every API request and response.
- **Never use `any`** for API payloads, responses, or component state.

### 4. Mobile-First / Mobile Responsive UI
- Every Angular Material page, table, form, and dialog must work cleanly on both desktop and mobile viewports (responsive layouts, wrapping toolbars, scrollable/card-friendly tables, adaptive sidenav).

### 5. Database Migrations (User-Only)
- **Do NOT create, generate, or execute EF Core migration files (`dotnet ef migrations add` / `dotnet ef database update`).**
- Entity models, `DbContext`, and entity configurations may be written/updated in code, and the **user** will run all migration commands manually.
