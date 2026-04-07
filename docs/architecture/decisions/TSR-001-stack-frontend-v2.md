# TSR-001 — Stack Frontend v2 (freela-web-v2)

- **Data:** 2026-03-27
- **Status:** Aprovação pendente
- **ADR Base:** ADR-003 — Arquitetura Alvo do Frontend v2
- **ADRs relacionados:** ADR-001 (Layered Backend), ADR-002 (REST + JWT)
- **Autor:** Tech Lead / Solutions Architect
- **Versão:** 1.0

---

## 1. Resumo Executivo

**Recomendação:** Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Zustand + TanStack Query + axios + Zod + Vitest + Playwright

**Justificativa:** O ADR-003 exige middleware nativo de autenticação por persona, route groups com proteção declarativa e isolamento total entre contextos `contractor/` e `freelancer/`. O **Next.js App Router** é a única opção dentro das restrições do projeto (Next ou React) que entrega esses requisitos de forma nativa — sem implementação manual de guards. O time já tem familiaridade com o ecossistema (legado em React + shadcn + Tailwind), eliminando curva de aprendizado nas partes não-framework. A coexistência com o legado é garantida por deploy em subdomínio distinto, sem acoplamento de código.

---

## 2. Contexto Analisado

### 2.1 Do Arquiteto (ADR-003)

| Item | Valor |
|------|-------|
| Padrão | Modular Architecture — 3 camadas (UI / Application / Domain) |
| Personas | `contractor/` e `freelancer/` — módulos totalmente isolados |
| Auth | REST + JWT com refresh token rotativo (ADR-002) |
| Fitness functions | Isolamento garantido por linter + CI + testes e2e |
| Contratos de API | Sempre derivados de `api-contracts.md` — nunca inferidos |
| Coexistência | Legado e v2 em subdomínios distintos durante migração |
| Roteamento | App Router groups: `(public)/`, `(auth)/(contractor)/`, `(auth)/(freelancer)/` |
| Auth storage | Fonte única — objeto `authUser` com role + token + expiresAt |
| Cobertura mínima | ≥ 80% nos módulos `domain/` e `application/` |

### 2.2 Do Legado (gig-genius-gateway)

| Item | Valor |
|------|-------|
| Framework | React 18 + Vite |
| Familiaridade do time | Alta (todo o legado foi construído nessa stack) |
| UI / Styling | shadcn/ui + Radix + Tailwind CSS 3.4 |
| Data fetching | TanStack Query v5 |
| Forms + validação | React Hook Form + Zod |
| HTTP | fetch nativo via TanStack Query |
| Testes | Vitest + React Testing Library (83 testes passando) |
| Bugs críticos | ISSUE-001 (auth fragmentada), BUG-PAYMENT-404 (payload inferido) |

### 2.3 Do Time

| Dimensão | Avaliação |
|----------|-----------|
| React / TypeScript | Alta — todo o legado desenvolvido com esse stack |
| Next.js App Router | Moderada — estrutura de pastas similar ao legado |
| Angular / Vue | Zero — explicitamente proibido |
| Zustand | Moderada — documentado no legado como opção no `features/auth/store/` |
| Tailwind + shadcn/ui | Alta — já em uso no legado |
| Zod | Alta — já em uso no legado (React Hook Form + Zod) |
| Vitest + RTL | Alta — 83 testes existentes no legado |
| Playwright (e2e) | Baixa — não estava no legado, curva de 1-2 semanas |

---

## 3. Análise Comparativa — TSR-001: Framework

### 3.1 Opções avaliadas

| Critério | Peso | Next.js 15 App Router | React + Vite + RR v6 |
|----------|------|----------------------|----------------------|
| Time Expertise | 30% | 4 (App Router = nova API, base React = alta) | 5 (idêntico ao legado) |
| Ecosystem Maturity | 20% | 5 (maduro, Vercel-backed, ampla adoção) | 5 (maduro, estável) |
| Pattern Fit | 20% | 5 (middleware nativo de auth, route groups, RSC) | 3 (guards manuais, sem middleware, sem agrupamento nativo) |
| Performance/Cost | 15% | 5 (SSR/SSG, edge middleware, code splitting automático) | 4 (SPA, sem SSR, TTFB mais alto) |
| Hiring Market | 10% | 5 (Next.js é o padrão de mercado para React) | 4 (React puro tem mercado grande) |
| Maintenance | 5% | 5 (Vercel + comunidade ativa, LTS claro) | 5 (estável, sem riscos) |
| **TOTAL ponderado** | 100% | **4,65** | **4,35** |

### 3.2 Análise qualitativa do Pattern Fit (critério decisivo)

O ADR-003 exige **3 requisitos estruturais** que determinam a decisão:

| Requisito ADR-003 | Next.js App Router | React + Vite |
|-------------------|--------------------|--------------|
| Middleware de auth que valida JWT **antes** de renderizar qualquer página privada | ✅ `middleware.ts` nativo — executa no edge antes do render | ❌ Requer `ProtectedRoute` wrapper em cada rota — implementação manual propensa a falhas |
| Route groups `(contractor)/` e `(freelancer)/` com layout exclusivo por persona | ✅ Nativo via folder groups `(name)/` | ❌ Não existe — requer convenção manual sem garantia estrutural |
| Isolamento de persona garantido **pela estrutura do filesystem** | ✅ O próprio roteador impõe a separação | ❌ Separação existe apenas por convenção — qualquer dev pode quebrar acidentalmente |

> **Conclusão:** React + Vite requer que o time **discipline-se** para implementar o que o ADR exige. Next.js App Router entrega esses requisitos como **garantia da plataforma**, não como convenção. Em um projeto cujos bugs críticos (ISSUE-001, ISSUE-004) foram causados exatamente por ausência de garantias estruturais, a plataforma que impõe as proteções por design é a escolha correta.

---

## 4. Stack Recomendada ⭐

### 4.1 Backend-for-Frontend / Framework

| Componente | Decisão | Versão | Justificativa |
|-----------|---------|--------|---------------|
| Framework | **Next.js** | 15.x (App Router) | Middleware nativo de auth, route groups por persona, RSC para pages sem estado |
| Language | **TypeScript** | 5.x strict | Herda padrão do ecossistema Freela; `strict: true` sem `any` |
| Runtime | **Node.js** | 20 LTS | Estável, suportado pelo Next.js |

### 4.2 Styling — TSR-005

| Componente | Decisão | Versão | Justificativa |
|-----------|---------|--------|---------------|
| CSS framework | **Tailwind CSS** | v4.x | Team já domina; v4 com CSS variables nativas + performance melhorada |
| Component system | **shadcn/ui** | latest | Já em uso no legado; Radix UI por baixo garante acessibilidade WCAG 2.1 AA; componentes são copiados para o repo, não dependência externa |
| Variants | **class-variance-authority (cva)** | latest | Já em uso no legado; padrão com shadcn |
| Icons | **Lucide React** | latest | Já em uso no legado |
| Notificações | **Sonner** | latest | Já em uso no legado; integra com shadcn out-of-the-box |

> **Por que Tailwind v4:** A v4 usa CSS custom properties como tokens nativos, eliminando necessidade de `tailwind.config.js` para a maioria dos casos, e tem performance de build significativamente melhor. Não há breaking change conceitual para time familiarizado com v3.

### 4.3 State Management — TSR-002

| Componente | Decisão | Versão | Justificativa |
|-----------|---------|--------|---------------|
| Global state | **Zustand** | 5.x | Minimal API; sem boilerplate; stores isoladas por persona (`useContractorStore`, `useFreelancerStore`); sem Provider wrapper |
| Server state / cache | **TanStack Query** | v5 | Já no legado; cache automático, deduplicação de requests, loading/error states declarativos; integra com Next.js App Router |
| Form state | **React Hook Form** | v7 | Já no legado; performance-first (sem re-render por keystroke) |

**Isolamento de estado por persona:**
```
stores/
  auth.store.ts         ← fonte única (Zustand) — role, token, expiresAt
  contractor.store.ts   ← estado UI do contratante (vagas abertas, filtros etc.)
  freelancer.store.ts   ← estado UI do freelancer (jobs ativos, agenda etc.)
```

> **Por que Zustand e não Jotai:** Zustand tem API mais próxima de `useState` + é o que estava documentado como opção no legado. Jotai é excelente mas requer mental model de atoms que o time não tem. Context API descartada — não escala para isolamento de duas personas com estado assíncrono.

### 4.4 HTTP Client + Refresh Token — TSR-003

| Componente | Decisão | Versão | Justificativa |
|-----------|---------|--------|---------------|
| HTTP client | **axios** | 1.x | Interceptores de request/response maduros; essencial para implementar refresh token transparente; fetch nativo não tem interceptores |
| Refresh strategy | **Interceptor de 401 com fila** | — | Ver detalhe abaixo |

**Política de refresh token (resolve ADR-003 § 4.5):**

```
Fluxo de interceptor axios:
  1. Request sai com Bearer {token} no header
  2. Se response = 401:
     a. Primeira chamada → dispara POST /auth/refresh com {refreshToken}
     b. Chamadas simultâneas → enfileiradas (não disparam refresh múltiplo)
     c. Refresh OK → retenta todas as chamadas enfileiradas com novo token
     d. Refresh FAIL → logout() + redirect /login + limpa authUser do storage
  3. Nunca expor token fora do interceptor (apenas auth.storage.ts lê/escreve)
```

> **Por que axios e não fetch nativo:** O fetch nativo não tem interceptores. TanStack Query faz retry, mas não implementa refresh transparente com fila. A combinação correta é: **axios** como transporte (interceptores) + **TanStack Query** como camada de cache/estado de servidor em cima do axios.

### 4.5 Validação de Contratos de API — TSR-004

| Componente | Decisão | Versão | Justificativa |
|-----------|---------|--------|---------------|
| Schema validation | **Zod** | 3.x | Já no legado (React Hook Form + Zod); runtime validation + inferência de tipos TypeScript; parse não silencia erros |

**Estratégia de validação na fronteira (resolve ADR-003 § 5.2):**

```typescript
// Padrão obrigatório em todo *.api.ts
const responseSchema = z.object({ ... })  // derivado de api-contracts.md

async function fetchVacancy(id: string) {
  const raw = await http.get(`/vacancies/${id}`)
  const result = responseSchema.safeParse(raw.data)
  if (!result.success) {
    logger.error('CONTRACT_VIOLATION', { endpoint, errors: result.error })
    // Lança erro — nunca silencia desvio de contrato
    throw new ContractViolationError(result.error)
  }
  return result.data
}
```

> **Por que Zod e não Yup/Valibot:** Zod já é conhecimento do time (legado). Inferência TypeScript nativa elimina duplicação de tipos. Valibot tem bundle menor mas ecossistema menor; Yup não tem inferência tão boa. Consistência com o legado tem valor real.

### 4.6 Testes — TSR-006

| Camada | Ferramenta | Cobertura mínima | O que testar |
|--------|-----------|-----------------|-------------|
| Unit (domain/ + application/) | **Vitest** | **≥ 80%** | Regras de domínio puras (`vacancy.rules.ts`, `job.rules.ts`), hooks de orquestração isolados com mocks de API |
| Integration (components + hooks) | **Vitest + React Testing Library** | **≥ 60%** | Componentes com estado real, interações de usuário, integração hook ↔ store |
| E2E | **Playwright** | Fluxos críticos 100% | Auth por persona, proteção de rota, pagamento, candidatura |

**Fluxos e2e obrigatórios (ADR-003 § 7):**
- [ ] Login como contratante → redirect `/contractor/dashboard` → acesso negado a `/freelancer/*`
- [ ] Login como freelancer → redirect `/freelancer/dashboard` → acesso negado a `/contractor/*`
- [ ] Refresh token expirado → logout automático → redirect `/login`
- [ ] Fluxo completo de pagamento (regress BUG-PAYMENT-404)
- [ ] Exclusão de vaga → redirect canônico (regress ISSUE-004)

> **Por que Playwright e não Cypress:** Playwright é mais rápido, suporta múltiplas abas nativamente (crítico para testar sync de auth entre abas — ADR-003 § 4.4), e tem melhor suporte a Next.js.

### 4.7 Lint e Import Boundaries — TSR-007

| Ferramenta | Regra | Enforcement |
|-----------|-------|-------------|
| **ESLint + eslint-plugin-import** | `contractor/` nunca importa de `freelancer/` e vice-versa | CI gate — build quebra se violado |
| **eslint-plugin-boundaries** | Define `src/modules/contractor/` e `src/modules/freelancer/` como zones isoladas | Configuração declarativa de fronteiras |
| **Custom ESLint rule** | Proibir `navigate(-1)` em handlers de ação destrutiva | `no-navigate-back-on-destructive` |
| **Grep no CI** | Nenhum `localStorage` fora de `auth/infrastructure/auth.storage.ts` | Script bash no pipeline |

**Configuração base de `eslint-plugin-boundaries`:**
```json
{
  "elements": [
    { "type": "module-auth",        "pattern": "src/modules/auth/**" },
    { "type": "module-contractor",  "pattern": "src/modules/contractor/**" },
    { "type": "module-freelancer",  "pattern": "src/modules/freelancer/**" },
    { "type": "module-shared",      "pattern": "src/modules/shared/**" },
    { "type": "components",         "pattern": "src/components/**" },
    { "type": "lib",                "pattern": "src/lib/**" }
  ],
  "rules": [
    { "from": "module-contractor", "disallow": ["module-freelancer"] },
    { "from": "module-freelancer", "disallow": ["module-contractor"] }
  ]
}
```

---

## 5. Estratégia de Coexistência com o Legado — TSR-008

### 5.1 Modelo de deploy

| Aspecto | Estratégia |
|---------|-----------|
| Domínios | Legado: `app.freela.com.br` → v2: `v2.freela.com.br` (subdomínio) |
| Auth tokens | **Incompatíveis** — sem SSO no período de transição; usuário faz login separado em cada versão |
| API backend | Ambos apontam para a mesma API (`freela-server` v1, e futuramente `freela-api-v2`) |
| Base URL dev | `http://localhost:3000` (backend) — mesma que o legado |
| CI/CD | Pipelines independentes — v2 não bloqueia deploy do legado |

### 5.2 Rollout por persona

```
Fase 1 — Contratante (prioridade)
  Contexto: ISSUE-001 e BUG-PAYMENT-404 afetam principalmente o fluxo do contratante
  Escopo: login → dashboard → criar vaga → detalhe vaga → pagamento → mensagens
  Critério de go-live: QA valida todos os fluxos críticos, zero regressão em pagamento

Fase 2 — Freelancer
  Escopo: login → dashboard → vagas disponíveis → aceitar job → agenda → histórico
  Critério de go-live: QA valida fluxos de candidatura e agenda, paridade com legado

Fase 3 — Desativação do legado
  Critério: Contratante + Freelancer migrados e validados | Tech Lead confirma paridade
  Ação: Redirect do domínio legado para v2 + arquivamento do repo gig-genius-gateway
```

### 5.3 Migração de componentes do legado

| Componente legado | Estratégia |
|-------------------|-----------|
| `shadcn/ui` components | **Reutilizar** — instalar fresh no v2 via `npx shadcn@latest add` |
| TanStack Query config | **Reutilizar** — padrão de queries pode ser portado |
| Zod schemas | **Reutilizar** — schemas de forms podem ser portados após auditoria |
| React Hook Form configs | **Reutilizar** com revisão |
| `AuthContext.tsx` | **Descartar** — substituir por `auth.storage.ts` + Zustand (fonte única) |
| `ModeContext.tsx` | **Descartar** — causa raiz estrutural da ISSUE-001 |
| `pages/` (44 arquivos) | **Não portar** — reescrever em `app/(auth)/(contractor)/` e `app/(auth)/(freelancer)/` com nova arquitetura |
| `lib/api.ts` (fetch nativo) | **Descartar** — substituir por axios com interceptor de refresh |

---

## 6. Análise de Riscos

| Risco | Prob. | Impacto | Mitigação |
|-------|-------|---------|-----------|
| Curva de aprendizado do Next.js App Router (RSC, Server Actions) | Média | Médio | Adotar RSC apenas para pages estáticas/de dados inicialmente; Client Components para interatividade; evoluir gradualmente |
| Playwright não estava no legado — ramp-up da equipe | Média | Baixo | 1-2 semanas de setup; scripts iniciais são simples; Playwright tem excelente DX |
| Tailwind v4 ainda relativamente nova (lançada Jan 2025) | Baixa | Baixo | API CSS-first é mais estável que config JS; fallback para v3 possível sem refactor de componentes |
| Tokens incompatíveis entre legado e v2 forçam duplo login durante transição | Alta | Baixo | UX aceitável no período de transição; comunicar usuários piloto explicitamente |
| `eslint-plugin-boundaries` requer configuração cuidadosa | Baixa | Médio | Configuração declarativa bem documentada; false positives resolvidos com whitelist |

---

## 7. Roadmap de Evolução

### Fase 1 — Setup + Persona Contratante (0-2 meses)
- Scaffold Next.js 15 + TypeScript + Tailwind v4 + shadcn/ui
- Configurar ESLint (boundaries + custom rules) + Vitest + Playwright
- Implementar `modules/auth/` completo (storage, interceptor axios, refresh token)
- Implementar persona `contractor/` completa com testes e2e dos fluxos críticos
- Deploy em `v2.freela.com.br` — acesso restrito a piloto interno
- **Trigger para Fase 2:** QA aprova fluxo contratante sem regressão em pagamento

### Fase 2 — Persona Freelancer (2-4 meses)
- Implementar `modules/freelancer/` completo
- Testes e2e de candidatura e agenda
- Deploy da persona freelancer em v2
- **Trigger para Fase 3:** QA aprova paridade completa entre v2 e legado

### Fase 3 — Desativação do Legado (4-5 meses)
- Redirect do domínio legado para v2
- Monitoramento por 2 semanas
- Arquivamento do repo `gig-genius-gateway`
- **Considerar:** migração para `freela-api-v2` (NestJS) como backend principal

---

## 8. Custos Estimados (TCO — 12 meses)

| Componente | Setup | Mensal | Observação |
|------------|-------|--------|------------|
| Vercel (deploy Next.js) | $0 | $0–$20 | Free tier cobre projetos médios; Pro se necessário |
| Domínio / SSL subdomínio | $0 | $0 | Configuração no DNS existente |
| Todas as libs (Tailwind, shadcn, Zustand, Zod, etc.) | $0 | $0 | Open source |
| Playwright CI (GitHub Actions) | $0 | ~$5–$10 | Minutos de CI |
| **Total** | **$0** | **$5–$30/mês** | Custo marginal mínimo |

---

## 9. Campos para `.claude/project.toml`

```toml
[stack]
framework   = "Next.js"          # Next.js 15 App Router
language    = "TypeScript"       # strict mode, sem any
styling     = "Tailwind v4 + shadcn/ui + cva"
state       = "Zustand 5 + TanStack Query v5"
auth        = "JWT"              # refresh via axios interceptor
http        = "axios 1.x"        # interceptor de 401 + refresh token com fila
validation  = "Zod 3.x"         # schema derivado de api-contracts.md, runtime parse
forms       = "React Hook Form v7 + Zod"
tests       = "Vitest + RTL + Playwright"
icons       = "Lucide React"
toasts      = "Sonner"
lint        = "ESLint + eslint-plugin-boundaries + custom rules"
```

---

## 10. Resumo Executivo para Aprovação

**Stack definida:**
> Next.js 15 (App Router) · TypeScript strict · Tailwind CSS v4 + shadcn/ui · Zustand + TanStack Query · axios com interceptor de refresh · Zod para validação de contratos · Vitest + RTL + Playwright · ESLint com `eslint-plugin-boundaries`

**Por que esta combinação:**
> O ADR-003 exige isolamento de personas com garantia estrutural, middleware de auth antes do render e contratos de API sempre derivados. Next.js App Router é a única opção dentro das restrições que entrega esses requisitos nativamente — não por convenção do time, mas pela plataforma. O restante da stack mantém familiaridade máxima com o legado (shadcn, Tailwind, Zod, TanStack Query, Vitest), reduzindo a curva para zero nas partes não-framework.

**Bugs críticos do legado estruturalmente eliminados:**
- ISSUE-001 (mescla de perfis) → Zustand store por persona + `auth.storage.ts` como única escrita no localStorage
- BUG-PAYMENT-404 (payload inferido) → Zod schema obrigatório na fronteira de cada `*.api.ts`
- ISSUE-004 (navigate(-1)) → ESLint custom rule que proíbe `navigate(-1)` em handlers de ação destrutiva

**Rollout:** Fase 1 = persona contratante (0-2 meses) → Fase 2 = freelancer (2-4 meses) → Fase 3 = desativação legado (4-5 meses)

---

## 11. Checklist de Aprovação

- [ ] Tech Lead (este documento)
- [ ] Arquiteto Estratégico (alinhamento com ADR-003)
- [ ] Dev Frontend (viabilidade de implementação)
- [ ] QA (estratégia de testes e2e aceitável)
- [ ] PO (timeline e custo OK)

---

## 12. Docs a Atualizar Após Aprovação

- [x] `docs/architecture/decisions/TSR-001-stack-frontend-v2.md` — este documento
- [ ] `.claude/project.toml` — preencher campos de stack (ver seção 9)
- [ ] `.claude/memory/decisions.md` — registrar decisões pendentes como resolvidas
- [ ] `docs/architecture/api-contracts.md` — criar stub com estratégia REST + JWT
- [ ] Obsidian: `thinkworld/freela/front-v2/decisoes.md` — registrar TSR-001

---

## Referências

- [ADR-003 — Arquitetura Alvo do Frontend v2](./ADR-003-arquitetura-alvo-frontend-v2.md)
- [Legado — architecture.md](../../../../../gig-genius-gateway/docs/architecture.md)
- [Obsidian — decisoes front-v2](obsidian://open?vault=Jonatan&file=thinkworld/freela/front-v2/decisoes)
- [Obsidian — bugs legado](obsidian://open?vault=Jonatan&file=thinkworld/freela/gig-genius-gateway/bugs)
