# Changelog

Todas as mudanças notáveis deste projeto serão documentadas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
seguindo [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.3.0] - 2026-04-06

### Updated
- Página de login com design completo (metade esquerda branca, metade direita laranja)
- Formulário com campos de E-mail e Senha com asterisco vermelho
- Toggle de mostrar/ocultar senha
- Botão "Entrar →" em tom bege/areia
- Links "Esqueci minha senha" e "Cadastre-se grátis" com cores corretas
- Logo "FreeLa" estilizado
- Área informativa com formas geométricas e texto "Bom te ver de volta"
- Botões de voltar e Notion nos cantos inferiores

## [0.2.0] - 2026-04-06

### Added
- Configuração do NextAuth com Credentials Provider
- API route `/api/auth/[...nextauth]`
- Provider de sessão (`AuthProvider`)
- Página de login em `/login`
- Hook `useAuth` para manipulação de sessão
- Middleware para proteção de rotas
- Validação de formulários com Zod
- Tipos TypeScript para NextAuth (`next-auth.d.ts`)
- Schema de validação para login

## [0.1.0] - 2026-04-06
### Added
- Setup inicial do projeto Next.js 16.2.2
- Tailwind CSS configurado