# 🏦 Full-Stack Banking System

A modern, secure banking platform simulating real-world financial operations: accounts, cards, transfers, an investment portfolio with live stock data, AI-powered financial chat, and document management.

![Project Status](https://img.shields.io/badge/Status-Active-success)
![License](https://img.shields.io/badge/License-MIT-blue)

## 📁 Repository Structure

```
banking-system/
├── backend/          # Spring Boot REST API (Java 23, Maven)
│   ├── src/          # Application code + tests
│   ├── db/           # One-off SQL migration scripts
│   └── .env.example  # Required environment variables (copy to .env)
├── frontend/         # React SPA (Vite + Tailwind CSS)
└── docs/             # Architecture documentation
```

## 🚀 Tech Stack

* **Frontend:** React 18 (Vite), Tailwind CSS, React Router, Axios, Recharts, Framer Motion.
* **Backend:** Java 23, Spring Boot 3.4, Spring Security (JWT), Spring Data JPA, LangChain4j (OpenAI / Gemini).
* **Data:** PostgreSQL (core banking), MongoDB (document metadata / chat), Cloudinary & Firebase Storage (files).
* **Tools:** Maven (wrapper included), npm, Git.

## ✨ Key Features

* **🔐 Secure Authentication:** Login/Register with JWT, OTP email verification, auto-logout.
* **💳 Card & Account Management:** Multiple accounts and cards backed by PostgreSQL.
* **🔄 Transfers & History:** Payees, transactions, and PDF statement generation.
* **📈 Investments:** Live stock quotes (Polygon API), portfolio tracking, AI investment advisor.
* **🤖 AI Chat:** Switchable LLM provider (OpenAI / Gemini) via LangChain4j.
* **🗂️ Documents:** Upload and manage files via Cloudinary / Firebase.
* **🛡️ Admin & Audit:** Role-based access and audit logging.

## 🛠️ Installation & Setup

### Prerequisites
* Node.js & npm
* JDK 23+
* PostgreSQL (and MongoDB for document/chat features)

### 1. Database
Create a PostgreSQL database named `banking_db`. The schema is managed by JPA (`ddl-auto=update`).

### 2. Backend (Spring Boot, port 9090)
```bash
cd backend
cp .env.example .env   # fill in your credentials
./mvnw spring-boot:run
```

### 3. Frontend (React, port 5173)
```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` and `/auth` to `http://localhost:9090`.

## 📖 Documentation

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the system design, data flow, and architectural decisions.
