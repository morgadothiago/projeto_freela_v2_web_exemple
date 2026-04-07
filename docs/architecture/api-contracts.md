# API Contracts — Freela API v2

> **Source of truth for the frontend team.**
> This document reflects the actual NestJS 11 + Fastify API v2 implementation.
> The old Express.js v1 API is fully retired — all contracts described here are v2-only.
>
> Swagger UI available at `GET /docs` (non-production or `SWAGGER_ENABLED=true`).

---

## Table of Contents

1. [Global Conventions](#1-global-conventions)
2. [Authentication — Users](#2-authentication--users)
3. [Authentication — Admins](#3-authentication--admins)
4. [User Profile](#4-user-profile)
5. [Cities](#5-cities)
6. [Payments](#6-payments)
7. [Notifications](#7-notifications)
8. [Health](#8-health)
9. [Bares & Restaurantes — Contractors](#9-bares--restaurantes--contractors)
10. [Bares & Restaurantes — Providers](#10-bares--restaurantes--providers)
11. [Bares & Restaurantes — Vacancies](#11-bares--restaurantes--vacancies)
12. [Bares & Restaurantes — Candidacies](#12-bares--restaurantes--candidacies)
13. [Bares & Restaurantes — Jobs](#13-bares--restaurantes--jobs)
14. [Bares & Restaurantes — Check-ins](#14-bares--restaurantes--check-ins)
15. [Bares & Restaurantes — Check-outs](#15-bares--restaurantes--check-outs)
16. [Bares & Restaurantes — Feedbacks](#16-bares--restaurantes--feedbacks)
17. [Bares & Restaurantes — Admin](#17-bares--restaurantes--admin)
18. [Freela em Casa — Contractors](#18-freela-em-casa--contractors)
19. [Freela em Casa — Providers](#19-freela-em-casa--providers)
20. [Freela em Casa — Vacancies](#20-freela-em-casa--vacancies)
21. [Freela em Casa — Candidacies](#21-freela-em-casa--candidacies)
22. [Freela em Casa — Jobs](#22-freela-em-casa--jobs)
23. [Freela em Casa — Check-ins](#23-freela-em-casa--check-ins)
24. [Freela em Casa — Check-outs](#24-freela-em-casa--check-outs)
25. [Freela em Casa — Feedbacks](#25-freela-em-casa--feedbacks)
26. [Freela em Casa — Admin](#26-freela-em-casa--admin)

---

## 1. Global Conventions

### Base URL

| Environment | URL |
|-------------|-----|
| Local       | `http://localhost:3000` |
| Staging     | _(to be defined by backend team)_ |
| Production  | _(to be defined by backend team)_ |

> All routes are prefixed with `/v1/` **except** `/health` and `/docs`.

### Authentication

All protected endpoints require a Bearer JWT in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

**JWT payload (`AccessTokenPayload`):**
```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "type": "user" | "admin"
}
```

> ⚠️ There is **no `role` field** (`contractor`/`provider`) in the JWT. Role is determined by product module context.

### Auth Session Payload (login / refresh / google-connect)

Os endpoints de sessão retornam um payload de sessão com tokens + estado de onboarding:

```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "userType": "provider"
  },
  "onboarding": {
    "isPending": true,
    "nextStep": "CREATE_PROVIDER_OR_CONTRACTOR_PROFILE"
  }
}
```

| Campo | Tipo | Observações |
|-------|------|-------------|
| `accessToken` | string | JWT de acesso |
| `refreshToken` | string | JWT de refresh |
| `user.id` | string (UUID) | identificador do usuário |
| `user.email` | string | email do usuário |
| `user.userType` | `"provider" \| "contractor" \| null` | persona atual da conta (pode ser `null` no primeiro acesso) |
| `onboarding.isPending` | boolean | `true` quando onboarding obrigatório ainda não foi concluído |
| `onboarding.nextStep` | `"CREATE_PROVIDER_OR_CONTRACTOR_PROFILE" \| null` | próximo passo obrigatório de onboarding |

> Durante a migração, nunca inferir persona apenas por dados locais. Priorizar `user.userType` e `onboarding` retornados pela API.

### Response Envelope

**Success:**
```json
{ "data": <payload> }
```

**Error:**
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

> ⚠️ There is **no** `success`, `message` or `status` wrapper field in successful responses.

### Validation

- Global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`
- Invalid body → `400 Bad Request` with error envelope
- Missing auth → `401 Unauthorized`
- Forbidden action → `403 Forbidden`
- Not found → `404 Not Found`

### Semantic Business Errors

Algumas rotas de negócio protegidas podem retornar erro semântico de onboarding:

```json
{
  "error": {
    "code": "PROFILE_ONBOARDING_REQUIRED",
    "message": "Profile onboarding is required before accessing this resource."
  }
}
```

**HTTP status:** `403 Forbidden`

**Comportamento esperado no frontend:**
- invalidar estado de persona inconsistente (se necessário)
- redirecionar para fluxo de onboarding
- evitar retry automático da mesma rota de negócio sem concluir onboarding

### Rate Limiting

- Global: **100 requests / 60 seconds** per IP (ThrottlerModule)
- Exceeded → `429 Too Many Requests`

### File Uploads

- Content-Type: `multipart/form-data`
- File field name: `file`
- Optional body field: `imageType` (`"avatar"` | `"photo"`)
- Allowed MIME types: `image/jpeg`, `image/png`, `image/gif`
- Max size: **5 MB**

---

## 2. Authentication — Users

**Controller prefix:** `v1/users`

---

### POST /v1/users/register

Register a new user. Returns a `TokenPair` on success.

**Auth:** None

**Request body:**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "secret123",
  "phoneNumber": "11999999999"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `name` | string | ✅ | |
| `email` | string | ✅ | must be valid email |
| `password` | string | ✅ | |
| `phoneNumber` | string | ❌ | optional |

**Response 201:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** 400, 409 (email already in use)

---

### POST /v1/users/login

Authenticate a user. Returns an auth session payload.

**Auth:** None

**Request body:**
```json
{
  "email": "joao@example.com",
  "password": "secret123"
}
```

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "user-uuid",
      "email": "joao@example.com",
      "userType": "provider"
    },
    "onboarding": {
      "isPending": false,
      "nextStep": null
    }
  }
}
```

**Errors:** 400, 401

---

### POST /v1/users/auth/refresh

Refresh the access token using a refresh token and returns updated session context.

**Auth:** None

**Request body:**
```json
{
  "refreshToken": "eyJ..."
}
```

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "user-uuid",
      "email": "joao@example.com",
      "userType": "contractor"
    },
    "onboarding": {
      "isPending": false,
      "nextStep": null
    }
  }
}
```

**Errors:** 400, 401

---

### POST /v1/users/google/connect

Connect or log in via Google OAuth. Returns auth session payload.

**Auth:** None

**Request body:**
```json
{
  "googleId": "google-sub-id",
  "email": "joao@gmail.com",
  "name": "João Silva"
}
```

| Field | Type | Required |
|-------|------|----------|
| `googleId` | string | ✅ |
| `email` | string | ✅ |
| `name` | string | ❌ |

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "user-uuid",
      "email": "joao@gmail.com",
      "userType": null
    },
    "onboarding": {
      "isPending": true,
      "nextStep": "CREATE_PROVIDER_OR_CONTRACTOR_PROFILE"
    }
  }
}
```

**Errors:** 400

---

### POST /v1/users/confirm-email

Confirm user email with a verification code.

**Auth:** None

**Request body:**
```json
{
  "email": "joao@example.com",
  "code": "123456"
}
```

**Response 200:**
```json
{
  "data": { "message": "Email confirmed." }
}
```

**Errors:** 400, 404

---

### GET /v1/users/generate-email-confirmation-code/:email

Request a new email confirmation code.

**Auth:** None

**Path param:** `email` — the user's email address

**Response 200:**
```json
{
  "data": { "message": "Confirmation code sent." }
}
```

**Errors:** 404

---

## 3. Authentication — Admins

**Controller prefix:** `v1/admins`

---

### POST /v1/admins/register

Register a new admin account.

**Auth:** None

**Request body:**
```json
{
  "name": "Admin Name",
  "email": "admin@example.com",
  "password": "secret123"
}
```

**Response 201:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** 400, 409

---

### POST /v1/admins/login

Authenticate an admin. Returns a `TokenPair`.

**Auth:** None

**Request body:**
```json
{
  "email": "admin@example.com",
  "password": "secret123"
}
```

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** 400, 401

---

### POST /v1/admins/auth/refresh

Refresh admin access token.

**Auth:** None

**Request body:**
```json
{
  "refreshToken": "eyJ..."
}
```

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** 400, 401

---

### POST /v1/admins/confirm-email

Confirm admin email with code.

**Auth:** None

**Request body:**
```json
{
  "email": "admin@example.com",
  "code": "123456"
}
```

**Response 200:**
```json
{
  "data": { "message": "Email confirmed." }
}
```

**Errors:** 400, 404

---

### GET /v1/admins/generate-email-confirmation-code/:email

Request a new admin email confirmation code.

**Auth:** None

**Path param:** `email`

**Response 200:**
```json
{
  "data": { "message": "Confirmation code sent." }
}
```

**Errors:** 404

---

### POST /v1/admins/google/connect

Connect or log in admin via Google OAuth.

**Auth:** None

**Request body:**
```json
{
  "googleId": "google-sub-id",
  "email": "admin@gmail.com",
  "name": "Admin Name"
}
```

**Response 200:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** 400

---

## 4. User Profile

**Controller prefix:** `v1/users`

---

### GET /v1/users/me

Get the current authenticated user's profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": {
    "id": "profile-uuid",
    "userId": "user-uuid",
    "name": "João Silva",
    "phone": "11999999999",
    "avatarUrl": "https://...",
    "cityId": "city-uuid",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Errors:** 401

---

### GET /v1/users/:id

Get a user profile by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — user UUID

**Response 200:**
```json
{
  "data": {
    "id": "profile-uuid",
    "userId": "user-uuid",
    "name": "João Silva",
    "phone": "11999999999",
    "avatarUrl": "https://...",
    "cityId": "city-uuid",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Errors:** 401, 404

---

### PUT /v1/users

Update the current authenticated user's profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "name": "João Silva",
  "phone": "11999999999",
  "avatarUrl": "https://...",
  "cityId": "city-uuid"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `name` | string | ❌ | optional update |
| `phone` | string | ❌ | optional update |
| `avatarUrl` | string | ❌ | optional update |
| `cityId` | string (UUID) | ❌ | optional update |

**Response 200:**
```json
{
  "data": {
    "id": "profile-uuid",
    "userId": "user-uuid",
    "name": "João Silva",
    "phone": "11999999999",
    "avatarUrl": "https://...",
    "cityId": "city-uuid",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Errors:** 400, 401

---

### PATCH /v1/users/:id/disable

Disable a user account. **Admin only.**

**Auth:** `JwtAdminGuard` (Bearer — admin token)

**Path param:** `id` — user UUID

**Response 200:**
```json
{
  "data": { "message": "User disabled." }
}
```

**Errors:** 401, 403, 404

---

## 5. Cities

**Controller prefix:** `v1/cities`

Global endpoint returning all available cities — shared across both products.

---

### GET /v1/cities

List all cities.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    {
      "id": "city-uuid",
      "name": "São Paulo",
      "state": "SP"
    }
  ]
}
```

**Errors:** 401

---

## 6. Payments

**Controller prefix:** `v1/payments`

---

### POST /v1/payments/job

Submit payment for a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid",
  "value": 15000,
  "comment": "Pagamento referente ao serviço"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobId` | string | ✅ | |
| `value` | number | ✅ | amount **in cents** |
| `comment` | string | ❌ | optional |

**Response 201:**
```json
{
  "data": { "message": "Payment submitted." }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/payments/vacancy

Submit payment for a vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "vacancyId": "vacancy-uuid",
  "value": 15000,
  "comment": "Pagamento referente à vaga"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `vacancyId` | string | ✅ | |
| `value` | number | ✅ | amount **in cents** |
| `comment` | string | ❌ | optional |

**Response 201:**
```json
{
  "data": { "message": "Payment submitted." }
}
```

**Errors:** 400, 401, 404

---

## 7. Notifications

### User Notifications

**Controller prefix:** `v1/users/notifications`

#### POST /v1/users/notifications/subscribe

Subscribe the current user to push notifications.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "endpoint": "https://fcm.googleapis.com/...",
  "p256dhKey": "BNcRdreALRFXTkOOUHK...",
  "authKey": "tBHItJI5svbpez7KI4CCXg=="
}
```

**Response 201:**
```json
{
  "data": { "message": "Subscribed." }
}
```

**Errors:** 400, 401

---

#### DELETE /v1/users/notifications/unsubscribe

Unsubscribe the current user from push notifications.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "endpoint": "https://fcm.googleapis.com/..."
}
```

**Response 200:**
```json
{
  "data": { "message": "Unsubscribed." }
}
```

**Errors:** 400, 401

---

### Admin Notifications

**Controller prefix:** `v1/admins/notifications`

#### POST /v1/admins/notifications/subscribe

Subscribe an admin to push notifications.

**Auth:** `JwtAdminGuard` (Bearer — admin token)

**Request body:**
```json
{
  "endpoint": "https://fcm.googleapis.com/...",
  "p256dhKey": "BNcRdreALRFXTkOOUHK...",
  "authKey": "tBHItJI5svbpez7KI4CCXg=="
}
```

**Response 201:**
```json
{
  "data": { "message": "Subscribed." }
}
```

**Errors:** 400, 401

---

#### DELETE /v1/admins/notifications/unsubscribe

Unsubscribe an admin from push notifications.

**Auth:** `JwtAdminGuard` (Bearer — admin token)

**Request body:**
```json
{
  "endpoint": "https://fcm.googleapis.com/..."
}
```

**Response 200:**
```json
{
  "data": { "message": "Unsubscribed." }
}
```

**Errors:** 400, 401

---

## 8. Health

### GET /health

Health check. No authentication required.

**Auth:** None

**Response 200:**
```json
{
  "status": "OK",
  "timestamp": "2026-04-01T12:00:00.000Z"
}
```

> Note: This endpoint does NOT wrap the response in `{ "data": ... }`.

---

---

# Bares & Restaurantes Module

**Route prefix:** `/v1/bars-restaurants/`

---

## 9. Bares & Restaurantes — Contractors

**Controller prefix:** `v1/bars-restaurants/contractors`

---

### POST /v1/bars-restaurants/contractors

Create a contractor profile for Bares & Restaurantes.

**Auth:** `JwtAuthGuard` (Bearer) — userId from token

**Content-Type:** `multipart/form-data` (file upload optional) or `application/json`

**Request body / form fields:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `companyName` | string | ❌ | 2–120 chars |
| `document` | string | ❌ | CPF or CNPJ |
| `segment` | string | ❌ | e.g. "bar", "restaurante" |
| `cityId` | string (UUID) | ❌ | |
| `avatarUrl` | string | ❌ | ignored if `file` is provided |
| `file` | binary | ❌ | avatar image (JPG/PNG/GIF, max 5MB) |
| `imageType` | string | ❌ | `"avatar"` or `"photo"` |

**Response 201:**
```json
{
  "data": {
    "id": "contractor-uuid",
    "userId": "user-uuid",
    "companyName": "Bar do João",
    "document": "12345678000100",
    "segment": "bar",
    "cityId": "city-uuid",
    "avatarUrl": "https://..."
  }
}
```

**Errors:** 400, 401

---

### PUT /v1/bars-restaurants/contractors

Update current user's contractor profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Content-Type:** `multipart/form-data` or `application/json`

**Request body / form fields:** Same as POST above (all optional).

**Response 200:**
```json
{
  "data": { "id": "contractor-uuid", "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/contractors/cities

List cities available for BR contractors.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    { "id": "city-uuid", "name": "São Paulo", "state": "SP" }
  ]
}
```

**Errors:** 401

---

### GET /v1/bars-restaurants/contractors/:id

Get a contractor by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — contractor UUID

**Response 200:**
```json
{
  "data": {
    "id": "contractor-uuid",
    "userId": "user-uuid",
    "companyName": "Bar do João",
    "segment": "bar",
    "cityId": "city-uuid",
    "avatarUrl": "https://..."
  }
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/contractors/:id/credit-cards

List credit cards for a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    {
      "id": "card-uuid",
      "lastFour": "4242",
      "brand": "VISA",
      "token": "tok_123"
    }
  ]
}
```

**Errors:** 401, 404

---

### POST /v1/bars-restaurants/contractors/credit-cards

Add a credit card (tokenized) to a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "lastFour": "4242",
  "brand": "VISA",
  "token": "tok_123"
}
```

**Response 201:**
```json
{
  "data": { "message": "Credit card added." }
}
```

**Errors:** 400, 401

---

### DELETE /v1/bars-restaurants/contractors/credit-cards

Remove a credit card from a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "cardId": "card-uuid"
}
```

**Response 200:**
```json
{
  "data": { "message": "Credit card removed." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/contractors/:id/vacancies

List vacancies created by a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/contractors/:id/future-jobs

List future (scheduled) jobs for a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

### GET /v1/bars-restaurants/contractors/:id/active-jobs

List active (in-progress) jobs for a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

## 10. Bares & Restaurantes — Providers

**Controller prefix:** `v1/bars-restaurants/providers`

---

### POST /v1/bars-restaurants/providers

Create a provider profile for Bares & Restaurantes.

**Auth:** `JwtAuthGuard` (Bearer) — userId from token

**Content-Type:** `multipart/form-data` or `application/json`

**Request body / form fields:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobTitle` | string | ❌ | 2–100 chars |
| `bio` | string | ❌ | |
| `cityId` | string (UUID) | ❌ | |
| `services` | string[] | ❌ | list of service slugs/labels offered by provider |
| `availability` | object[] | ❌ | weekly availability windows |
| `availability[].key` | string | ✅ (if object present) | unique key for the slot (e.g. `monday-morning`) |
| `availability[].label` | string | ✅ (if object present) | human-readable slot label |
| `availability[].active` | boolean | ✅ (if object present) | whether slot is enabled |
| `availability[].start` | string | ✅ (if object present) | start time (`HH:mm`) |
| `availability[].end` | string | ✅ (if object present) | end time (`HH:mm`) |
| `avatarUrl` | string | ❌ | ignored if `file` provided |
| `file` | binary | ❌ | avatar (JPG/PNG/GIF, max 5MB) |

**Response 201:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Garçom",
    "bio": "Experiência em bares",
    "cityId": "city-uuid",
    "services": ["Garçom", "Barman"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://...",
    "providerGlobalId": "global-uuid"
    "avatarUrl": "https://..."
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é um campo **opcional e nullable** adicionado de forma aditiva. Pode estar ausente (`undefined`) ou nulo (`null`) em providers criados antes da migração. O Zod schema deve usar `.optional().nullable()`. Nunca usar este campo como chave primária — usar sempre `id`.

**Errors:** 400, 401

---

### PUT /v1/bars-restaurants/providers

Update current user's provider profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Content-Type:** `multipart/form-data` or `application/json`

**Request body / form fields:** Same as POST above (all optional).

**Response 200:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Garçom",
    "bio": "Experiência em bares",
    "cityId": "city-uuid",
    "services": ["Garçom", "Barman"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://..."
  }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/providers/cities

List cities available for BR providers.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    { "id": "city-uuid", "name": "São Paulo", "state": "SP" }
  ]
}
```

**Errors:** 401

---

### GET /v1/bars-restaurants/providers/pix-keys

List the authenticated provider's PIX keys.

**Auth:** `JwtAuthGuard` (Bearer) — userId from token

**Response 200:**
```json
{
  "data": [
    {
      "id": "pix-uuid",
      "keyType": "CPF",
      "keyValue": "12345678900",
      "isDefault": true
    }
  ]
}
```

**Errors:** 401

---

### POST /v1/bars-restaurants/providers/pix-keys

Add a PIX key to the authenticated provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "keyType": "CPF",
  "keyValue": "12345678900",
  "isDefault": true
}
```

**Response 201:**
```json
{
  "data": { "message": "Pix key added." }
}
```

**Errors:** 400, 401

---

### PUT /v1/bars-restaurants/providers/pix-keys

Update a PIX key.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "pixKeyId": "pix-uuid",
  "keyType": "EMAIL",
  "keyValue": "joao@email.com",
  "isDefault": false
}
```

**Response 200:**
```json
{
  "data": { "message": "Pix key updated." }
}
```

**Errors:** 400, 401, 404

---

### DELETE /v1/bars-restaurants/providers/pix-keys

Remove a PIX key.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "pixKeyId": "pix-uuid"
}
```

**Response 200:**
```json
{
  "data": { "message": "Pix key removed." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/providers/:id

Get a provider by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Garçom",
    "bio": "...",
    "cityId": "city-uuid",
    "services": ["Garçom", "Barman"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://...",
    "providerGlobalId": "global-uuid"
    "avatarUrl": "https://..."
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é **opcional e nullable** — pode estar ausente ou `null` em providers legados. Zod schema: `.optional().nullable()`. Nunca usar como chave primária.

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/providers/:id/future-jobs

List future jobs for a provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

### GET /v1/bars-restaurants/providers/:id/active-jobs

List active jobs for a provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

## 11. Bares & Restaurantes — Vacancies

**Controller prefix:** `v1/bars-restaurants/vacancies`

---

### GET /v1/bars-restaurants/vacancies

List all open vacancies.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    {
      "id": "vacancy-uuid",
      "title": "Garçom para evento",
      "description": "Evento de fim de ano",
      "serviceType": "garcom",
      "date": "2026-12-31",
      "startTime": "2026-12-31T18:00:00.000Z",
      "endTime": "2026-12-31T23:00:00.000Z",
      "payment": 15000,
      "address": "Rua X, 123",
      "cityId": "city-uuid"
    }
  ]
}
```

**Errors:** 401

---

### POST /v1/bars-restaurants/vacancies

Create a vacancy.

**Auth:** `JwtAuthGuard` (Bearer) — contractorId from token

**Request body:**
```json
{
  "title": "Garçom para evento",
  "description": "Evento de fim de ano",
  "serviceType": "garcom",
  "date": "2026-12-31",
  "startTime": "2026-12-31T18:00:00.000Z",
  "endTime": "2026-12-31T23:00:00.000Z",
  "address": "Rua X, 123",
  "cityId": "city-uuid"
}
```

**Pricing behavior (server-side, mandatory):**

- `payment` is **not accepted** in request payload.
- Backend calculates pricing from `docs/valor/valor.md` based on vacancy title and module context.
- Validations and computed fields:
  - minimum journey hours (`startTime` → `endTime`)
  - vacancy name mapped to canonical pricing table entry
  - hourly rate
  - total amount
  - platform retention fee (20%)
  - freelancer net amount

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | ✅ | |
| `description` | string | ❌ | |
| `serviceType` | string | ✅ | e.g. `"garcom"`, `"cozinheiro"` |
| `date` | string (date) | ✅ | ISO date `YYYY-MM-DD` |
| `startTime` | string (datetime) | ✅ | ISO 8601 |
| `endTime` | string (datetime) | ✅ | ISO 8601 |
| `address` | string | ❌ | |
| `cityId` | string (UUID) | ❌ | |

**Response 201:**
```json
{
  "data": {
    "id": "vacancy-uuid",
    "contractorId": "contractor-uuid",
    "title": "Garçom para evento",
    "description": "Evento de fim de ano",
    "serviceType": "garcom",
    "date": "2026-12-31T00:00:00.000Z",
    "startTime": "2026-12-31T18:00:00.000Z",
    "endTime": "2026-12-31T23:00:00.000Z",
    "payment": 15000,
    "address": "Rua X, 123",
    "cityId": "city-uuid",
    "status": "OPEN",
    "createdAt": "2026-03-20T12:00:00.000Z",
    "updatedAt": "2026-03-20T12:00:00.000Z",
    "minimumJourneyHours": 6,
    "hourlyRateInCents": 2500,
    "totalAmountInCents": 15000,
    "retentionFeeInCents": 3000,
    "freelancerNetAmountInCents": 12000
  }
}
```

**Errors:** 400, 401

---

### GET /v1/bars-restaurants/vacancies/contractors/:id

List vacancies by contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — contractor UUID

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/vacancies/:id

Get a vacancy by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": { "id": "vacancy-uuid", "..." }
}
```

**Errors:** 401, 404

---

### PUT /v1/bars-restaurants/vacancies/:id

Update a vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — vacancy UUID

**Request body:** Same fields as POST (all optional for update).

**Response 200:**
```json
{
  "data": { "id": "vacancy-uuid", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

## 12. Bares & Restaurantes — Candidacies

**Controller prefix:** `v1/bars-restaurants/candidacies`

---

### POST /v1/bars-restaurants/candidacies

Create a candidacy (provider applies to a vacancy).

**Auth:** `JwtAuthGuard` (Bearer) — providerId from token

**Request body:**
```json
{
  "vacancyId": "parent-vacancy-uuid",
  "vacancyServiceId": "vacancy-service-uuid"
}
```

**Response 201:**
```json
{
  "data": { "id": "candidacy-uuid", "vacancyId": "parent-vacancy-uuid", "vacancyServiceId": "vacancy-service-uuid", "..." }
}
```

**Errors:** 400, 401, 404, 409

---

### PATCH /v1/bars-restaurants/candidacies/accept

Accept a candidacy.

**Auth:** `JwtAuthGuard` (Bearer) — must be the vacancy's contractor

**Request body:**
```json
{
  "candidacyId": "candidacy-uuid"
}
```

**Response 200:**
```json
{
  "data": { "id": "candidacy-uuid", "status": "ACCEPTED", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

### PATCH /v1/bars-restaurants/candidacies/reject

Reject a candidacy.

**Auth:** `JwtAuthGuard` (Bearer) — must be the vacancy's contractor

**Request body:**
```json
{
  "candidacyId": "candidacy-uuid"
}
```

**Response 200:**
```json
{
  "data": { "id": "candidacy-uuid", "status": "REJECTED", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

### GET /v1/bars-restaurants/candidacies/:id

Get a candidacy by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": {
    "id": "candidacy-uuid",
    "vacancyId": "vacancy-uuid",
    "status": "PENDING",
    "providerGlobalId": "global-uuid"
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é **opcional e nullable** — pode estar ausente ou `null` em candidacies legadas. Zod schema: `.optional().nullable()`. Nunca usar como chave primária.

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/candidacies/vacancies/:id

List candidacies for a specific vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — vacancy UUID

**Response 200:**
```json
{
  "data": [ { "id": "candidacy-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/candidacies/providers

List candidacies for the authenticated provider.

**Auth:** `JwtAuthGuard` (Bearer) — providerId from token

**Response 200:**
```json
{
  "data": [ { "id": "candidacy-uuid", "..." } ]
}
```

**Errors:** 401

---

## 13. Bares & Restaurantes — Jobs

**Controller prefix:** `v1/bars-restaurants/jobs`

---

### PATCH /v1/bars-restaurants/jobs/:id/schedule

Schedule a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Request body:** `{}` (empty — no fields required)

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "SCHEDULED", "..." }
}
```

**Errors:** 401, 404

---

### PATCH /v1/bars-restaurants/jobs/:id/start

Start a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "IN_PROGRESS", "..." }
}
```

**Errors:** 401, 404

---

### PATCH /v1/bars-restaurants/jobs/:id/terminate

Terminate (complete) a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "COMPLETED", "..." }
}
```

**Errors:** 401, 404

---

### DELETE /v1/bars-restaurants/jobs/:id

Remove a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "message": "Job removed." }
}
```

**Errors:** 401, 403, 404

---

### GET /v1/bars-restaurants/jobs/:id

Get a job by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "SCHEDULED", "..." }
}
```

**Errors:** 401, 404

---

## 14. Bares & Restaurantes — Check-ins

**Controller prefix:** `v1/bars-restaurants/providers/jobs/check-ins`

The check-in flow has 3 steps:

1. **Provider** generates a code → gets `checkInId` + `code`
2. **Contractor** validates the code using `checkInId` + `code`
3. **Provider** registers the check-in using `checkInId`

---

### POST /v1/bars-restaurants/providers/jobs/check-ins/code

Generate a check-in code (provider initiates).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid"
}
```

**Response 201:**
```json
{
  "data": {
    "checkInId": "checkin-uuid",
    "code": "ABC123"
  }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/bars-restaurants/providers/jobs/check-ins/validate

Validate a check-in code (contractor confirms).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkInId": "checkin-uuid",
  "code": "ABC123"
}
```

**Response 200:**
```json
{
  "data": { "checkInId": "checkin-uuid", "valid": true }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/bars-restaurants/providers/jobs/check-ins

Register check-in (provider confirms after validation).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkInId": "checkin-uuid"
}
```

**Response 200:**
```json
{
  "data": { "checkInId": "checkin-uuid", "status": "CHECKED_IN" }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/providers/jobs/check-ins/:providerId/jobs/:jobId

List check-ins for a specific provider and job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `providerId`, `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "checkin-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 15. Bares & Restaurantes — Check-outs

**Controller prefix:** `v1/bars-restaurants/providers/jobs/check-outs`

Mirrors the check-in flow exactly.

---

### POST /v1/bars-restaurants/providers/jobs/check-outs/code

Generate a check-out code (provider initiates).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid"
}
```

**Response 201:**
```json
{
  "data": {
    "checkOutId": "checkout-uuid",
    "code": "XYZ789"
  }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/bars-restaurants/providers/jobs/check-outs/validate

Validate a check-out code (contractor confirms).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkOutId": "checkout-uuid",
  "code": "XYZ789"
}
```

**Response 200:**
```json
{
  "data": { "checkOutId": "checkout-uuid", "valid": true }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/bars-restaurants/providers/jobs/check-outs

Register check-out (provider confirms after validation).

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkOutId": "checkout-uuid"
}
```

**Response 200:**
```json
{
  "data": { "checkOutId": "checkout-uuid", "status": "CHECKED_OUT" }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/providers/jobs/check-outs/:providerId/jobs/:jobId

List check-outs for a specific provider and job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `providerId`, `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "checkout-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 16. Bares & Restaurantes — Feedbacks

**Controller prefix:** `v1/bars-restaurants` (mixed routes)

---

### POST /v1/bars-restaurants/providers/jobs/feedbacks

Provider submits feedback for a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid",
  "rating": 5,
  "comment": "Ótimo serviço"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobId` | string | ✅ | |
| `rating` | integer | ✅ | 1–5 |
| `comment` | string | ❌ | |

**Response 201:**
```json
{
  "data": { "id": "feedback-uuid", "rating": 5, "comment": "Ótimo serviço", "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/providers/:id/jobs/:jobId/feedbacks

Get provider feedback for a specific job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `id` (provider UUID), `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "rating": 5, "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/providers/:id/jobs/feedbacks

Get all feedbacks for a provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — provider UUID

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "rating": 4, "..." } ]
}
```

**Errors:** 401, 404

---

### POST /v1/bars-restaurants/contractors/jobs/feedbacks

Contractor submits feedback for a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid",
  "rating": 4,
  "comment": "Bom trabalho"
}
```

**Response 201:**
```json
{
  "data": { "id": "feedback-uuid", "rating": 4, "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/bars-restaurants/contractors/:id/jobs/:jobId/feedbacks

Get contractor feedback for a specific job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `id` (contractor UUID), `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/bars-restaurants/contractors/:id/jobs/feedbacks

Get all feedbacks for a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — contractor UUID

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 17. Bares & Restaurantes — Admin

**Controller prefix:** `v1/bars-restaurants/admin`

**Auth:** `JwtAdminGuard` (Bearer — admin token) on all routes.

> ⚠️ Most admin routes for this module are **not yet implemented** (planned). Only the health check is live.

---

### GET /v1/bars-restaurants/admin/health

Admin module health check.

**Response 200:**
```json
{
  "status": "ok",
  "module": "bares-restaurantes"
}
```

**Planned (not yet implemented):**
- `GET /v1/bars-restaurants/admin/contractors`
- `GET /v1/bars-restaurants/admin/providers`
- `GET /v1/bars-restaurants/admin/open-vacancies`
- `GET /v1/bars-restaurants/admin/closed-vacancies`
- `GET /v1/bars-restaurants/admin/jobs-in-progress`
- `GET /v1/bars-restaurants/admin/closed-jobs`

---

---

# Freela em Casa Module

**Route prefix:** `/v1/freela-em-casa/`

The structure mirrors Bares & Restaurantes with the following differences:
- **Contractor profile** fields: `name`, `document`, `address`, `cityId`, `avatarUrl` (no `companyName`, `segment`, `photos`)
- **Provider profile** fields: `jobTitle`, `bio`, `cityId`, `avatarUrl` (identical to BR)
- **No `photos` field** for contractors

---

## 18. Freela em Casa — Contractors

**Controller prefix:** `v1/freela-em-casa/contractors`

---

### POST /v1/freela-em-casa/contractors

Create a Casa contractor profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Content-Type:** `multipart/form-data` or `application/json`

**Request body / form fields:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `name` | string | ❌ | 2–120 chars |
| `document` | string | ❌ | CPF or CNPJ |
| `address` | string | ❌ | |
| `cityId` | string (UUID) | ❌ | |
| `avatarUrl` | string | ❌ | ignored if `file` provided |
| `file` | binary | ❌ | avatar (JPG/PNG/GIF, max 5MB) |
| `imageType` | string | ❌ | `"avatar"` |

**Response 201:**
```json
{
  "data": {
    "id": "contractor-uuid",
    "userId": "user-uuid",
    "name": "João Silva",
    "document": "12345678900",
    "address": "Rua das Flores, 123",
    "cityId": "city-uuid",
    "avatarUrl": "https://..."
  }
}
```

**Errors:** 400, 401

---

### PUT /v1/freela-em-casa/contractors

Update current user's Casa contractor profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body / form fields:** Same as POST above (all optional).

**Response 200:**
```json
{
  "data": { "id": "contractor-uuid", "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/contractors/cities

List cities for Casa contractors.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    { "id": "city-uuid", "name": "São Paulo", "state": "SP" }
  ]
}
```

**Errors:** 401

---

### GET /v1/freela-em-casa/contractors/:id

Get a Casa contractor by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": { "id": "contractor-uuid", "name": "João Silva", "..." }
}
```

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/contractors/:id/credit-cards

List credit cards for a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "card-uuid", "lastFour": "4242", "brand": "VISA", "token": "tok_123" } ]
}
```

**Errors:** 401, 404

---

### POST /v1/freela-em-casa/contractors/credit-cards

Add a credit card to a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "lastFour": "4242",
  "brand": "VISA",
  "token": "tok_123"
}
```

**Response 201:**
```json
{
  "data": { "message": "Credit card added." }
}
```

**Errors:** 400, 401

---

### DELETE /v1/freela-em-casa/contractors/credit-cards

Remove a credit card from a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "cardId": "card-uuid"
}
```

**Response 200:**
```json
{
  "data": { "message": "Credit card removed." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/contractors/:id/vacancies

List vacancies created by a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401

---

### GET /v1/freela-em-casa/contractors/:id/future-jobs

List future jobs for a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

### GET /v1/freela-em-casa/contractors/:id/active-jobs

List active jobs for a Casa contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

## 19. Freela em Casa — Providers

**Controller prefix:** `v1/freela-em-casa/providers`

---

### POST /v1/freela-em-casa/providers

Create a Casa provider profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Content-Type:** `multipart/form-data` or `application/json`

**Request body / form fields:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobTitle` | string | ❌ | 2–100 chars |
| `bio` | string | ❌ | |
| `cityId` | string (UUID) | ❌ | |
| `services` | string[] | ❌ | list of service slugs/labels offered by provider |
| `availability` | object[] | ❌ | weekly availability windows |
| `availability[].key` | string | ✅ (if object present) | unique key for the slot (e.g. `monday-morning`) |
| `availability[].label` | string | ✅ (if object present) | human-readable slot label |
| `availability[].active` | boolean | ✅ (if object present) | whether slot is enabled |
| `availability[].start` | string | ✅ (if object present) | start time (`HH:mm`) |
| `availability[].end` | string | ✅ (if object present) | end time (`HH:mm`) |
| `avatarUrl` | string | ❌ | ignored if `file` provided |
| `file` | binary | ❌ | avatar (JPG/PNG/GIF, max 5MB) |

**Response 201:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Babá",
    "bio": "Experiência com crianças",
    "cityId": "city-uuid",
    "services": ["Babá", "Cuidador de idosos"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://...",
    "providerGlobalId": "global-uuid"
    "avatarUrl": "https://..."
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é um campo **opcional e nullable** adicionado de forma aditiva. Pode estar ausente (`undefined`) ou nulo (`null`) em providers criados antes da migração. O Zod schema deve usar `.optional().nullable()`. Nunca usar este campo como chave primária — usar sempre `id`.

**Errors:** 400, 401

---

### PUT /v1/freela-em-casa/providers

Update current user's Casa provider profile.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body / form fields:** Same as POST above (all optional).

**Response 200:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Babá",
    "bio": "Experiência com crianças",
    "cityId": "city-uuid",
    "services": ["Babá", "Cuidador de idosos"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://..."
  }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/providers/cities

List cities for Casa providers.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "city-uuid", "name": "São Paulo", "state": "SP" } ]
}
```

**Errors:** 401

---

### GET /v1/freela-em-casa/providers/pix-keys

List the authenticated Casa provider's PIX keys.

**Auth:** `JwtAuthGuard` (Bearer) — userId from token

**Response 200:**
```json
{
  "data": [
    { "id": "pix-uuid", "keyType": "CPF", "keyValue": "12345678900", "isDefault": true }
  ]
}
```

**Errors:** 401

---

### POST /v1/freela-em-casa/providers/pix-keys

Add a PIX key to a Casa provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "keyType": "CPF",
  "keyValue": "12345678900",
  "isDefault": true
}
```

**Response 201:**
```json
{
  "data": { "message": "Pix key added." }
}
```

**Errors:** 400, 401

---

### PUT /v1/freela-em-casa/providers/pix-keys

Update a Casa provider's PIX key.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "pixKeyId": "pix-uuid",
  "keyType": "EMAIL",
  "keyValue": "joao@email.com",
  "isDefault": false
}
```

**Response 200:**
```json
{
  "data": { "message": "Pix key updated." }
}
```

**Errors:** 400, 401, 404

---

### DELETE /v1/freela-em-casa/providers/pix-keys

Remove a Casa provider's PIX key.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "pixKeyId": "pix-uuid"
}
```

**Response 200:**
```json
{
  "data": { "message": "Pix key removed." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/providers/:id

Get a Casa provider by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": {
    "id": "provider-uuid",
    "userId": "user-uuid",
    "jobTitle": "Babá",
    "bio": "Experiência com crianças",
    "cityId": "city-uuid",
    "services": ["Babá", "Cuidador de idosos"],
    "availability": [
      {
        "key": "monday-morning",
        "label": "Segunda-feira manhã",
        "active": true,
        "start": "08:00",
        "end": "12:00"
      }
    ],
    "avatarUrl": "https://...",
    "providerGlobalId": "global-uuid"
    "avatarUrl": "https://..."
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é **opcional e nullable** — pode estar ausente ou `null` em providers legados. Zod schema: `.optional().nullable()`. Nunca usar como chave primária.

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/providers/:id/future-jobs

List future jobs for a Casa provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

### GET /v1/freela-em-casa/providers/:id/active-jobs

List active jobs for a Casa provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401

---

## 20. Freela em Casa — Vacancies

**Controller prefix:** `v1/freela-em-casa/vacancies`

---

### GET /v1/freela-em-casa/vacancies

List all open vacancies (Casa).

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": [
    {
      "id": "vacancy-uuid",
      "title": "Faxina para apartamento",
      "description": "Limpeza completa",
      "serviceType": "limpeza",
      "date": "2026-03-20",
      "startTime": "2026-03-20T09:00:00.000Z",
      "endTime": "2026-03-20T12:00:00.000Z",
      "payment": 15000,
      "address": "Rua X, 123",
      "cityId": "city-uuid"
    }
  ]
}
```

**Errors:** 401

---

### POST /v1/freela-em-casa/vacancies

Create a Casa vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "title": "Faxina para apartamento",
  "description": "Limpeza completa",
  "serviceType": "limpeza",
  "date": "2026-03-20",
  "startTime": "2026-03-20T09:00:00.000Z",
  "endTime": "2026-03-20T12:00:00.000Z",
  "address": "Rua X, 123",
  "cityId": "city-uuid"
}
```

**Pricing behavior (server-side, mandatory):**

- `payment` is **not accepted** in request payload.
- Backend calculates pricing from `docs/valor/valor.md` based on vacancy title and module context.
- Validations and computed fields:
  - minimum journey hours (`startTime` → `endTime`)
  - vacancy name mapped to canonical pricing table entry
  - hourly rate
  - total amount
  - platform retention fee (20%)
  - freelancer net amount

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | ✅ | |
| `description` | string | ❌ | |
| `serviceType` | string | ✅ | e.g. `"limpeza"`, `"babá"` |
| `date` | string (date) | ✅ | ISO date `YYYY-MM-DD` |
| `startTime` | string (datetime) | ✅ | ISO 8601 |
| `endTime` | string (datetime) | ✅ | ISO 8601 |
| `address` | string | ❌ | |
| `cityId` | string (UUID) | ❌ | |

**Response 201:**
```json
{
  "data": {
    "id": "vacancy-uuid",
    "contractorId": "contractor-uuid",
    "title": "Faxina para apartamento",
    "description": "Limpeza completa",
    "serviceType": "limpeza",
    "date": "2026-03-20T00:00:00.000Z",
    "startTime": "2026-03-20T09:00:00.000Z",
    "endTime": "2026-03-20T12:00:00.000Z",
    "payment": 15000,
    "address": "Rua X, 123",
    "cityId": "city-uuid",
    "status": "OPEN",
    "createdAt": "2026-03-20T12:00:00.000Z",
    "updatedAt": "2026-03-20T12:00:00.000Z",
    "minimumJourneyHours": 6,
    "hourlyRateInCents": 2500,
    "totalAmountInCents": 15000,
    "retentionFeeInCents": 3000,
    "freelancerNetAmountInCents": 12000
  }
}
```

**Errors:** 400, 401

---

### GET /v1/freela-em-casa/vacancies/contractors/:id

List Casa vacancies by contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — contractor UUID

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/vacancies/:id

Get a Casa vacancy by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": { "id": "vacancy-uuid", "..." }
}
```

**Errors:** 401, 404

---

### PUT /v1/freela-em-casa/vacancies/:id

Update a Casa vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:** Same fields as POST (all optional for update).

**Response 200:**
```json
{
  "data": { "id": "vacancy-uuid", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

## 21. Freela em Casa — Candidacies

**Controller prefix:** `v1/freela-em-casa/candidacies`

---

### POST /v1/freela-em-casa/candidacies

Create a Casa candidacy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "vacancyId": "parent-vacancy-uuid",
  "vacancyServiceId": "vacancy-service-uuid"
}
```

**Response 201:**
```json
{
  "data": { "id": "candidacy-uuid", "vacancyId": "parent-vacancy-uuid", "vacancyServiceId": "vacancy-service-uuid", "..." }
}
```

**Errors:** 400, 401, 404, 409

---

### PATCH /v1/freela-em-casa/candidacies/accept

Accept a Casa candidacy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "candidacyId": "candidacy-uuid"
}
```

**Response 200:**
```json
{
  "data": { "id": "candidacy-uuid", "status": "ACCEPTED", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

### PATCH /v1/freela-em-casa/candidacies/reject

Reject a Casa candidacy.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "candidacyId": "candidacy-uuid"
}
```

**Response 200:**
```json
{
  "data": { "id": "candidacy-uuid", "status": "REJECTED", "..." }
}
```

**Errors:** 400, 401, 403, 404

---

### GET /v1/freela-em-casa/candidacies/:id

Get a Casa candidacy by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": {
    "id": "candidacy-uuid",
    "status": "PENDING",
    "providerGlobalId": "global-uuid"
  }
}
```

> ⚠️ **ADR-012 (Fase 3+):** `providerGlobalId` é **opcional e nullable** — pode estar ausente ou `null` em candidacies legadas. Zod schema: `.optional().nullable()`. Nunca usar como chave primária.

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/candidacies/vacancies/:id

List Casa candidacies for a vacancy.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — vacancy UUID

**Response 200:**
```json
{
  "data": [ { "id": "candidacy-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/candidacies/providers

List Casa candidacies for the authenticated provider.

**Auth:** `JwtAuthGuard` (Bearer) — providerId from token

**Response 200:**
```json
{
  "data": [ { "id": "candidacy-uuid", "..." } ]
}
```

**Errors:** 401

---

## 22. Freela em Casa — Jobs

**Controller prefix:** `v1/freela-em-casa/jobs`

---

### PATCH /v1/freela-em-casa/jobs/:id/schedule

Schedule a Casa job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "SCHEDULED", "..." }
}
```

**Errors:** 401, 404

---

### PATCH /v1/freela-em-casa/jobs/:id/start

Start a Casa job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "IN_PROGRESS", "..." }
}
```

**Errors:** 401, 404

---

### PATCH /v1/freela-em-casa/jobs/:id/terminate

Terminate a Casa job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "COMPLETED", "..." }
}
```

**Errors:** 401, 404

---

### DELETE /v1/freela-em-casa/jobs/:id

Remove a Casa job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — job UUID

**Response 200:**
```json
{
  "data": { "message": "Job removed." }
}
```

**Errors:** 401, 403, 404

---

### GET /v1/freela-em-casa/jobs/:id

Get a Casa job by ID.

**Auth:** `JwtAuthGuard` (Bearer)

**Response 200:**
```json
{
  "data": { "id": "job-uuid", "status": "SCHEDULED", "..." }
}
```

**Errors:** 401, 404

---

## 23. Freela em Casa — Check-ins

**Controller prefix:** `v1/freela-em-casa/providers/jobs/check-ins`

Same 3-step flow as BR check-ins.

---

### POST /v1/freela-em-casa/providers/jobs/check-ins/code

Generate a Casa check-in code.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid"
}
```

**Response 201:**
```json
{
  "data": { "checkInId": "checkin-uuid", "code": "ABC123" }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/freela-em-casa/providers/jobs/check-ins/validate

Validate a Casa check-in code.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkInId": "checkin-uuid",
  "code": "ABC123"
}
```

**Response 200:**
```json
{
  "data": { "checkInId": "checkin-uuid", "valid": true }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/freela-em-casa/providers/jobs/check-ins

Register a Casa check-in.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkInId": "checkin-uuid"
}
```

**Response 200:**
```json
{
  "data": { "checkInId": "checkin-uuid", "status": "CHECKED_IN" }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/providers/jobs/check-ins/:providerId/jobs/:jobId

List Casa check-ins for a provider and job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `providerId`, `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "checkin-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 24. Freela em Casa — Check-outs

**Controller prefix:** `v1/freela-em-casa/providers/jobs/check-outs`

---

### POST /v1/freela-em-casa/providers/jobs/check-outs/code

Generate a Casa check-out code.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid"
}
```

**Response 201:**
```json
{
  "data": { "checkOutId": "checkout-uuid", "code": "XYZ789" }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/freela-em-casa/providers/jobs/check-outs/validate

Validate a Casa check-out code.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkOutId": "checkout-uuid",
  "code": "XYZ789"
}
```

**Response 200:**
```json
{
  "data": { "checkOutId": "checkout-uuid", "valid": true }
}
```

**Errors:** 400, 401, 404

---

### POST /v1/freela-em-casa/providers/jobs/check-outs

Register a Casa check-out.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "checkOutId": "checkout-uuid"
}
```

**Response 200:**
```json
{
  "data": { "checkOutId": "checkout-uuid", "status": "CHECKED_OUT" }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/providers/jobs/check-outs/:providerId/jobs/:jobId

List Casa check-outs for a provider and job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `providerId`, `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "checkout-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 25. Freela em Casa — Feedbacks

**Controller prefix:** `v1/freela-em-casa` (mixed routes)

---

### POST /v1/freela-em-casa/providers/jobs/feedbacks

Casa provider submits feedback for a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid",
  "rating": 5,
  "comment": "Ótimo trabalho"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobId` | string | ✅ | |
| `rating` | integer | ✅ | 1–5 |
| `comment` | string | ❌ | |

**Response 201:**
```json
{
  "data": { "id": "feedback-uuid", "rating": 5, "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/providers/:id/jobs/:jobId/feedbacks

Get Casa provider feedback for a specific job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `id` (provider UUID), `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "rating": 5, "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/providers/:id/jobs/feedbacks

Get all Casa feedbacks for a provider.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — provider UUID

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### POST /v1/freela-em-casa/contractors/jobs/feedbacks

Casa contractor submits feedback for a job.

**Auth:** `JwtAuthGuard` (Bearer)

**Request body:**
```json
{
  "jobId": "job-uuid",
  "rating": 4,
  "comment": "Serviço bem feito"
}
```

**Response 201:**
```json
{
  "data": { "id": "feedback-uuid", "rating": 4, "..." }
}
```

**Errors:** 400, 401, 404

---

### GET /v1/freela-em-casa/contractors/:id/jobs/:jobId/feedbacks

Get Casa contractor feedback for a specific job.

**Auth:** `JwtAuthGuard` (Bearer)

**Path params:** `id` (contractor UUID), `jobId`

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

### GET /v1/freela-em-casa/contractors/:id/jobs/feedbacks

Get all Casa feedbacks for a contractor.

**Auth:** `JwtAuthGuard` (Bearer)

**Path param:** `id` — contractor UUID

**Response 200:**
```json
{
  "data": [ { "id": "feedback-uuid", "..." } ]
}
```

**Errors:** 401, 404

---

## 26. Freela em Casa — Admin

**Controller prefix:** `v1/freela-em-casa/admin`

**Auth:** `JwtAdminGuard` (Bearer — admin token) on all routes.

---

### GET /v1/freela-em-casa/admin/contractors

List all Casa contractors.

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "contractor-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

### GET /v1/freela-em-casa/admin/providers

List all Casa providers.

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "provider-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

### GET /v1/freela-em-casa/admin/open-vacancies

List open Casa vacancies (admin view).

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

### GET /v1/freela-em-casa/admin/closed-vacancies

List closed Casa vacancies (admin view).

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "vacancy-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

### GET /v1/freela-em-casa/admin/jobs-in-progress

List Casa jobs currently in progress (admin view).

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

### GET /v1/freela-em-casa/admin/closed-jobs

List closed/completed Casa jobs (admin view).

**Auth:** `JwtAdminGuard`

**Response 200:**
```json
{
  "data": [ { "id": "job-uuid", "..." } ]
}
```

**Errors:** 401, 403

---

_Last updated: 2026-04-01 — reflects API v2 (NestJS 11 + Fastify). Audited from source code._
