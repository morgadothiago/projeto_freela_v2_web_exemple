# API Contracts

## Base URL
- Produção: ___
- Staging: ___
- Local: http://localhost:3000

## Autenticação
- Tipo: Bearer JWT via NextAuth.js
- Header: Authorization: Bearer {token} (para APIs externas)

## Endpoints

### Autenticação (NextAuth)
#### POST /api/auth/[...nextauth]
**Descrição:** Endpoint do NextAuth para todas as operações de autenticação
- Login, logout, sessão, callbacks OAuth

**Provider:** Credentials
- Request: { email, password }
- Response: Session com accessToken

---

### API de Login (alternativo)
#### POST /api/auth/login
**Request:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response 200:**
```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string"
  },
  "accessToken": "string"
}
```

**Errors:** 401, 500