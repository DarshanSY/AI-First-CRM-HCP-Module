# Veeva Clinical Suite: AI-First HCP CRM

An AI-First Customer Relationship Management (CRM) platform designed specifically for pharmaceutical sales representatives and medical science liaisons. This suite features advanced clinical database management, natural language interaction parsing, and an intelligent co-pilot driven by **FastAPI**, **React 19**, and **LangGraph**.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19, React Router DOM (v6), Axios (with automatic JWT refresh rotation interceptors)
- **State Management**: Redux Toolkit (auth, doctors)
- **Form Control**: React Hook Form (validation & error styling)
- **Design System**: Material UI v5 (custom dark/light clinical themes, responsive sidebar drawer, skeletons, custom dialogs, empty states, and toast notifications)

### Backend
- **Framework**: FastAPI (Python 3.10/3.11)
- **Database ORM**: SQLAlchemy 2.0 (with SQLite testing fallback and PostgreSQL pool management)
- **Migration Engine**: Alembic
- **Security**: JWT tokens, bcrypt encryption, SQL Injection protection, and custom in-memory Rate Limiting middleware (100 requests/min per IP)
- **AI Agent Orchestrator**: LangGraph & LangChain (using Groq LLM API with local rule-based fallbacks if keys are absent)
- **Test Runner**: Pytest (with SQLite memory isolated fixtures)

---

## 📂 Project Architecture

```text
crm-ai/
├── backend/
│   ├── app/
│   │   ├── api/            # API Route endpoints (auth, doctors, interactions, products, ai)
│   │   ├── core/           # Security, configuration settings, rate limiting, logging, database
│   │   ├── models/         # SQLAlchemy models (User, Doctor, Interaction, Product, ActivityLog)
│   │   ├── schemas/        # Pydantic schemas (validations, strict constraints, types)
│   │   ├── services/       # AI service integrations
│   │   ├── langgraph/      # LangGraph state machine definitions (graph, nodes, state, memory, tools)
│   │   └── main.py         # Application entrypoint & middleware registration
│   ├── tests/              # Pytest test suite (auth, doctors, interactions, rate limiter)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios API client setup
│   │   ├── components/     # Reusable layout and custom UI parts (drawers, dialogs, empty states, skeletons)
│   │   ├── pages/          # Auth, dashboard, targets management, historical logs, settings, error pages
│   │   ├── store/          # Redux slices
│   │   ├── tests/          # Jest/Vitest unit tests for Redux slices
│   │   ├── App.jsx         # Routes definition
│   │   ├── theme.js        # Theme palette and typography custom styling
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 📊 System Architecture Diagram

```mermaid
graph TD
    User([User Rep / Admin]) -->|Interacts| FE[React 19 / Redux / MUI Frontend]
    FE -->|API Requests / JWT| BE[FastAPI Backend Engine]
    BE -->|Query / Parameterized SQL| DB[(PostgreSQL Database)]
    BE -->|Invokes StateGraph| LG[LangGraph AI Agent workflow]
    LG -->|Executes LLM Prompt| Groq[Groq API / LLM Models]
    LG -->|Gathers context data| DB
```

---

## 🤖 LangGraph Agent Flowchart

The CRM Dashboard AI Assistant leverages a stateful, cyclic workflow built with LangGraph:

```mermaid
graph TD
    Start([User Query Input]) --> ID[intent_detector Node]
    ID -->|Analyzes query using LLM| TE[tool_executor Node]
    TE -->|Determines tool mapping| ToolChoice{Chosen Tool?}
    ToolChoice -->|Retrieve Doctor List| TD[retrieve_history_tool]
    ToolChoice -->|Log Interaction| LI[log_interaction_tool]
    ToolChoice -->|Edit Interaction| EI[edit_interaction_tool]
    ToolChoice -->|General Query| GQ[general_chat_tool]
    TD & LI & EI & GQ -->|Executes DB query or returns results| RG[response_generator Node]
    RG -->|Synthesizes response using LLM| Finish([Markdown Output Response])
```

1. **`intent_detector`**: Reads user prompts and classifies intention (search doctors, summarize interaction logs, edit detailing notes).
2. **`tool_executor`**: Dynamically binds filters and triggers the appropriate database access tool.
3. **`response_generator`**: Compiles database logs into structured clinical briefing summaries.

---

## 🔐 Configuration & Environment Variables

Create a `.env` file in the root directory. Copy the structure from `.env.example`:

| Environment Variable | Description | Default / Example |
|---|---|---|
| `POSTGRES_USER` | PostgreSQL superuser username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL superuser password | `postgres` |
| `POSTGRES_DB` | Production database schema name | `crm_db` |
| `POSTGRES_HOST` | Database host name inside Docker | `db` |
| `POSTGRES_PORT` | Database connection port | `5432` |
| `DATABASE_URL` | SQLAlchemy connection string | `postgresql://postgres:postgres@db:5432/crm_db` |
| `JWT_SECRET_KEY` | Key to sign OAuth2 access tokens | *change this in production* |
| `JWT_REFRESH_SECRET_KEY` | Key to sign OAuth2 refresh tokens | *change this in production* |
| `ALGORITHM` | JWT Signature crypt algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES`| Expiry window for access tokens | `30` |
| `REFRESH_TOKEN_EXPIRE_MINUTES`| Expiry window for refresh tokens | `10080` (7 Days) |
| `GROQ_API_KEY` | API Key for Groq Cloud LLM queries | `gsk_your_key` |

---

## 🛠️ API Documentation Summary

You can access interactive API specs (Swagger UI) at `http://localhost:8000/docs` when running the backend.

### 🔑 Authentication (`/api/v1/auth`)
- **`POST /register`**: Registers a new representative. Expects body constraints: email, full_name, role (`admin` or `sales_rep`), and password.
- **`POST /login`**: Validates credentials. Returns `access_token` and `refresh_token`.
- **`POST /refresh`**: Generates a new access token using a valid refresh token.
- **`GET /me`**: Retrieves the logged-in profile context.
- **`GET /logs`**: Retrieves audit logs (restricted to `admin` role).

### 🩺 Healthcare Professionals (`/api/v1/doctors`)
- **`GET /`**: Lists all doctors. Supports filters for `specialty` and `territory`.
- **`POST /`**: Creates a new doctor profile (restricted to `admin` role). Strict schema constraints are enforced.
- **`GET /{doctor_id}`**: Retrieves single doctor target card details.
- **`PUT /{doctor_id}`**: Updates doctor details (restricted to `admin` role).
- **`DELETE /{doctor_id}`**: Deletes doctor profile (restricted to `admin` role).

### 📅 Interaction Logs (`/api/v1/interactions`)
- **`GET /`**: Lists detailing meeting logs.
- **`POST /`**: Logs a new meeting (in-person, virtual, phone, email) with products and next steps.
- **`PUT /{interaction_id}`**: Edits a detailing log (ownership constrained to creator unless admin).
- **`DELETE /{interaction_id}`**: Deletes a detailing log (ownership constrained to creator unless admin).

### 🤖 AI Services (`/api/v1/ai`)
- **`POST /query`**: Invokes the LangGraph state machine.
- **`POST /extract`**: Extracts structured entities (physician, hospital, products, action items) from messy text notes to pre-fill logs.

---

## 🚀 Running the CRM Stack

### Running via Docker Compose (Recommended)
1. Set up the local `.env` configuration file:
   ```bash
   cp .env.example .env
   ```
2. Launch the services:
   ```bash
   docker compose up --build
   ```
3. Open `http://localhost:3000` in your web browser.

### Running Locally (Development Mode)
#### 1. Backend setup
1. Navigate to backend, build virtual env, and install dependencies:
   ```bash
   cd backend
   python -m venv venv
   # Windows activation:
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```
2. Launch database migrations and seed schemas (convenience table initialization executes on startup).
3. Start the hot-reload uvicorn development server:
   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

#### 2. Frontend setup
1. Navigate to frontend folder and install dependencies:
   ```bash
   cd frontend
   npm install --legacy-peer-deps
   ```
2. Launch Vitest/Jest unit tests:
   ```bash
   npm run test
   ```
3. Start Vite dev server:
   ```bash
   npm run dev
   ```
4. Access client workspace at `http://localhost:3000`.

---

## 🧪 Running Automated Tests
The backend contains a test suite demonstrating SQLite memory isolation setups.
Navigate to the backend directory and run:
```bash
cd backend
pytest
```

---

## 📸 Interface Screenshots

*(Placeholders for workspace screenshots demonstrating production layouts)*

| Dashboard Performance Graphs | HCP Targets Catalog Grid |
|---|---|
| ![Dashboard Layout](https://via.placeholder.com/600x350.png?text=Veeva+CRM+Aesthetics+Dashboard+KPIs) | ![HCP Grid List](https://via.placeholder.com/600x350.png?text=Target+HCPs+Table+List+With+Drawer) |

| AI-Powered Extraction Log | Audit Logs (Admin Portal) |
|---|---|
| ![Form Fill](https://via.placeholder.com/600x350.png?text=Natural+Language+Autofill+Interaction+Form) | ![Admin Panel](https://via.placeholder.com/600x350.png?text=System+Audit+Logs+Access+Logs) |
