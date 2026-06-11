# Architecture

## System Overview

```
┌─────────────────────┐         ┌──────────────────────────────┐
│  React SPA (Vite)   │  HTTPS  │   Spring Boot API :9090      │
│  frontend/          ├────────▶│   backend/                   │
│  - Pages / Hooks    │  JWT    │                              │
│  - Axios client     │         │  Controller → Service → Repo │
│  - Context (Auth,   │         │                              │
│    Theme, Privacy)  │         └──────┬───────┬───────┬───────┘
└─────────────────────┘                │       │       │
                                       ▼       ▼       ▼
                                 PostgreSQL  MongoDB  External APIs
                                 (accounts,  (docs,   - Polygon (stocks)
                                  cards,      chat)   - OpenAI / Gemini (AI)
                                  txns,               - Cloudinary / Firebase
                                  users,                (file storage)
                                  audit)              - SMTP (OTP mail)

           ┌─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
             PLANNED: Node.js Fraud Monitor service
           │  (separate folder: fraud-monitor/)       │
             Consumes transaction events, flags
           │  suspicious activity                     │
           └─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

## Backend Layering (`backend/src/main/java/com/banking`)

| Package      | Responsibility                                                       |
|--------------|----------------------------------------------------------------------|
| `controller` | REST endpoints only — request/response mapping, no business logic    |
| `service`    | Business logic, transactions, orchestration of external APIs         |
| `repository` | Spring Data JPA (PostgreSQL) + Spring Data Mongo interfaces          |
| `model`      | JPA entities, Mongo documents, enums                                 |
| `dto`        | API request/response shapes (decoupled from entities)                |
| `security`   | JWT generation/validation, authentication filter, user details       |
| `config`     | Security chain, CORS, Firebase, AI agent wiring                      |
| `exception`  | `GlobalExceptionHandler` — consistent error responses                |

## Frontend Structure (`frontend/src`)

| Folder       | Responsibility                                          |
|--------------|---------------------------------------------------------|
| `pages/`     | Route-level views (Dashboard, Cards, Investments, …)    |
| `components/`| Reusable UI, grouped by domain (`investments/`, `common/`) |
| `context/`   | Cross-cutting state: Auth, Theme, Privacy               |
| `hooks/`     | Reusable logic: OTP, registration, settings             |
| `api/`       | Single Axios instance with JWT + error interceptors     |

## Key Decisions

- **Polyglot persistence:** PostgreSQL holds transactional banking data (strong consistency); MongoDB holds document metadata and AI chat history (flexible schema, no joins needed).
- **JWT (stateless) auth:** Token issued by `AuthService`, validated per-request in `JwtAuthenticationFilter`; frontend stores it and attaches it via an Axios request interceptor.
- **Switchable AI provider:** `SwitchableChatLanguageModel` selects OpenAI or Gemini at runtime via the `ai.provider` property — vendor lock-in avoided.
- **Secrets via `.env`:** Loaded at startup with dotenv-java and injected into Spring properties. `.env` and the Firebase service-account JSON live in `backend/` and are git-ignored; `.env.example` documents required keys.
- **Frontend/backend separation:** Independent folders, independent build tools (Maven / Vite). The Vite dev server proxies API calls; production would put both behind a reverse proxy.

## Known Gaps / Roadmap

1. **Schema migrations:** `ddl-auto=update` + ad-hoc SQL scripts (`backend/db/`) should be replaced with Flyway versioned migrations.
2. **Money as `BigDecimal` everywhere** — audit entities/DTOs to ensure no `double` is used for currency.
3. **Test coverage:** Only `CardServiceTest` exists. Priority: `TransactionService` (transfer atomicity), `AuthService`, and controller slice tests.
4. **Fraud monitoring service (planned):** A separate Node.js service (`fraud-monitor/`) that consumes transaction events and flags anomalies. Will be added only after the core system is stable.
5. **Frontend bundle:** single 1.1 MB chunk — introduce route-based code-splitting (`React.lazy`), no visual change.
6. **API documentation:** add springdoc-openapi for a generated Swagger UI.
