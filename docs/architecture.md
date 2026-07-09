# HCP CRM Architectural Specification

This document details the components and configurations established for the pharmaceutical CRM platform.

## 🔐 Authentication & Session Flow

The app implements a **Stateless JWT Authentication Flow** with automatic refresh token rotation:

```mermaid
sequenceDiagram
    participant User as Rep Client (React)
    participant API as FastAPI Gateway
    participant DB as PostgreSQL Database

    User->>API: POST /auth/login (email, password)
    API->>DB: Fetch user matching email
    DB-->>API: User details
    API->>API: Validate password (bcrypt)
    API-->>User: Return { access_token, refresh_token }
    
    Note over User, API: Token Expired (401 Response)
    
    User->>API: POST /auth/refresh?refresh_token=...
    API->>API: Validate refresh token claims
    API-->>User: Issue { access_token, refresh_token } (rotated)
```

1. **Password Protection**: User passwords are encrypted on creation using **Bcrypt** with dynamic salting. Raw strings are never stored.
2. **Access Token**: Short-lived (30 minutes) containing client identifier and role scope. Sent in the `Authorization: Bearer <token>` header.
3. **Refresh Token**: Long-lived (7 days) utilized to query `/auth/refresh` on expired access token responses.

---

## 🤖 AI Search Flow (LangGraph)

The NLP inquiry copilot utilizes a directed acyclic graph built via LangGraph:

```mermaid
graph TD
    User([User Query]) --> Analyzer[intent_analyzer Node]
    Analyzer --> Retriever[database_retriever Node]
    Retriever --> Generator[response_generator Node]
    Generator --> Response([Markdown Response])
```

- **`intent_analyzer`**: Standardizes inputs (parsing search keywords, targeted clinicians, or timeline summaries).
- **`database_retriever`**: Dynamically Queries relevant schemas based on parsed intent variables.
- **`response_generator`**: Renders summaries containing HCP names, specialties, contact details, and follow-ups.
