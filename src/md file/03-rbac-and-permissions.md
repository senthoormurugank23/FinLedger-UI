# FinLedger — RBAC Diagram & Permission Matrix

## 1. Role Hierarchy & Access Control Diagram

```mermaid
flowchart TB
    subgraph Tenant["Scoped to Single Tenant (TenantId from JWT)"]
        Admin["TenantAdmin"]
        Finance["Finance"]
        Manager["Manager"]
        Employee["Employee"]

        Admin -->|"Manages Users, Roles & Policies"| TenantConfig["Tenant Settings & Approval Rules"]
        Admin -->|"Views All"| Analytics["Company Spend Analytics"]

        Finance -->|"Reviews Tier-2 & Marks Paid"| FinQueue["Finance Approval Queue"]
        Finance -->|"Views All & Exports CSV"| Analytics

        Manager -->|"Reviews Direct Reports / Tier-1"| MgrQueue["Manager Approval Queue"]
        Manager -->|"Can also submit own"| OwnExp["Own Expenses & Receipts"]

        Employee -->|"Creates, Edits Drafts, Submits"| OwnExp
        Employee -->|"Tracks Status & Audit Timeline"| OwnExp
    end
```

---

## 2. Detailed Role-Based Permission Matrix

| Resource / Action | Employee | Manager | Finance | TenantAdmin |
|---|:---:|:---:|:---:|:---:|
| **Own Expenses** (Create, Edit Draft, Submit, Resubmit) | Yes | Yes | Yes | Yes |
| **View Own Expenses & Timeline** | Yes | Yes | Yes | Yes |
| **View Team / Pending Tier-1 Expenses** | No | Yes | Yes | Yes |
| **Approve / Reject at `PendingManager`** | No | Yes | No *(unless dual-role)* | Yes *(override)* |
| **Approve / Reject at `PendingFinance`** | No | No | Yes | Yes *(override)* |
| **Mark `Approved` Expense as `Reimbursed`** | No | No | Yes | Yes |
| **View All Tenant Expenses** | No | No | Yes | Yes |
| **Export Spend Reports (CSV)** | No | No | Yes | Yes |
| **Manage Expense Categories** | No | No | Read | Full CRUD |
| **Configure Approval Policy Thresholds** | No | No | Read | Full CRUD |
| **Invite / Deactivate Users & Assign Roles** | No | No | No | Full CRUD |
| **View Immutable Audit Logs** | Own Expenses | Team Expenses | All Tenant | All Tenant |

---

## 3. Guardrails & Business Rules (Important for Interviews)

1. **No Self-Approval:** A `Manager` or `TenantAdmin` **cannot** approve their own submitted expense (`Expense.SubmittedByUserId != CurrentUser.Id`). It must route to another Manager, Finance, or Admin.
2. **Mandatory Rejection Reason:** Transitioning any expense to `Rejected` requires a non-empty `Comment` (logged in the Audit Log).
3. **Tenant Boundary Enforcement:** Even a `TenantAdmin` can only view/manage users and expenses within their own `TenantId`.
4. **Immutable Audit Trail:** No role—not even `TenantAdmin`—can edit or delete entries in `ExpenseAuditLogs`.
