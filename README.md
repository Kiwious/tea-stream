<div align="center">

<img src=".github/assets/logo.svg" alt="TeaStream Logo" width="110" />

# TeaStream

**A full-stack live streaming platform: streams, live chat, follows and sponsorships.**

[![Try the live demo](https://img.shields.io/badge/%E2%96%B6_Try_the_live_demo-18B9AE?style=for-the-badge)](https://tea-stream.de/account/login?demo=true)

[tea-stream.de](https://tea-stream.de)

[![Deploy](https://github.com/Kiwious/tea-stream/actions/workflows/deploy.yml/badge.svg)](https://github.com/Kiwious/tea-stream/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS_12-E0234E?logo=nestjs&logoColor=white)
![GraphQL](https://img.shields.io/badge/GraphQL-E10098?logo=graphql&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

</div>

---

## About

TeaStream is a streaming platform modelled on Twitch. Users go live from OBS (RTMP or WHIP), while viewers chat in real time, follow channels and support streamers through paid sponsorship subscriptions. The project covers the full path: from the database and a type-safe GraphQL API to the frontend and an automated deployment to my own server.

> [!NOTE]
> The demo uses a shared account. You can browse, follow channels and chat, but settings, payments and streaming are disabled.

## Features

| | |
| --- | --- |
| 🎥 **Live streaming** | Stream keys via LiveKit Ingress (RTMP/WHIP), live status through webhooks, thumbnails, categories |
| 💬 **Live chat** | Real-time chat per stream using GraphQL subscriptions (WebSockets), chat settings for streamers |
| 💳 **Sponsorships** | Custom sponsorship plans, subscriptions and transaction history with Stripe Checkout and webhooks |
| 🔐 **Authentication** | Session-based with Redis, Argon2 hashing, email verification, password reset, TOTP 2FA, device overview with location |
| 🔔 **Notifications** | In-app, by email (React Email templates) and through a Telegram bot, configurable per user |
| 👤 **Profiles & channels** | Avatar upload (S3 + `sharp`), social links with drag-and-drop sorting, followers, recommended channels |
| 📊 **Creator dashboard** | Stream keys, chat, followers, sponsors, plans and transactions in one place |
| 🎨 **UI** | Dark/light theme, selectable accent colour, multiple languages (German/English), SEO with sitemap and manifest |
| ⏱️ **Cron jobs** | Automatic deletion of deactivated accounts, channel verification, 2FA reminders, clean-up of old notifications |

## Tech stack

**Frontend**: [`frontend/`](frontend)

- Next.js 16 (App Router), React 19, TypeScript
- Apollo Client 4 with GraphQL Codegen (generated, type-safe operations)
- Tailwind CSS 4, shadcn/ui, lucide-react
- LiveKit Components for the player
- react-hook-form + Zod, Zustand, next-intl, next-themes

**Backend**: [`backend/`](backend) ([separate README](backend/README.md))

- NestJS 12 on Express 5
- Code-first GraphQL with Apollo Server 5, including subscriptions and file uploads
- Prisma 7 with PostgreSQL, Redis for sessions
- LiveKit Server SDK, Stripe, S3, Nodemailer, Telegraf

**Infrastructure**

- Docker Compose (Postgres, Redis, Backend, Frontend)
- nginx as reverse proxy (`/graphql`, `/webhook/`, `/`)
- GitHub Actions: backend tests and build, frontend type check, followed by deployment over SSH

## Architecture

```mermaid
flowchart LR
    U([Viewer / Streamer]) -->|HTTPS| N[nginx]
    OBS([OBS]) -->|RTMP / WHIP| LK[LiveKit]
    U -->|WebRTC| LK

    N -->|/| FE[Next.js Frontend]
    N -->|/graphql · WS| BE[NestJS GraphQL API]
    N -->|/webhook| BE

    BE --> PG[(PostgreSQL)]
    BE --> RD[(Redis)]
    BE --> S3[(S3 Storage)]
    BE <-->|Ingress · Webhooks| LK
    BE <-->|Checkout · Webhooks| ST[Stripe]
    BE --> TG[Telegram Bot]
    BE --> MAIL[SMTP]
```

## Project structure

```
tea-stream/
├── backend/                 # NestJS GraphQL API
│   ├── prisma/              # Schema + versioned migrations
│   ├── scripts/             # Upload seed assets to S3
│   └── src/
│       ├── core/            # Config, GraphQL, Prisma, Redis
│       ├── modules/         # auth, stream, chat, follow, sponsorship, notification, ...
│       └── shared/          # Guards, Decorators, Pipes, Utils
├── frontend/                # Next.js app
│   ├── app/                 # Routes (home, channels, categories, dashboard, account)
│   ├── components/          # Feature and layout components, UI building blocks
│   ├── graphql/             # .graphql operations + generated code
│   └── public/languages/    # Translations (de, en)
├── nginx/                   # Reverse proxy configuration
├── docker-compose.yml       # Local development (Postgres + Redis)
├── docker-compose.prod.yml  # Production (entire platform)
└── deploy.sh                # Deploy script for the server
```

## Getting started

**Prerequisites:** Node.js 22+, Yarn, Bun and Docker, plus credentials for LiveKit, Stripe, S3-compatible storage, SMTP and a Telegram bot.

```bash
# 1. Clone the repository and create the environment file
git clone https://github.com/Kiwious/tea-stream.git
cd tea-stream
cp .env.example .env          # fill in the values

# 2. Start PostgreSQL and Redis
docker compose up -d

# 3. Backend
cd backend
yarn install
yarn db:push                  # apply migrations
yarn db:seed                  # sample data: categories, channels, streams
yarn start:dev

# 4. Frontend (second terminal)
cd frontend
bun install
bun dev                       # runs GraphQL Codegen first
```

The frontend is then available at [http://localhost:3000](http://localhost:3000). Scripts, webhooks and the Prisma workflow are described in the [backend README](backend/README.md).

## Deployment

Every push to `main` triggers the [deploy workflow](.github/workflows/deploy.yml):

1. **Checks:** The backend is tested and built, and the frontend is type-checked (including generated Next.js route types).
2. **Deploy:** [`deploy.sh`](deploy.sh) runs on the server over SSH. It pulls the latest version and brings up the database, Redis and the backend first. The frontend follows only once the backend is healthy, because the Next.js build pre-renders pages against the public API.

All containers listen on `127.0.0.1` only; nginx is the only service reachable from outside.

---

<div align="center">
<sub>Built by <a href="https://github.com/Kiwious">Kiwious</a> as a portfolio project.</sub>
</div>
