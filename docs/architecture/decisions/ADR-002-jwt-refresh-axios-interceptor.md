# ADR-002 — Estratégia de JWT Refresh via Axios Interceptor (freela-web-v2)

- **Data:** 2026-03-29
- **Status:** Aprovado
- **Repos afetados:** freela-web-v2
- **ADRs relacionados:** ADR-003 (Arquitetura Alvo do Frontend v2), ADR-003 § 4.5 (Refresh Token)
- **TSRs relacionados:** TSR-001 § 4.4 (HTTP Client + Refresh Token)
- **Autor:** Software Architect

---

## 1. Contexto

O backend Freela usa autenticação Bearer JWT com endpoint `POST /auth/refresh` para renovar tokens expirados. O legado (`gig-genius-gateway`) usava `fetch` nativo via TanStack Query, sem interceptores. Isso tornava impossível implementar refresh token transparente: ao receber `401`, a aplicação exibia erro ao usuário em vez de tentar renovar o token silenciosamente.

Além disso, em cenários com múltiplas requisições paralelas, a ausência de controle de fila provocaria múltiplas chamadas simultâneas a `POST /auth/refresh` com o mesmo refresh token, o que invalida o token e força logout desnecessário.

O ADR-003 § 4.5 estabelece a necessidade de um interceptor no cliente HTTP que tente refresh antes de retornar erro. Esta decisão define como implementar esse interceptor de forma segura e sem chamadas duplicadas ao endpoint de refresh.

---

## 2. Decisão

Usar **axios 1.x** como cliente HTTP com um **interceptor de response** responsável por:

1. Detectar respostas `401`
2. Executar `POST /auth/refresh` uma única vez por janela de falha (sem chamadas duplicadas)
3. Enfileirar todas as requisições paralelas que chegarem durante o refresh
4. Retentar as requisições enfileiradas com o novo token após refresh bem-sucedido
5. Executar logout + redirect `/login` + limpeza do storage se o refresh falhar

---

## 3. Estrutura do Interceptor

### 3.1 Localização no código

```
src/
└── modules/
    └── shared/
        └── infrastructure/
            └── http.client.ts   ← instância axios + interceptor configurado
```

O interceptor é configurado uma única vez em `http.client.ts`. Nenhum outro arquivo da aplicação instancia axios diretamente — toda chamada HTTP passa por este cliente.

### 3.2 Fluxo do interceptor

```
Request sai com:  Authorization: Bearer {token}  ← token lido de auth.storage.ts

Se response = 401:
  ├── isRefreshing === false (primeira chamada)
  │     isRefreshing = true
  │     → POST /auth/refresh com { refreshToken } de auth.storage.ts
  │
  │     ┌── Refresh OK
  │     │     → Salva novo { token, refreshToken, expiresAt } em auth.storage.ts
  │     │     → Resolve a fila de requisições pendentes com novo token
  │     │     → isRefreshing = false
  │     │     → Retenta a requisição original com novo token
  │     │
  │     └── Refresh FAIL
  │           → auth.storage.ts.clear()
  │           → useAuthStore.logout()
  │           → redirect /login
  │           → Rejeita todas as requisições enfileiradas
  │
  └── isRefreshing === true (chamada paralela)
        → Enfileira: new Promise((resolve, reject) => failedQueue.push({ resolve, reject }))
        → Aguarda resolução da fila
```

### 3.3 Invariantes obrigatórios

| Invariante | Justificativa |
|------------|--------------|
| Apenas `http.client.ts` instancia axios | Um único interceptor ativo — sem risco de conflito |
| Apenas `auth.storage.ts` lê e escreve o token | ADR-003 § 3.2 — fronteira obrigatória |
| `refreshToken` nunca trafega fora do interceptor | Token de refresh não deve ser exposto em logs ou responses parciais |
| Fila zerada ao final de cada ciclo de refresh | Evitar vazamento de promessas pendentes entre ciclos |

---

## 4. Relação com Outros Módulos

```
http.client.ts (interceptor)
  └── lê/escreve token via → auth.storage.ts (ADR-003 § 4.1)
  └── dispara logout via   → useAuthStore (Zustand — TSR-001 § 4.3)
  └── chama endpoint via   → auth.api.ts (POST /auth/refresh)

Todos os *.api.ts de contractor/ e freelancer/
  └── usam → http.client.ts (instância compartilhada)
```

---

## 5. Alternativas Consideradas e Rejeitadas

| Alternativa | Motivo da Rejeição |
|-------------|-------------------|
| `fetch` nativo + retry manual no TanStack Query | Sem suporte a interceptores; retry do TanStack Query não distingue `401` de erro de rede; não implementa fila de refresh |
| Refresh proativo (antes de expirar, por timer) | Complexidade de gerenciar timer global; `expiresAt` pode divergir por drift de relógio; interceptor reativo é mais simples e seguro |
| Refresh por `401` sem fila (chamada direta) | Em cenários de múltiplas requisições paralelas, dispara múltiplas chamadas a `POST /auth/refresh`; o primeiro refresh invalida o `refreshToken`, causando logout desnecessário para as demais |
| `ky` como cliente HTTP | Sem familiaridade no time; ecossistema menor; sem vantagem sobre axios para este caso de uso |

---

## 6. Consequências

### Positivas
- Refresh token totalmente transparente para os módulos de domínio — nenhum `useVacancy.ts`, `usePayment.ts` ou similar precisa saber que um refresh ocorreu
- Fila garante que requisições paralelas não disparam refresh duplo
- Isolamento total: token só existe em `auth.storage.ts` e trafega pelo interceptor
- Logout automático em caso de refresh expirado — sem necessidade de lógica de expiração nos hooks de negócio

### Negativas / Trade-offs
- Lógica de fila em `http.client.ts` é a parte mais complexa do módulo de auth — requer testes unitários dedicados
- Um bug no interceptor afeta todas as chamadas HTTP da aplicação — cobertura de teste obrigatória

### Neutras
- O endpoint `POST /auth/refresh` e o formato do payload (`{ refreshToken }`) são contratos do backend — qualquer mudança exige atualização de `auth.api.ts` e revisão deste ADR

---

## 7. Fitness Functions

| Critério | Meta | Como Verificar |
|----------|------|---------------|
| Um único ponto de refresh | Nunca mais de uma chamada a `POST /auth/refresh` por janela de `401` | Teste unitário: mock 3 requests paralelos com `401` → assert 1 chamada ao endpoint de refresh |
| Fila resolvida após refresh | Todas as requisições enfileiradas retriam com novo token | Teste unitário: 3 requests enfileirados → refresh OK → todos os 3 completam com status 200 |
| Logout em refresh inválido | `auth.storage.ts.clear()` + redirect `/login` chamados se refresh retorna `401` | Teste unitário: refresh retorna 401 → assert logout + redirect |
| Token nunca exposto fora do interceptor | Nenhum módulo fora de `http.client.ts` e `auth.storage.ts` acessa o token diretamente | Grep no CI: `localStorage.getItem('authUser')` fora de `auth.storage.ts` = falha de build |

---

## 8. Referências

- [ADR-003 — Arquitetura Alvo do Frontend v2](./ADR-003-arquitetura-alvo-frontend-v2.md) — § 4.5 (Refresh Token) e § 3.2 (Fronteiras entre camadas)
- [TSR-001 — Stack Frontend v2](./TSR-001-stack-frontend-v2.md) — § 4.4 (HTTP Client + Refresh Token)
- [ADR-003 — Fonte Única de Auth](./ADR-003-arquitetura-alvo-frontend-v2.md#41-fonte-única-de-verdade-correção-estrutural-da-issue-001) — § 4.1
- [issues.md — ALERTA-001](../../../.claude/memory/issues.md) — Storage fragmentado de auth
