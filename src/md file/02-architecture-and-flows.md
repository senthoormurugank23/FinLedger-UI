# FinLedger — Architecture & Workflow Flowcharts

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Angular 21 + Material SPA"]
        UI["Feature Modules (Expenses, Approvals, Admin)"]
        Guard["Auth & Role Guards"]
        Interceptor["JWT & Error Interceptor"]
    end

    subgraph API[".NET 10 Web API"]
        Controllers["Controllers / Endpoints"]
        TenantSvc["ICurrentTenantService (TenantId + Currency)"]
        Workflow["Approval State Machine & Policy Engine"]
        EFCore["EF Core 10 (Global Tenant Query Filters)"]
        Storage["IFileStorageService (Local in Dev / R2 or Supabase in Prod)"]
    end

    subgraph Data["Data Layer"]
        DB[("PostgreSQL")]
        Files[("Local Disk (Dev) / Cloud Object Storage (Prod)")]
    end

    UI --> Guard --> Interceptor --> Controllers
    Controllers --> TenantSvc
    Controllers --> Workflow
    Workflow --> EFCore
    Controllers --> Storage
    EFCore --> DB
    Storage --> Files
```

---

## 2. End-to-End Expense & Approval Workflow Flowchart

```mermaid
flowchart TD
    Start(["Employee creates Expense"]) --> Draft["Status: Draft"]
    Draft -->|"Saves Draft"| Draft
    Draft -->|"Clicks Submit + Uploads Receipt"| Validate{"Validates Fields & Receipt?"}
    Validate -->|"Invalid"| Draft
    Validate -->|"Valid"| EvalPolicy["Policy Engine evaluates Amount vs Tenant Rules"]

    EvalPolicy -->|"Amount <= Manager Limit"| PendingMgr["Status: PendingManager"]
    EvalPolicy -->|"Amount > Manager Limit (2-Step)"| PendingMgr

    PendingMgr --> MgrDecision{"Manager Action"}
    MgrDecision -->|"Reject (Reason Required)"| Rejected["Status: Rejected"]
    MgrDecision -->|"Approve"| CheckTier{"Requires Finance Approval?"}

    CheckTier -->|"No (Within Limit)"| Approved["Status: Approved"]
    CheckTier -->|"Yes (Over Threshold)"| PendingFin["Status: PendingFinance"]

    PendingFin --> FinDecision{"Finance Action"}
    FinDecision -->|"Reject (Reason Required)"| Rejected
    FinDecision -->|"Approve"| Approved

    Approved -->|"Finance marks Paid"| Reimbursed["Status: Reimbursed"]
    Rejected -->|"Employee edits & resubmits"| EvalPolicy

    %% Audit logging side-effect
    PendingMgr -.->|"Writes Record"| Audit[("Immutable Audit Log")]
    PendingFin -.->|"Writes Record"| Audit
    Approved -.->|"Writes Record"| Audit
    Rejected -.->|"Writes Record"| Audit
    Reimbursed -.->|"Writes Record"| Audit
```

---

## 3. Multi-Tenant Data Isolation Flow

```mermaid
sequenceDiagram
    participant U as User (Tenant A)
    participant NG as Angular 21 App
    participant API as .NET 10 API
    participant EF as EF Core Global Filter
    participant DB as Database

    U->>NG: Login (email + password)
    NG->>API: POST /api/auth/login
    API->>DB: Verify User & Tenant
    API-->>NG: JWT (UserId, TenantId=A, Role=Manager)

    U->>NG: Open Approval Queue
    NG->>API: GET /api/expenses/pending (Bearer JWT)
    API->>API: Extract TenantId=A into ICurrentTenantService
    API->>EF: Query Expenses WHERE Status = PendingManager
    EF->>DB: SELECT * FROM Expenses WHERE TenantId = 'A' AND Status = 'PendingManager'
    DB-->>API: Returns ONLY Tenant A rows
    API-->>NG: 200 OK (Tenant A Expenses)
```
