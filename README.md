# Banking System 🏦

A full-stack banking app I built as a personal project. It started as a simple
login/dashboard exercise and grew into something much bigger - accounts, cards,
transfers with OTP verification, an investment page with live stock prices,
an AI financial assistant and document uploads.

The goal was to build something that feels like a real bank app, not a toy,
and to learn how the pieces of a production stack actually fit together.

## What it does

- **Auth** - register/login with JWT, OTP verification by email, auto-logout
- **Accounts & cards** - multiple accounts per user, create/freeze cards, spending limits
- **Transfers** - send money to other users by account number, email or phone.
  Protected by OTP codes
- **Investments** - live stock quotes (Polygon API), buy/sell a portfolio, and an
  AI advisor chat (works with Gemini or OpenAI through LangChain4j)
- **Documents** - upload files (stored in Cloudinary), download monthly PDF statements
- **Admin** - audit log of everything that happens (logins, transfers, failures)

## Stack

| Part | Tech |
|------|------|
| Frontend | React 18 + Vite, Tailwind CSS, Recharts |
| Backend | Java 23, Spring Boot 3.4, Spring Security (JWT) |
| Database | PostgreSQL |
| Other | Cloudinary & Firebase (file storage), LangChain4j (AI), iText (PDF) |

The repo is split into `backend/` and `frontend/`, each with its own build.

## Running it locally

You need: JDK 23+, Node.js, and PostgreSQL running locally.

**1. Database** - create a Postgres database called `banking_db`
(tables are created automatically on first run).

**2. Backend** (runs on port 9090):

```bash
cd backend
cp .env.example .env   # fill in your DB password + API keys
./mvnw spring-boot:run
```

**3. Frontend** (runs on port 5173):

```bash
cd frontend
npm install
npm run dev
```

Note: transfers ask for an OTP code. There is no real SMS provider connected,
so the code is printed in the backend console (look for "SMS SIMULATION").

There's also a Swagger UI at `http://localhost:9090/swagger-ui.html` if you want
to poke at the API directly.

## Tests

```bash
cd backend
./mvnw test
```

Covers the transfer logic (balance updates, insufficient funds, OTP checks),
registration/login, and the auth endpoints. Tests also run in GitHub Actions
on every push.

## Things I learned / decisions along the way

- Started with both MongoDB and PostgreSQL, then realized Mongo was only holding
  one small table of file metadata - so I consolidated everything into Postgres.
  One database is one less thing that can break.
- JWT lives in localStorage on the frontend. I know httpOnly cookies are the more
  secure option against XSS - it's on my list.
- `ddl-auto=update` is convenient for development but I added a `prod` profile
  that uses `validate` instead, so the schema can't change silently.

## What's next

- A separate Node.js service that watches transactions and flags suspicious
  activity (fraud monitoring)
- Move schema management to Flyway migrations
- Code-splitting on the frontend (the bundle is chunky)
