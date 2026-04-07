# ADR-003 — Arquitetura Alvo do Frontend v2 (freela-web-v2)

- **Data:** 2026-03-27
- **Status:** Proposto
- **Repos afetados:** freela-web-v2, gig-genius-gateway (coexistência)
- **ADRs relacionados:** ADR-001 (Layered Backend), ADR-002 (REST + JWT)
- **Autor:** Software Architect
- **Aprovação pendente:** Tech Lead (TSR obrigatório — ver seção 8)

---

## 1. Contexto

O legado (`gig-genius-gateway`) acumulou fragilidades estruturais que geraram bugs críticos em produção. A análise dos bugs documentados revela dois vetores principais de falha:

### 1.1 Vetores de falha identificados no legado

| Bug | Causa Raiz Arquitetural | Risco |
|-----|------------------------|-------|
| ISSUE-001 (mescla de perfis) | Estado de autenticação fragmentado; sem isolamento entre personas; race condition entre contextos | Crítico |
| BUG-PAYMENT-404 | Ausência de contrato formal entre frontend e backend; payload construído por inferência | Crítico |
| ISSUE-002/003 (renderização vaga fechada) | Lógica de estado de domínio acoplada ao componente; sem camada de regras de negócio | Médio |
| ISSUE-004 (redirecionamento pós-ação) | Navegação baseada em histórico (`navigate(-1)`) sem destino canônico por fluxo | Baixo |

### 1.2 Fragilidades estruturais do legado

**Problema 1 — Ausência de isolamento de personas:**
Todas as rotas de contratante e freelancer vivem no mesmo `App.tsx` num único `<Routes>` flat, sem proteção por role, sem namespace de rota e sem separação de estado. O `ModeContext` tentava compensar isso via toggle em runtime, mas sem garantia de limpeza de estado entre troca de perfis.

**Problema 2 — Storage fragmentado:**
`authUser` e `userRole` armazenados em chaves separadas no `localStorage`, criando janela de inconsistência. A ISSUE-001 foi a consequência direta desse padrão.

**Problema 3 — Ausência de camada de contrato com a API:**
Cada página consumia a API com payload construído diretamente, sem tipagem derivada de contrato. O BUG-PAYMENT-404 ocorreu porque o frontend inferiu o contrato incorretamente (`{ value, comment }` vs `{ method, vacancyId }`).

**Problema 4 — Estrutura flat de páginas:**
44 páginas em `src/pages/` sem agrupamento por domínio, sem proteção de rota, sem separação visual entre o que é público, privado-contratante e privado-freelancer.

**Problema 5 — Estado local acoplado à UI:**
Lógica de negócio (`if status === 'closed' show X`) vive dentro do JSX dos componentes, sem camada de domínio isolada para testar.

### 1.3 Restrições do novo frontend

- Framework: **Next.js** (App Router) ou React puro
- NÃO Angular, NÃO Vue
- Coexistência temporária com legado durante migração
- Auth: REST + JWT com refresh token rotativo (ADR-002)
- Contratos de API: sempre derivados do Swagger/api-contracts.md do backend

---

## 2. Decisão

Adotar **Modular Architecture com separação explícita de personas**, organizada em três camadas conceituais:

```
UI Layer         → Componentes, páginas, rotas
Application Layer → Hooks de orquestração, casos de uso de UI
Domain Layer     → Regras de negócio puras, contratos de API
```

Complementada por **dois módulos de persona totalmente isolados** (`contractor/` e `freelancer/`), com estado de autenticação centralizado em fonte única de verdade.

---

## 3. Estrutura de Módulos Alvo

### 3.1 Organização por personas e responsabilidade

```
src/
│
├── app/                          # Roteamento (Next.js App Router ou React Router)
│   ├── (public)/                 # Rotas públicas — sem autenticação
│   │   ├── login/
│   │   ├── cadastro/
│   │   ├── esqueci-senha/
│   │   ├── redefinir-senha/
│   │   └── termos-privacidade/
│   │
│   ├── (auth)/                   # Middleware de autenticação — valida JWT antes de renderizar
│   │   │
│   │   ├── (contractor)/         # Persona: Contratante
│   │   │   ├── dashboard/
│   │   │   ├── criar-vaga/
│   │   │   ├── detalhe-vaga/[id]/
│   │   │   ├── perfil/
│   │   │   ├── configuracoes/
│   │   │   ├── mensagens/
│   │   │   ├── carteira/
│   │   │   ├── ajuda/
│   │   │   └── layout.tsx        # Layout exclusivo do contratante
│   │   │
│   │   └── (freelancer)/         # Persona: Freelancer
│   │       ├── dashboard/
│   │       ├── vagas/
│   │       ├── agenda/
│   │       ├── aceitar-job/[id]/
│   │       ├── perfil/
│   │       ├── historico/
│   │       ├── avaliacoes/
│   │       ├── configuracoes/
│   │       ├── mensagens/
│   │       ├── carteira/
│   │       └── layout.tsx        # Layout exclusivo do freelancer
│   │
│   └── layout.tsx                # Layout raiz (providers globais)
│
├── modules/                      # Lógica de domínio isolada por módulo
│   │
│   ├── auth/                     # Módulo de autenticação (transversal)
│   │   ├── domain/
│   │   │   ├── auth.types.ts     # Tipos: AuthUser, Role, Token
│   │   │   └── auth.rules.ts     # Regras: validar token, extrair role do JWT
│   │   ├── application/
│   │   │   ├── useAuth.ts        # Hook: login, logout, refresh
│   │   │   └── useAuthGuard.ts   # Hook: valida role, redireciona se não autorizado
│   │   ├── infrastructure/
│   │   │   ├── auth.storage.ts   # Fonte única: leitura/escrita de authUser (1 chave)
│   │   │   └── auth.api.ts       # Contratos: POST /auth/login, POST /auth/logout
│   │   └── index.ts              # Barrel export público do módulo
│   │
│   ├── contractor/               # Módulo exclusivo do contratante
│   │   ├── domain/
│   │   │   ├── contractor.types.ts
│   │   │   └── vacancy.rules.ts  # Ex: canShowCandidates(vacancy), canPay(vacancy)
│   │   ├── application/
│   │   │   ├── useVacancy.ts
│   │   │   ├── usePayment.ts
│   │   │   └── useDashboard.ts
│   │   ├── infrastructure/
│   │   │   └── contractor.api.ts # Contratos derivados de api-contracts.md
│   │   └── index.ts
│   │
│   ├── freelancer/               # Módulo exclusivo do freelancer
│   │   ├── domain/
│   │   │   ├── freelancer.types.ts
│   │   │   └── job.rules.ts
│   │   ├── application/
│   │   │   ├── useJob.ts
│   │   │   ├── useAgenda.ts
│   │   │   └── useDashboard.ts
│   │   ├── infrastructure/
│   │   │   └── freelancer.api.ts
│   │   └── index.ts
│   │
│   └── shared/                   # Módulo compartilhado (sem estado de persona)
│       ├── domain/
│       │   └── pagination.types.ts
│       ├── application/
│       │   └── useMessages.ts
│       └── infrastructure/
│           └── http.client.ts    # Cliente HTTP configurado (interceptor de JWT)
│
├── components/                   # Componentes de UI (sem lógica de negócio)
│   ├── ui/                       # Primitivos de design system
│   └── shared/                   # Componentes reutilizáveis entre personas
│
└── lib/                          # Utilitários puros (sem efeitos colaterais)
    ├── token.utils.ts            # Parse de JWT, verificação de expiração
    └── date.utils.ts
```

### 3.2 Fronteiras entre camadas

| Regra | Justificativa |
|-------|--------------|
| Páginas NUNCA acessam `localStorage` diretamente | Previne a ISSUE-001 — toda leitura/escrita via `auth.storage.ts` |
| Páginas NUNCA constroem payloads de API | Previne o BUG-PAYMENT-404 — toda chamada via módulo `infrastructure/` |
| Componentes NUNCA contêm regras de negócio | Previne ISSUE-002/003 — toda decisão de renderização baseada em função de domínio |
| Navegação pós-ação SEMPRE usa destino canônico | Previne ISSUE-004 — nunca `navigate(-1)` em ação destrutiva |
| Módulo `contractor/` NUNCA importa de `freelancer/` e vice-versa | Isolamento de personas garantido pelo linter |

---

## 4. Estratégia de Autenticação

### 4.1 Fonte única de verdade (correção estrutural da ISSUE-001)

```
LEGADO (falho):
  localStorage['authUser'] = { id, email, name }
  localStorage['userRole'] = 'contractor' | 'freelancer'
  → Duas chaves → inconsistência possível

V2 (correto):
  localStorage['authUser'] = {
    id, email, name,
    role: 'contractor' | 'provider',    ← extraído do JWT no login
    token: 'jwt...',
    refreshToken: 'refresh...',
    expiresAt: timestamp
  }
  → Uma chave → leitura/escrita centralizada em auth.storage.ts
```

### 4.2 Fluxo de autenticação e roteamento por persona

```
POST /auth/login
  → Resposta: { token, user }
  → role extraído do payload do JWT (sem chamada extra a /users/contractors)
  → authUser salvo em fonte única
  → Redirect:
      role === 'contractor' → /contractor/dashboard
      role === 'provider'   → /freelancer/dashboard
```

### 4.3 Proteção de rotas por grupo de persona

```
Middleware (Next.js) ou ProtectedRoute (React Router):

  /contractor/* → exige authUser.role === 'contractor'
  /freelancer/* → exige authUser.role === 'provider'
  /(public)/*  → sem autenticação

  Qualquer acesso cruzado → redirect para /login com returnUrl
```

### 4.4 Sincronização entre abas

Implementar `storage event listener` no bootstrap da aplicação para detectar logout ou troca de token em outras abas e forçar re-render do estado de auth — solução já validada no legado (ISSUE-001).

### 4.5 Refresh token

Interceptor no cliente HTTP que, ao receber `401`, tenta refresh antes de retornar erro. Se refresh falhar → logout + redirect para /login. Nunca armazenar token em texto puro fora da chave `authUser`.

### 4.6 ⚠️ Nota crítica: valor do role no JWT vs. nomenclatura interna do frontend

> A persona é chamada de **`freelancer`** internamente no frontend (pastas de rota, módulos, stores), mas o JWT emitido pelo backend usa **`role: 'provider'`**. São dois namespaces distintos com propósitos distintos:
>
> | Contexto | Valor | Exemplo |
> |----------|-------|---------|
> | Nomenclatura interna do frontend | `freelancer` | `app/(auth)/(freelancer)/`, `modules/freelancer/`, `useFreelancerStore` |
> | Valor do campo `role` no JWT | `provider` | `authUser.role === 'provider'` |
>
> **Regra:** A camada de autenticação (`auth.storage.ts`, `middleware.ts`, `auth.rules.ts`) deve **sempre** comparar contra `'provider'`, nunca contra `'freelancer'`. O nome das pastas e módulos é cosmético e não precisa mudar — o que importa é o valor que sai do JWT e que entra nas guards de rota.
>
> **Tipo correto:** `role: 'contractor' | 'provider'`

---

## 5. Estratégia de Contratos de API

### 5.1 Princípio

> **O frontend nunca infere o contrato. Sempre deriva.**

Todo arquivo `*.api.ts` em `infrastructure/` deve:
1. Ter os tipos de request/response derivados do `api-contracts.md` do backend (ou do Swagger)
2. Ser o único lugar do sistema que conhece rota, método HTTP e formato do payload
3. Ser revisado pelo Tech Lead sempre que o backend publicar nova versão do contrato

### 5.2 Validação de contrato na fronteira

Usar validação de schema (biblioteca a ser definida no TSR) na resposta de cada endpoint crítico. Falha de validação deve logar o desvio, não silenciar.

---

## 6. Estratégia de Coexistência com o Legado

### 6.1 Durante o período de migração

| Aspecto | Estratégia |
|---------|-----------|
| Deploy | Legado e v2 em domínios/subdomínios distintos (decisão de DevOps) |
| Auth | Tokens incompatíveis entre legado e v2 — sem SSO no período de transição |
| Base URL da API | Ambos apontam para a mesma API de backend |
| Migração de usuários | Gradual por persona — não migrar tudo ao mesmo tempo |

### 6.2 Critério de desativação do legado

O legado pode ser desativado quando:
- [ ] Todas as rotas de contratante migradas e validadas por QA
- [ ] Todas as rotas de freelancer migradas e validadas por QA
- [ ] Zero regressão nos fluxos críticos: auth, pagamento, candidatura
- [ ] Tech Lead confirma paridade funcional

---

## 7. Fitness Functions (Critérios de Saúde Arquitetural)

| Critério | Meta | Como Verificar |
|----------|------|---------------|
| Isolamento de personas | Módulo `contractor/` e `freelancer/` nunca se importam mutuamente | Linter + regra de import no CI |
| Fonte única de auth | Só `auth.storage.ts` escreve/lê `authUser` no storage | Grep por `localStorage` no CI — qualquer acesso fora do módulo = falha de build |
| Contratos de API | Nenhum payload construído fora de `*.api.ts` | Code review obrigatório em PRs que tocam chamadas HTTP |
| Roteamento por role | Nenhuma página de persona `contractor` acessível sem `role === 'contractor'` | Testes e2e de proteção de rota |
| Navegação canônica | Nenhum `navigate(-1)` em ação destrutiva | Linter custom rule |
| Cobertura mínima | ≥ 80% nos módulos `domain/` e `application/` | CI gate |

---

## 8. Itens para TSR (Tech Lead)

Os seguintes itens são decisões de **implementação e tecnologia** que estão fora do escopo deste ADR e devem ser definidos pelo Tech Lead no TSR correspondente:

| # | Decisão | Por que é TSR |
|---|---------|--------------|
| TSR-001 | Next.js App Router vs React + Vite + React Router | Escolha de framework e roteador |
| TSR-002 | Gerenciamento de estado (Zustand, Jotai, Context API) | Escolha de biblioteca de estado |
| TSR-003 | Cliente HTTP e interceptores (fetch nativo, axios, ky) | Escolha de biblioteca HTTP |
| TSR-004 | Validação de schema de resposta da API (Zod, Yup, Valibot) | Escolha de biblioteca de validação |
| TSR-005 | Design system / UI library (shadcn/ui, Radix, outra) | Escolha de componentes de UI |
| TSR-006 | Estratégia de testes (Vitest + RTL, Jest, Playwright para e2e) | Escolha de ferramentas de teste |
| TSR-007 | Regra de linter para importação cruzada entre módulos de persona | Ferramenta: ESLint plugin ou equivalente |
| TSR-008 | Estratégia de CI/CD para coexistência (branch? subdomínio? feature flag?) | Decisão de infra/deploy |

> ⚠️ **Nota ao Tech Lead:** O legado usa React 18 + Vite + React Router v6 + TanStack Query + shadcn/ui + Tailwind. A reutilização desse stack no v2 tem vantagem de familiaridade, mas deve ser avaliada contra as capacidades do Next.js App Router para o caso de uso (SSR, middleware de autenticação nativo). Essa avaliação é o TSR-001.

---

## 9. Consequências desta Decisão

### Positivas
- Mescla de perfis (ISSUE-001) estruturalmente impossível com fonte única + isolamento de módulos
- Divergência de payload (BUG-PAYMENT-404) mitigada por contratos tipados derivados de fonte de verdade
- Lógica de domínio testável de forma isolada, sem precisar renderizar componentes
- Onboarding de novos devs mais claro: estrutura de pastas autoexplicativa por persona
- Coexistência com legado sem acoplamento — podem evoluir de forma independente

### Negativas / Trade-offs
- Custo inicial de setup maior que o legado
- Time precisa disciplina para não criar atalhos (importar de módulo de outra persona)
- Fitness functions requerem configuração de CI (dependência de TSR-007 e TSR-008)

### Neutras
- Stack tecnológica ainda aberta — este ADR é agnóstico de framework
- Dark mode não incluído no escopo (lição do legado: definir escopo visual no TSR antes de construir)

---

## 10. Alternativas Consideradas e Rejeitadas

| Alternativa | Motivo da Rejeição |
|-------------|-------------------|
| Manter estrutura flat de pages do legado | Perpetua os problemas de isolamento que causaram ISSUE-001 a ISSUE-004 |
| Single-context de auth com múltiplos campos | Mantém risco de fragmentação; fonte única com objeto consolidado é mais segura |
| Feature flags para separar personas em runtime | Complexidade sem benefício — personas têm rotas e estados completamente distintos |
| Angular ou Vue | Explicitamente proibido pelas restrições do projeto |
| Migração completa antes do lançamento | Risco operacional; coexistência temporária permite validação gradual |

---

## Referências

- [Legado — architecture.md](../../../../../../gig-genius-gateway/docs/architecture.md)
- [Legado — api-contracts.md](../../../../../../gig-genius-gateway/docs/api-contracts.md)
- [Legado — business-rules.md](../../../../../../gig-genius-gateway/docs/business-rules.md)
- [Obsidian — bugs legado (ISSUE-001 a ISSUE-004, BUG-PAYMENT-404)](obsidian://open?vault=Jonatan&file=thinkworld/freela/gig-genius-gateway/bugs)
- [ADR-002 — REST + JWT](obsidian://open?vault=Jonatan&file=thinkworld/freela/_shared/decisoes)
