# PrimeBuy
 
Online store built for a family-run business, in production at [primebuyinc.com](https://primebuyinc.com). I designed and built the API, the web client and the deployment.
 
## What it does
 
Customers browse a catalog, build a cart and check out in USD or VES. Payments are manual: the customer uploads a proof of payment and an admin approves or rejects it.
 
- Catalog, cart, multi-step checkout and order tracking
- Prices in USD and VES, using an exchange rate stored on the server (the browser never sends the rate)
- Payment methods: Zelle, Zinli, Pago Móvil and bank transfer
- Admin area: payment review, order status changes and product management
- Email notifications (Resend) and product images (Cloudinary)
 
## How it is built
 
- **Authentication:** short-lived access tokens and rotating refresh tokens in httpOnly cookies, Argon2 password hashing, Google sign-in and CSRF protection.
- **Security and monitoring:** Helmet security headers, rate limiting and Sentry error monitoring in production.
- **Architecture:** layered (routes, controllers, services, repositories) with dependency injection, so each layer can be tested on its own. Repositories have an in-memory and a MySQL implementation.
- **Integrations:** low-stock alerts through an AWS Lambda function (currently disabled). A failed alert never blocks the stock update.
 
## Stack
 
- **Backend:** Node.js 22, Express, MySQL 8 (Knex), Vitest
- **Frontend:** React, Vite, React Router, Tailwind CSS
- **Infrastructure:** Render (API), Railway (database), Vercel (web client), Docker (API image and local MySQL)
- **Tooling:** pnpm workspaces, GitHub Actions, ESLint
 
## Tests and CI
 
- 409 automated API tests: 231 unit tests and 178 integration and HTTP tests that run against MySQL
- 124 web client tests
 
GitHub Actions runs on every push and pull request to `main`, with four jobs: backend unit tests, backend integration tests against MySQL 8, frontend tests and a frontend build check.
 
## Run it locally
 
Requirements: Node.js 22, [pnpm](https://pnpm.io) and Docker (only for MySQL).
 
```bash
pnpm install
```
 
Copy each `.env.example` to `.env` and fill in the values (the example files list the variable names).
 
```bash
pnpm --filter api dev      # API on port 3000, in-memory storage by default
pnpm --filter web dev      # web client on port 5173
```
 
To use MySQL, set `DB_PROVIDER=mysql` in `apps/api/.env`, make sure the database settings point to your local database, and run:
 
```bash
pnpm --filter api db:up
pnpm --filter api db:migrate
```
 
Run the tests:
 
```bash
pnpm --filter api test        # unit tests
pnpm --filter api test:db     # integration tests (need local MySQL)
pnpm --filter web test:run    # web tests
```
 
## Project structure
 
```text
apps/api/    Express API (routes, controllers, services, repositories, middlewares)
apps/web/    React web client
docker/      local MySQL initialization
docs/        project documentation
.github/     GitHub Actions workflow
```

```
ecommerce-backend-carlitos/
├── apps/
│   ├── api/                    # Backend (Node.js + Express)
│   │   ├── src/
│   │   │   ├── controllers/   # Manejadores HTTP
│   │   │   ├── services/      # Lógica de negocio
│   │   │   ├── repositories/  # Capa de persistencia
│   │   │   ├── routes/        # Definición de rutas
│   │   │   ├── middlewares/   # Middlewares Express
│   │   │   ├── composition/   # Inyección de dependencias
│   │   │   ├── db/            # Migraciones y seeds
│   │   │   ├── config/        # Configuración (env vars)
│   │   │   ├── utils/         # Utilidades compartidas
│   │   │   └── __tests__/     # Tests de integración HTTP
│   │   ├── .env.example       # Variables de entorno
│   │   └── README.md          # Docs específicas del backend
│   │
│   ├── web/                    # Frontend (React + Vite)
│   │   ├── src/
│   │   │   ├── features/      # Módulos por funcionalidad
│   │   │   │   ├── auth/          # Login, registro, JWT
│   │   │   │   ├── product-catalog/
│   │   │   │   ├── shopping-cart/
│   │   │   │   ├── checkout/
│   │   │   │   ├── payment/
│   │   │   │   ├── orders/
│   │   │   │   └── admin/         # Panel administrativo
│   │   │   ├── shared/        # Componentes reutilizables
│   │   │   ├── context/       # Estado global (Auth, Cart)
│   │   │   └── infrastructure/ # API client, config
│   │   ├── .env.example
│   │   └── README.md          # Docs específicas del frontend
│   │
│   └── docs/                   # Documentación técnica
│       ├── purchase-flow.md     # Contrato de dominio del flujo de compra
│       └── database-migration.md # Decisiones arquitectónicas DB
│
├── docker/                     # Configuración Docker
│   └── mysql/init/            # Scripts de inicialización
├── docker-compose.yml          # Docker Compose para MySQL
├── pnpm-workspace.yaml         # Configuración del monorepo
├── package.json                # Scripts globales
├── AGENTS.md                   # Reglas arquitectónicas y de AI
└── README.md                   # Este archivo
```

**Organizational Structure:**
- **Backend**: Layered architecture (routes → controllers → services → repositories)
- **Frontend**: Feature-driven architecture (organized by functionality)
- **Monorepo**: pnpm workspaces for unified dependency management

---
## License
 
This is a private commercial project built for a real business. The code is public to show my work. All rights reserved: please do not copy or redistribute it without permission.
