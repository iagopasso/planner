# Planner

SaaS web mobile-first para controle financeiro pessoal e familiar, com backend Express, autenticação por sessão, persistência real em SQLite e interface React responsiva.

## Stack

- `apps/backend`: Node.js + Express + TypeScript + SQLite (`node:sqlite`)
- `apps/web`: React + Vite + React Router
- `turbo`: orquestração do monorepo

## O que existe

- autenticação: cadastro, login, logout e recuperação de senha por token persistido
- onboarding inicial e preferências do usuário
- dashboard com saldo realizado, saldo previsto, alertas e compromissos
- receitas
- despesas fixas com recorrência e geração automática de ocorrências
- despesas variáveis
- parcelamentos
- cartões de crédito com próximas faturas e limite disponível
- dívidas com amortização parcial
- metas com aportes
- limites por categoria
- pessoas/membros
- calendário financeiro
- relatórios mensais e anuais

## Rodando localmente

```bash
pnpm install
pnpm dev
```

Apps:

- web: `http://localhost:3000` por padrão
- backend: `http://localhost:3001` por padrão

Se essas portas já estiverem ocupadas no seu ambiente:

```bash
PORT=3002 pnpm --filter backend dev
VITE_BACKEND_TARGET=http://localhost:3002 pnpm exec vite --host 127.0.0.1 --port 3005
```

## Scripts

```bash
pnpm dev
pnpm build
pnpm lint
pnpm test
pnpm --filter backend dev
pnpm --filter web dev
pnpm dev:bg
pnpm dev:bg:status
pnpm dev:bg:logs
pnpm dev:bg:stop
```

## Rodar em background

Para subir `backend` e `web` em background com logs e pid files:

```bash
pnpm dev:bg
```

Comandos uteis:

```bash
pnpm dev:bg:status
pnpm dev:bg:logs
pnpm dev:bg:stop
pnpm dev:bg:restart
```

Arquivos gerados:

- pids e logs ficam em `.run/`
- logs em `.run/logs/backend.log` e `.run/logs/web.log`
