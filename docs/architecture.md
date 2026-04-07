# Architecture

## Stack
- Framework: Next.js 16.2.2
- Authentication: next-auth v4.24.13
- UI: React 19 + Tailwind CSS
- Language: TypeScript

## Padrão Arquitetural
- Padrão: Feature-based
- Justificativa: Organização por funcionalidades

## Estrutura de Pastas
```
src/
├── app/                    # Next.js App Router
├── features/
│   └── auth/              # Autenticação
│       ├── components/    # Componentes de auth
│       ├── hooks/         # Hooks de autenticação
│       └── services/      # Serviços de autenticação
├── lib/                    # Utilitários e configurações
└── types/                  # Tipos TypeScript
```

## Decisões Técnicas (ADRs)
| Data | Decisão | Justificativa |
|------|---------|---------------|
| 2026-04-06 | NextAuth com Credentials | Autenticação via email/senha |

## Restrições
- Usar NextAuth v4 com App Router
- Provider de sessão client-side
- Validação com Zod em formulários