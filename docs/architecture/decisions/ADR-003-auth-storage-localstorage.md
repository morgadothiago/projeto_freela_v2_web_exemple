# ADR-003 — Storage de Autenticação com Objeto Único `authUser` via `auth.storage.ts` (freela-web-v2)

- **Data:** 2026-03-29
- **Status:** Aprovado
- **Repos afetados:** freela-web-v2
- **ADRs relacionados:** ADR-002 (JWT Refresh via Axios Interceptor), ADR-003-arquitetura-alvo (§ 4.1 Fonte Única de Verdade)
- **TSRs relacionados:** TSR-001 § 4.3 (State Management), TSR-001 § 4.4 (HTTP Client + Refresh Token)
- **Autor:** Software Architect
- **Referência de alerta:** ALERTA-001 (issues.md) — Storage fragmentado de auth foi causa raiz da ISSUE-001 no v1

---

## 1. Contexto

### 1.1 O problema herdado do legado

O legado (`gig-genius-gateway`) armazenava os dados de autenticação em duas chaves separadas no `localStorage`:

```
localStorage['authUser'] = { id, email, name }
localStorage['userRole'] = 'contractor' | 'freelancer'
```

Esse padrão criou uma janela de inconsistência: entre o momento em que `authUser` era gravado e o momento em que `userRole` era gravado (ou limpo), existia um estado parcialmente válido no storage. Em múltiplas abas, essa janela se expandia, permitindo que uma aba lesse `authUser` com dados de um usuário enquanto `userRole` já refletia outro perfil — causando a ISSUE-001 (mescla de dados entre perfis contratante e freelancer).

### 1.2 O modelo exigido pelo ADR-003-arquitetura-alvo

O ADR-003-arquitetura-alvo § 4.1 estabelece que o v2 deve usar **fonte única de verdade** para o estado de autenticação: um único objeto consolidado, lido e escrito exclusivamente por um único módulo.

### 1.3 Necessidade desta decisão

É necessário definir formalmente:
1. O **modelo de dados** do objeto `authUser` (§ 4.1 abaixo)
2. As **regras de acesso** ao storage (quem pode ler e escrever)
3. A **contrato de `auth.storage.ts`** (interface pública do módulo)
4. Como lidar com **sincronização entre abas**

---

## 2. Decisão

Armazenar todos os dados de autenticação em uma **única chave** no `localStorage` — `'authUser'` — como um objeto JSON consolidado. Toda leitura e escrita nessa chave é centralizada exclusivamente em `src/modules/auth/infrastructure/auth.storage.ts`. Nenhum outro arquivo da aplicação acessa `localStorage` diretamente.

---

## 3. Localização no Código

```
src/
└── modules/
    └── auth/
        └── infrastructure/
            └── auth.storage.ts   ← único arquivo que toca localStorage['authUser']
```

---

## 4. Modelo de Storage

### 4.1 Estrutura do objeto `authUser`

```typescript
// src/modules/auth/domain/auth.types.ts

export type Role = 'contractor' | 'freelancer'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: Role           // extraído do payload do JWT no momento do login — sem chamada extra
  token: string        // JWT Bearer atual
  refreshToken: string // token de refresh rotativo
  expiresAt: number    // timestamp Unix (ms) — calculado no login a partir do exp do JWT
}
```

**Regras do modelo:**

| Campo | Origem | Observação |
|-------|--------|------------|
| `id`, `email`, `name` | Payload do JWT ou body do `POST /auth/login` | Nunca inferidos — derivados da resposta do backend |
| `role` | Payload do JWT (`role` claim) | Extraído no login; nunca modificado em runtime sem novo login |
| `token` | Response de `POST /auth/login` ou `POST /auth/refresh` | Substituído a cada refresh bem-sucedido |
| `refreshToken` | Response de `POST /auth/login` ou `POST /auth/refresh` | Rotativo — substituído a cada refresh |
| `expiresAt` | Calculado: `Date.now() + (exp * 1000)` a partir do JWT | Usado pelo interceptor para refresh proativo opcional |

**O objeto é atômico:** escrito e lido como um único JSON. Nunca atualizar campos individuais com `localStorage.setItem` parcial — sempre substituir o objeto completo via `auth.storage.ts`.

### 4.2 Comparação: legado vs v2

```
LEGADO (falho — ISSUE-001):
  localStorage['authUser'] = { id, email, name }
  localStorage['userRole'] = 'contractor' | 'freelancer'
  → Duas chaves independentes → janela de inconsistência entre escritas
  → Em múltiplas abas: role pode divergir de authUser

V2 (correto):
  localStorage['authUser'] = {
    id, email, name,
    role: 'contractor' | 'freelancer',
    token: 'jwt...',
    refreshToken: 'refresh...',
    expiresAt: 1711234567890
  }
  → Uma chave → atômico → sem janela de inconsistência
```

---

## 5. Contrato de `auth.storage.ts`

```typescript
// src/modules/auth/infrastructure/auth.storage.ts

const AUTH_KEY = 'authUser' as const

export const authStorage = {
  /**
   * Retorna o objeto AuthUser salvo, ou null se não existir ou for inválido.
   */
  get(): AuthUser | null

  /**
   * Salva o objeto AuthUser completo no localStorage.
   * Sempre substitui o objeto inteiro — nunca partial update.
   */
  set(user: AuthUser): void

  /**
   * Remove a chave 'authUser' do localStorage.
   * Chamado no logout ou quando o refresh falha.
   */
  clear(): void

  /**
   * Retorna true se existe um authUser salvo com token ainda válido.
   * Verifica expiresAt contra Date.now().
   */
  isValid(): boolean
}
```

**Regras de uso:**

- `authStorage.get()` é a **única** forma legítima de ler o estado de autenticação fora do módulo `auth/`
- `authStorage.set()` é chamado apenas em dois lugares: login bem-sucedido e refresh bem-sucedido
- `authStorage.clear()` é chamado apenas em: logout explícito do usuário, refresh falho, e storage event de outra aba (§ 6)

---

## 6. Sincronização entre Abas

Implementar `window.addEventListener('storage', ...)` no bootstrap da aplicação (`app/layout.tsx` ou equivalente):

```
storage event recebido:
  └── key === 'authUser'
        ├── newValue === null → outra aba fez logout
        │     → useAuthStore.logout() (sem chamar authStorage.clear() — já foi limpo)
        │     → redirect /login
        │
        └── newValue !== null e diferente do atual → outra aba atualizou o token
              → useAuthStore.setUser(JSON.parse(newValue))
              → sem redirect — usuário continua na página atual com token atualizado
```

Essa sincronização resolve o vetor de falha da ISSUE-001: abas abertas em paralelo sempre refletem o estado atual do `authUser`, sem divergência entre perfis.

---

## 7. Fronteiras e Regras de Enforcement

### 7.1 Quem pode acessar `localStorage` diretamente

| Arquivo | Acesso | Justificativa |
|---------|--------|--------------|
| `auth.storage.ts` | Sim | Único ponto de acesso — esta decisão |
| Qualquer outro arquivo | Nunca | Proibido por fitness function (grep no CI) |

### 7.2 Fitness function no CI

```bash
# CI gate — falha o build se qualquer arquivo fora de auth.storage.ts acessar localStorage
grep -r "localStorage" src/ \
  --include="*.ts" --include="*.tsx" \
  | grep -v "src/modules/auth/infrastructure/auth.storage.ts" \
  | grep -v ".test." \
  && echo "ERRO: acesso direto ao localStorage fora de auth.storage.ts" && exit 1
```

### 7.3 Regra de linter

Configurar ESLint custom rule ou `no-restricted-globals` para detectar uso de `localStorage` fora do caminho autorizado durante desenvolvimento (antes do CI):

```json
{
  "no-restricted-globals": [
    "error",
    { "name": "localStorage", "message": "Use authStorage de auth.storage.ts" }
  ]
}
```

---

## 8. Alternativas Consideradas e Rejeitadas

| Alternativa | Motivo da Rejeição |
|-------------|-------------------|
| Múltiplas chaves no localStorage (padrão do legado) | Causa raiz da ISSUE-001 — janela de inconsistência entre escritas; rejeitado explicitamente |
| `sessionStorage` em vez de `localStorage` | Não persiste entre abas; usuário perde sessão ao abrir nova aba; experiência inaceitável |
| Cookie `httpOnly` para o token | Ideal do ponto de vista de segurança XSS, mas requer mudança no backend (Set-Cookie na resposta de login/refresh); fora do escopo das restrições atuais (ADR-003 § 1.3) |
| Zustand com `persist` middleware | Zustand `persist` usa `localStorage` internamente, mas sem controle granular sobre atomicidade e sem ponto único de acesso auditável; auth.storage.ts oferece contrato explícito e testável |
| IndexedDB | Async API adiciona complexidade desnecessária para o tamanho do dado; `localStorage` síncrono é adequado para um único objeto pequeno |

---

## 9. Consequências

### Positivas
- ISSUE-001 estruturalmente impossível: objeto atômico elimina janela de inconsistência entre campos
- Código auditável: qualquer acesso ao estado de auth é rastreável em um único arquivo
- Testável: `auth.storage.ts` tem interface explícita, mockável com `vi.mock()` em todos os testes
- CI gate previne regressão do padrão legado: grep bloqueia qualquer `localStorage` fora do arquivo autorizado

### Negativas / Trade-offs
- Token armazenado em `localStorage` é vulnerável a XSS — mitigação: Content Security Policy estrita + sanitização de inputs; aceito como trade-off dado que a alternativa (cookie httpOnly) requer mudança no backend
- `auth.storage.ts` é um single point of failure para o módulo de auth — requer cobertura de testes unitários completa

### Neutras
- O nome da chave `'authUser'` foi mantido igual ao legado para facilitar eventual migração de sessão (usuários com sessão ativa no legado têm a chave sobrescrita com o novo formato ao fazer login no v2)

---

## 10. Referências

- [ADR-003-arquitetura-alvo — § 4.1 Fonte Única de Verdade](./ADR-003-arquitetura-alvo-frontend-v2.md#41-fonte-única-de-verdade-correção-estrutural-da-issue-001)
- [ADR-003-arquitetura-alvo — § 4.4 Sincronização entre Abas](./ADR-003-arquitetura-alvo-frontend-v2.md#44-sincronização-entre-abas)
- [ADR-002 — JWT Refresh via Axios Interceptor](./ADR-002-jwt-refresh-axios-interceptor.md)
- [TSR-001 — § 4.4 HTTP Client + Refresh Token](./TSR-001-stack-frontend-v2.md)
- [issues.md — ALERTA-001 Storage Fragmentado](../../../.claude/memory/issues.md)
- [Obsidian — bugs legado (ISSUE-001)](obsidian://open?vault=Jonatan&file=thinkworld/freela/gig-genius-gateway/bugs)
