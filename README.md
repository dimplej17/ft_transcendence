_This project has been created as part of the 42 curriculum by mmansuri, ssanei, djanardh._

# ft_transcendence

## Description

ft_transcendence is our Pong website. You can play with a friend on the same keyboard, against an AI, or online against another player, and you can run 4- or 8-player tournaments. Every player has an account, a profile with match history, an avatar and a friends list.

The game runs on the server, 60 times a second. Browsers only send key presses and draw what the server sends back, so both players always see the same game and nobody can cheat by editing the page.

Key features:

- Local, AI (easy, normal, hard) and online Pong
- Online matchmaking, with 30 seconds to reconnect after a dropped connection
- Single-elimination tournaments with aliases
- Game settings, bonuses and two visual themes
- Accounts, profiles, avatars, friends and online status
- Monitoring with Prometheus, Grafana and email alerts

## Instructions

### Prerequisites

- Docker Engine with Docker Compose v2
- GNU `make`
- OpenSSL (the Makefile uses it to create the local certificates)
- Free ports: `8443` and `8080`, plus `9090` and `3001` on `127.0.0.1`
- Internet access for the first build

### Run

```sh
git clone <repository-url> ft_transcendence
cd ft_transcendence
cp .env.example .env
```

Edit `.env` before the first start:

- Set your own values for `POSTGRES_PASSWORD`, `GRAFANA_ADMIN_PASSWORD` and `POSTGRES_EXPORTER_PASSWORD`.
- Replace `JWT_SECRET` with a random value of at least 32 characters, for example the output of `openssl rand -hex 32`.
- Optional: to receive alert emails, put a Gmail app password in `.secrets/gmail_app_password`. The sender and recipient are set in `monitoring/alertmanager/alertmanager.yml`.

Then start everything:

```sh
make
```

`make` creates `.env` if it is missing, generates a local certificate authority and certificates in `.secrets/monitoring-tls/`, builds the images, starts all services and waits until they are healthy. The database migrations run automatically when the API starts.

| What       | Address                           | Notes                                                         |
| ---------- | --------------------------------- | ------------------------------------------------------------- |
| Website    | `https://localhost:8443`          | Accept the self-signed certificate once                       |
| Grafana    | `https://localhost:8443/grafana/` | Log in with `GRAFANA_ADMIN_USER` and `GRAFANA_ADMIN_PASSWORD` |
| Prometheus | `https://localhost:9090`          | Only reachable from the host machine                          |

Other commands:

| Command      | Effect                                                    |
| ------------ | --------------------------------------------------------- |
| `make down`  | Stops the containers and keeps the data                   |
| `make logs`  | Follows the logs of all services                          |
| `make ps`    | Shows the services and their health                       |
| `make clean` | Stops everything and deletes the volumes and local images |
| `make re`    | `make clean`, then `make`                                 |

`.env` and `.secrets/` are ignored by Git. Never commit them.

## Resources

- [Next.js documentation](https://nextjs.org/docs) and [React documentation](https://react.dev)
- [NestJS documentation](https://docs.nestjs.com), including [WebSocket gateways](https://docs.nestjs.com/websockets/gateways)
- [Socket.IO documentation](https://socket.io/docs/v4/)
- [Prisma documentation](https://www.prisma.io/docs) and [PostgreSQL 17 documentation](https://www.postgresql.org/docs/17/)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [Prometheus documentation](https://prometheus.io/docs/introduction/overview/), [Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/) and [Grafana documentation](https://grafana.com/docs/grafana/latest/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html), for the password rules
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) by Glenn Fiedler, for the fixed-step game loop
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking), for snapshot interpolation

### AI usage

We used AI tools for learning and searching for information, and for rewording text and fixing its grammar.

## Team Information

| Member           | Login      | Role(s)                    | Responsibilities                                                                                             |
| ---------------- | ---------- | -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Mohamad Mansuri  | `mmansuri` | Product Owner, Developer   | Product vision and priorities, the backlog, validating finished work; the game, online play and accounts     |
| Seyed Ali Sanei  | `ssanei`   | Technical Lead, Developer  | Architecture and stack choices, code quality and reviews; frameworks, database, AI, tournaments and settings |
| Dimple Janardhan | `djanardh` | Project Manager, Developer | Planning, tracking progress and deadlines, team communication, risks and blockers; monitoring                |

## Project Management

- **Task distribution:** we split the work by module. Each module had one owner who built it, tested it and documented it (see [Modules](#modules)).
- **Meetings and communication:** a Telegram group. We used it to plan the next steps, share progress, report blockers and agree on decisions.
- **Tools:** Git and GitHub. Everyone worked on their own branch and merged through pull requests, using the templates in `.github/`.
- **Code quality:** ESLint and Prettier run before every commit through a Husky hook.

## Technical Stack

| Area           | Technology                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Frontend       | Next.js 16, React 19, TypeScript, Tailwind CSS 4                                                 |
| Backend        | NestJS 12 on Node.js 24, TypeScript                                                              |
| Real time      | Socket.IO 4.8 (WebSocket only)                                                                   |
| Database       | PostgreSQL 17                                                                                    |
| ORM            | Prisma 7                                                                                         |
| Shared code    | A `@ft/core` package with the game engine, AI, tournament logic and Zod schemas                  |
| Security       | Argon2id password hashing, JWT session in an `httpOnly` cookie, helmet                           |
| Monitoring     | Prometheus, Grafana, Alertmanager, postgres_exporter, node_exporter, cAdvisor, Blackbox Exporter |
| Infrastructure | Docker Compose, nginx (HTTPS entry point)                                                        |

Why we chose them:

- **One language everywhere.** Frontend, backend and shared code are all TypeScript, so the game rules and the validation rules are written once in `packages/core` and used by both the browser and the server.
- **Next.js** gives us routing, server rendering and working Back/Forward buttons without writing our own router.
- **NestJS** keeps the backend in clear modules (auth, users, game, tournaments) and its WebSocket gateways work like its controllers.
- **PostgreSQL** because our data is relational (users, matches, friends, tournaments) and we need transactions and unique constraints, for example so two players can never take the same tournament seat.
- **Prisma** gives typed queries generated from one schema file, plus versioned migrations.
- **Socket.IO** adds rooms, acknowledgements and automatic reconnection on top of WebSocket.
- **Prometheus and Grafana** are the standard open-source pair for metrics, dashboards and alerts.

## Database Schema

The schema is in `apps/api/prisma/schema.prisma` and the migrations are in `apps/api/prisma/migrations/`. The diagram below is also available !

```mermaid
erDiagram
    users |o--o{ matches : "plays left / right"
    users ||--o{ friendships : "adds / is added"
    users |o--o{ tournament_players : "takes a seat"
    users |o--o{ tournaments : "owns"
    tournaments ||--o{ tournament_players : "has"
    tournaments ||--o{ tournament_results : "records"

    users {
        int id PK
        string email UK
        string password_hash "nullable"
        int forty_two_id UK "nullable"
        string display_name UK "nullable until chosen"
        boolean has_avatar
        datetime created_at
        datetime updated_at
    }
    matches {
        int id PK
        string mode "local, ai or remote"
        int left_user_id FK
        int right_user_id FK
        int left_score
        int right_score
        string winner "left or right"
        datetime played_at
    }
    friendships {
        int id PK
        int user_id FK
        int friend_id FK
        datetime created_at
    }
    tournaments {
        int id PK
        string name
        int size "4 or 8"
        string status "open, running or finished"
        datetime created_at
        int owner_id FK "nullable"
    }
    tournament_players {
        int id PK
        int tournament_id FK
        int user_id FK
        string alias
        int seat
    }
    tournament_results {
        int id PK
        int tournament_id FK
        int round
        int slot
        string winner_alias
        datetime decided_at
    }
```

- `friendships`: one row per direction, and each pair is unique.
- `tournament_players`: unique per tournament on `alias`, on `user_id` and on `seat`.
- `tournament_results`: unique per tournament on `(round, slot)`, so a match has only one result.
- Deleting a user keeps their matches and tournament seats (the link is set to `NULL`) but deletes their friendships. Deleting a tournament deletes its seats and results.
- We don't store the bracket itself. It is rebuilt from the seats and the results, so there is only ever one version of it.

## Features List

| Feature                             | Member(s)        | Description                                                                                                                                                                             |
| ----------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pong game                           | mmansuri         | Canvas game run by the server. First to 5 points wins, the ball speeds up on each hit, and the bounce angle depends on where it hits the paddle. Keyboard and touch controls.           |
| Local game                          | mmansuri         | Two players on one keyboard: W/S and ↑/↓.                                                                                                                                               |
| Online game                         | mmansuri         | Matchmaking queue, one room per game, smooth drawing between server snapshots and a ping display. A player who drops has 30 seconds to come back, otherwise they lose by forfeit.       |
| Accounts                            | mmansuri         | Sign up and log in with email and password, log out, change password. Passwords need at least 15 characters and common passwords are refused.                                           |
| Profiles                            | mmansuri         | Display name, avatar upload (PNG, JPEG or WebP, up to 1 MB, with a generated default), games played and won, the last 10 games, and a public page for each player.                      |
| Friends                             | mmansuri         | Add or remove friends by display name and see who is online.                                                                                                                            |
| Privacy Policy and Terms of Service | mmansuri         | Two pages linked from the footer of every page.                                                                                                                                         |
| AI opponent                         | ssanei           | Three levels. The AI only looks at the game a few times a second, reacts with a delay and aims imperfectly, like a person.                                                              |
| Tournaments                         | ssanei           | 4 or 8 players with aliases, a random draw when the last seat is taken, matches played online, results recorded automatically. The creator can delete a tournament that is not running. |
| Game customization                  | ssanei           | In local and AI games: ball speed, paddle size, points to win, bonuses (bigger paddle, faster ball) and two themes (classic, neon), with a Reset button.                                |
| Validation                          | ssanei           | The signup, login, profile and tournament forms use the same Zod schemas as the server, and the server checks every request.                                                            |
| HTTPS and deployment                | ssanei, djanardh | nginx is the only public entry point (HTTP redirects to HTTPS). Internal services also talk over TLS with a local certificate authority. One `make` starts everything.                  |
| Monitoring                          | djanardh         | Metrics, three Grafana dashboards, seven alert rules and email alerts.                                                                                                                  |

## Modules

| Module                                                                      | Type              | Points | Member   |
| --------------------------------------------------------------------------- | ----------------- | -----: | -------- |
| Implement a complete web-based game where users can play against each other | Major             |      2 | mmansuri |
| Remote players                                                              | Major             |      2 | mmansuri |
| Standard user management and authentication                                 | Major             |      2 | mmansuri |
| Use a framework for both the frontend and backend                           | Major             |      2 | ssanei   |
| Use an ORM for the database                                                 | Minor             |      1 | ssanei   |
| Introduce an AI Opponent for games                                          | Major             |      2 | ssanei   |
| Implement a tournament system                                               | Minor             |      1 | ssanei   |
| Game customization options                                                  | Minor             |      1 | ssanei   |
| Monitoring system with Prometheus and Grafana                               | Major             |      2 | djanardh |
| **Total**                                                                   | 6 Major + 3 Minor | **15** |          |

### Why and how

- **Web-based game:** Pong is real time, which makes the online and AI modules a real challenge. The engine is a pure function in `packages/core/src/game/step.ts`. The server runs it in `apps/api/src/game/game-room.ts` with a fixed 1/60 s step, and the browser draws the result in `apps/web/src/game/`.
- **Remote players:** so two people on different computers can play. `apps/api/src/game/matchmaking.service.ts` pairs players, `apps/api/src/game/game-rooms.service.ts` keeps a seat for 30 seconds after a disconnect, and the browser interpolates between snapshots in `apps/web/src/game/interpolate.ts`.
- **User management:** everything personal depends on it. Argon2id hashing, a JWT in an `httpOnly` cookie, profiles, avatars and friends, in `apps/api/src/auth/` and `apps/api/src/users/`.
- **Frameworks:** Next.js in `apps/web/` and NestJS in `apps/api/` (see [Technical Stack](#technical-stack)).
- **ORM:** Prisma, with the schema and migrations in `apps/api/prisma/`. There is no hand-written SQL with user input.
- **AI opponent:** so one person can play alone. It uses the same keys as a human, sees the game only every 0.35 to 1.5 seconds depending on the level, predicts the bounces, and adapts to the game settings and bonuses. Code in `packages/core/src/ai/`.
- **Tournament:** brackets, aliases and the next match are computed in `packages/core/src/tournament/bracket.ts`. Registration and results are in `apps/api/src/tournaments/`.
- **Game customization:** the settings are checked on the server and sent inside every game state, so the browser always draws what the server simulates. Code in `packages/core/src/game/settings.ts`, `power-ups.ts` and `themes.ts`.
- **Monitoring:** so we can see the health of the app and get alerts when something breaks. Details below.

### Monitoring

- **Prometheus** scrapes every 15 seconds over HTTPS and keeps 15 days of data (`monitoring/prometheus/prometheus.yml`).
- **Exporters:** the API's own `/api/metrics` (requests, status codes, durations), postgres_exporter with its own `pg_monitor` database role, node_exporter (host), cAdvisor (containers, behind a small TLS proxy) and Blackbox Exporter (HTTPS checks of the API and the website).
- **Dashboards:** Transcendence Overview, Transcendence API and Transcendence PostgreSQL, provisioned from `monitoring/grafana/dashboards/`.
- **Alerts:** seven rules in `monitoring/prometheus/alerts.yml`: target down, failed health check, too many API client errors (4xx), high latency, database exporter down, low memory and high CPU. Alertmanager sends them by email.
- **Secure access:** Grafana is only reachable through nginx at `/grafana/`, needs a login, and has sign-up and anonymous access turned off. Prometheus listens on `127.0.0.1` only, and nginx blocks `/api/metrics` from outside.

### Extra modules

We also completed these two. They are not counted in the 15 points above, but we can present them if needed.

| Module                                                              | Type  | Points | Member(s) |
| ------------------------------------------------------------------- | ----- | -----: | --------- |
| Implement real-time features using WebSockets or similar technology | Major |      2 | mmansuri  |
| Support for additional browsers                                     | Minor |      1 | All       |

- **WebSockets:** one Socket.IO gateway (`apps/api/src/game/game.gateway.ts`) serves every game mode over `wss://`.
  - **Real-time updates:** each game state goes to the players of that game up to 60 times a second.
  - **Connections:** the player is identified from the session cookie when the socket connects. In an online game a disconnect pauses the game, and reconnecting gives the seat back.
  - **Efficient broadcasting:** messages go only to the room of that game, and key presses are sent only when they change.
- **Additional browsers:** besides Google Chrome, we tested every feature in Firefox and Microsoft Edge, and the site looks and works the same. We found no browser-specific limitations.

## Individual Contributions

### Mohamad Mansuri (`mmansuri`)

- The Pong engine, the server game loop, the canvas rendering, and keyboard and touch input.
- Online play: matchmaking, game rooms, reconnection and forfeits, interpolation and the ping display.
- Accounts and profiles: signup, login, password change, avatars, friends and online status, match history and public player pages.
- The Privacy Policy and Terms of Service pages.
- **Challenges:** a reopened tab could start a local game and end the online one. We fixed it by sending the kept seat back to the new connection (`game:rejoined`) and only starting local or AI games after the player presses Start. We also check avatar types from the file's bytes instead of trusting the file name.

### Seyed Ali Sanei (`ssanei`)

- The project structure: Next.js, NestJS, the shared `@ft/core` package, Docker and nginx.
- The Prisma schema and migrations, and the shared Zod validation.
- The AI opponent and its three levels.
- Tournaments, including owners and deletion, and the game settings, bonuses and themes.
- **Challenges:** an AI that is beatable but not random. We gave it human limits (how often it looks, a reaction delay, aiming errors) and tuned the three levels by simulating many games. Another challenge was two players taking the last tournament seat at the same time. A database transaction plus unique constraints make sure only one of them gets it.

### Dimple Janardhan (`djanardh`)

- The monitoring stack: Prometheus, exporters, Grafana dashboards, alert rules and Alertmanager email.
- API metrics, and TLS between the internal services with a local certificate authority.
- Project planning and progress tracking.
- **Challenges:** every Prometheus scrape had to use HTTPS, but cAdvisor has no TLS of its own. We put a small nginx TLS proxy in front of it. We also kept every secret out of Git: the certificates and the Gmail password live in the ignored `.secrets/` folder, and the database exporter uses its own monitoring role.
