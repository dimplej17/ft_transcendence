_This project has been created as part of the 42 curriculum by ssanei, mmansuri, djanardh._

# ft_transcendence

## Description

ft_transcendence is a browser-based Pong game. Players can play on one device, play against an AI opponent, or find another player online. The project also includes user accounts, optional 42 sign-in, player profiles, tournaments, game settings, and a monitoring stack.

The application is split into a Next.js web frontend, a NestJS API backend, a shared TypeScript package, and a PostgreSQL database. The API handles accounts, game rooms, tournaments, and database access. Socket.IO carries live game events between the API and players' browsers.

## Features

- **Browser game:** Canvas-based Pong with keyboard and touch controls.
- **Local play:** Two players can use one device.
- **AI opponent:** Choose easy, normal, or hard. The AI predicts the ball's path and moves its paddle. It is a rules-based opponent.
- **Online play:** Players enter matchmaking and play in a server-managed game room.
- **Tournaments:** Create and join single-elimination tournaments for 4 or 8 players.
- **Game customization:** Local and AI games can adjust ball speed, paddle size, points to win, bonuses, and visual theme (classic or neon). Online and tournament games use classic settings.
- **Accounts and profiles:** Sign up, log in, update a display name, upload an avatar, view match history, and manage a friends list.
- **42 OAuth:** An optional OAuth sign-in flow, enabled when 42 application credentials and a redirect URL are configured.
- **Monitoring:** Prometheus collects metrics, Grafana displays dashboards, and Alertmanager can send alerts by email.

## Instructions

### Prerequisites

- Docker with Docker Compose support.
- `make`.
- OpenSSL, used to create local TLS certificates.
- Internet access for the first image and dependency downloads.

### Configure and run the Docker application

1. Copy `.env.example` to `.env`:

   ```sh
   cp .env.example .env
   ```

2. Edit `.env`. Replace the placeholder database passwords, Grafana password, and `JWT_SECRET` with unique values. The API requires a `JWT_SECRET` of at least 32 characters. Keep `.env` private and do not commit it.

   Email/password signup and login work without 42 credentials. 42 sign-in is optional: to enable it, register/configure a 42 application and set `FORTY_TWO_CLIENT_ID`, `FORTY_TWO_CLIENT_SECRET`, and `FORTY_TWO_REDIRECT_URI` in `.env`. The redirect URL must match the one configured for that 42 application. These credentials are not automatically created when someone clones the repository.

   To enable email alerts, create a Gmail App Password (Google 2-Step Verification is required) and put it in `.secrets/gmail_app_password` before starting. Do not commit this secret. Alert sender and recipient settings are in `monitoring/alertmanager/alertmanager.yml`.

3. Start the application:

   ```sh
   make up
   ```

   On a new checkout, `make` creates `.env` if it is missing, generates local monitoring TLS certificates when needed, builds the containers, starts the services, and waits for configured health checks.

4. Open the site at `https://localhost:8443` (or the port set by `HTTPS_PORT` in `.env`). The local certificate may cause a browser trust warning.
5. Open Grafana at `https://localhost:8443/grafana/` and sign in with `GRAFANA_ADMIN_USER` and `GRAFANA_ADMIN_PASSWORD` from `.env`.
6. Open Prometheus at `https://localhost:9090/` from the Docker host. Its port is bound to loopback and is not exposed to other machines. It has no separate login configured. The local certificate may also cause a browser warning.

Stop the containers with `make down`. This keeps Docker volumes, including database data and Prometheus history. `make clean` removes volumes as well as containers and locally built images; it can delete that data.

## Technical Stack

| Area                    | Technology                                   | Use in this project                                                            |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------ |
| Frontend                | Next.js, React, TypeScript                   | Page routing, rendering, forms, and the interactive game UI.                   |
| Styling                 | Tailwind CSS                                 | Utility classes and a shared color theme for the UI.                           |
| Backend                 | NestJS, Node.js, TypeScript                  | HTTP API, authentication, user and tournament services, and game gateway.      |
| Live game communication | Socket.IO                                    | Sends player input and game state between browsers and the API.                |
| Shared application code | TypeScript, Zod                              | Shared game rules, tournament logic, protocols, and input schemas.             |
| ORM                     | Prisma                                       | Typed database models and database operations from the backend.                |
| Database                | PostgreSQL                                   | Relational storage for users, matches, tournaments, results, and friendships.  |
| Password hashing        | Argon2id                                     | Hashes passwords before they are stored.                                       |
| Monitoring              | Prometheus, Grafana, Alertmanager, exporters | Collects metrics, displays dashboards, and routes alerts.                      |
| Containers and proxy    | Docker Compose, nginx                        | Runs the services and routes browser traffic to the web app, API, and Grafana. |

These choices fit the current structure: Next.js and React serve the web UI, NestJS organizes backend endpoints and services, Socket.IO supports real-time play, and PostgreSQL represents the project's related account and tournament data. Prisma provides typed access to PostgreSQL. Shared Zod schemas help the frontend and backend apply consistent rules to supported inputs.

## Database Schema

The Prisma model is defined in [apps/api/prisma/schema.prisma](./apps/api/prisma/schema.prisma).

```mermaid
erDiagram
    USER o|--o{ MATCH : "left player"
    USER o|--o{ MATCH : "right player"
    TOURNAMENT ||--o{ TOURNAMENT_PLAYER : has
    USER o|--o{ TOURNAMENT_PLAYER : "may be linked to"
    TOURNAMENT ||--o{ TOURNAMENT_RESULT : records
    USER ||--o{ FRIENDSHIP : owner
    USER ||--o{ FRIENDSHIP : friend
```

Key tables and fields (Prisma types; `?` means nullable):

| Model                | Key fields                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **User**             | `id Int`; `email String`; `passwordHash String?`; `fortyTwoId Int?`; `displayName String?`; `hasAvatar Boolean`; `createdAt DateTime`; `updatedAt DateTime`. Email is unique; the optional 42 ID and display name are unique when present. |
| **Match**            | `id Int`; `mode String`; `leftUserId Int?`; `rightUserId Int?`; `leftScore Int`; `rightScore Int`; `winner String`; `playedAt DateTime`. Player links are optional so a match can be stored even when a side is not linked to an account.  |
| **Tournament**       | `id Int`; `name String`; `size Int`; `status String`; `createdAt DateTime`. The application uses sizes 4 or 8 and statuses `open`, `running`, or `finished`.                                                                               |
| **TournamentPlayer** | `id Int`; `tournamentId Int`; `userId Int?`; `alias String`; `seat Int`. A tournament cannot use the same alias, account, or seat twice.                                                                                                   |
| **TournamentResult** | `id Int`; `tournamentId Int`; `round Int`; `slot Int`; `winnerAlias String`; `decidedAt DateTime`. A result is unique for each tournament, round, and slot.                                                                                |
| **Friendship**       | `id Int`; `userId Int`; `friendId Int`; `createdAt DateTime`. A row represents one direction of a user's contact list; the user/friend pair is unique.                                                                                     |

The database schema allows `TournamentPlayer.userId` to be empty, but the current tournament join endpoint requires an authenticated user. Tournament brackets are rebuilt from registered seats and stored results rather than stored as a separate duplicate structure.

## Modules

Point values below are the project team's module list and point calculations.

| Module                          | Type / points | Team member | Implementation and reason                                                                                       |
| ------------------------------- | ------------: | ----------- | --------------------------------------------------------------------------------------------------------------- |
| Web-based game                  |     Major — 2 | mmansuri    | Browser Pong with canvas rendering and keyboard/touch controls. This is the core user experience.               |
| Remote players                  |     Major — 2 | mmansuri    | Socket.IO matchmaking and server-managed multiplayer rooms. This lets two separate browsers play together.      |
| Tournament system               |     Minor — 1 | ssanei      | Single-elimination brackets for 4 or 8 players. This adds organized multi-player competition.                   |
| Game customization              |     Minor — 1 | ssanei      | Adjustable rules and visual themes in local and AI modes. This gives players control over a game session.       |
| Standard user management        |     Major — 2 | mmansuri    | Accounts, profiles, avatars, friends, and match history provide persistent player identity.                     |
| OAuth                           |     Minor — 1 | mmansuri    | Optional 42 sign-in reuses the app's account/session system.                                                    |
| Frontend and backend frameworks |     Major — 2 | ssanei      | Next.js/React and NestJS structure the browser app and API.                                                     |
| ORM                             |     Minor — 1 | ssanei      | Prisma defines and accesses the relational PostgreSQL data.                                                     |
| AI opponent                     |     Major — 2 | ssanei      | A server-side paddle controller provides an opponent without requiring a second human player.                   |
| Monitoring                      |     Major — 2 | djanardh    | Prometheus, Grafana, exporters, health probes, and alerting were implemented to provide operational visibility. |

**Total: 16 points.**

## Monitoring

Prometheus collects metrics every 15 seconds and retains them for 15 days in its Docker volume. Grafana reads these measurements and displays them in three dashboards:

- **Transcendence Overview:** target status, host CPU and memory, app health checks, and container memory.
- **Transcendence API:** API request rate, server-error rate, and response time.
- **Transcendence PostgreSQL:** database connections, database size, and transaction rate.

The measurements come from:

- The API's `/api/metrics` endpoint: request counts, response codes, and request durations.
- `postgres_exporter`: PostgreSQL activity, using a separate monitoring account.
- `node_exporter`: CPU, memory, disk, and network information about the Docker host.
- cAdvisor: CPU and memory use for Docker containers.
- Blackbox Exporter: HTTPS checks of the API health endpoint and the web app page.
- Prometheus and Alertmanager themselves: their own service metrics.

Prometheus's scrape targets and settings are defined in [monitoring/prometheus/prometheus.yml](./monitoring/prometheus/prometheus.yml), and its alert rules are in [monitoring/prometheus/alerts.yml](./monitoring/prometheus/alerts.yml). Grafana's Prometheus data source is configured in [monitoring/grafana/provisioning/datasources/prometheus.yml](./monitoring/grafana/provisioning/datasources/prometheus.yml). Grafana queries `https://prometheus:9090` over the Compose network and verifies Prometheus's certificate using the local CA. The dashboard panels are defined in the JSON files under [monitoring/grafana/dashboards/](./monitoring/grafana/dashboards/).

Prometheus evaluates rules for unavailable targets, failed app health checks, elevated API errors or latency, PostgreSQL exporter connection failures, low host memory, and sustained high CPU. Alertmanager groups alerts and can email notifications using Gmail SMTP over TLS.

The monitoring data flow is:

```text
Prometheus
  |
  +-- HTTPS scrape --> api:3001/api/metrics
  +-- HTTPS scrape --> prometheus:9090        Prometheus's own metrics
  +-- HTTPS scrape --> alertmanager:9093      Alertmanager's metrics
  +-- HTTPS scrape --> node-exporter:9100     Host-machine metrics
  +-- HTTPS scrape --> postgres-exporter:9187 Database metrics
  +-- HTTPS scrape --> cadvisor-tls:9110      Container metrics proxy
  |
  +-- HTTPS scrape /probe --> blackbox-exporter:9115
                               |
                               +-- HTTPS GET --> api:3001/api/health
                               +-- HTTPS GET --> web:3000/

Grafana --HTTPS--> Prometheus, to read data for its dashboards

Prometheus --HTTPS--> Alertmanager, to send alerts
Alertmanager --TLS email connection--> Gmail SMTP, port 587

cadvisor-tls nginx proxy --HTTP--> cadvisor:8080
```

All service names in this diagram are Docker Compose service names on the internal Compose network. Host metrics describe the Docker host; the setup is intended to collect host measurements from the Linux Docker host used for evaluation. cAdvisor itself does not provide an HTTPS listener in this setup, so its nginx proxy accepts HTTPS from Prometheus and uses HTTP for the proxy-to-cAdvisor hop. Prometheus's host-published port is loopback-only; Grafana is reached through nginx at `/grafana/`.

The browser-facing site and Grafana use HTTPS through nginx. Nginx also verifies the certificates when it connects to the API, web app, and Grafana. Prometheus scrapes its targets over HTTPS and verifies them with the local CA. The API and PostgreSQL exporter verify PostgreSQL's TLS certificate; the API-to-database connection uses TLS. PostgreSQL can still accept plaintext from other TCP clients, but its port is not published by the main Compose configuration.

The local CA, certificate, and private key are generated by [generate-certs.sh](./monitoring/tls/generate-certs.sh) under the ignored `.secrets/monitoring-tls/` directory. They are for local development, not production certificates. Keep the CA private key and service key out of Git. The browser may show a trust warning until the local CA is trusted.

Prometheus is not routed through nginx. Compose publishes it only on `127.0.0.1`, so it is reachable from the Docker host but not directly from another machine. It has HTTPS but no separate login. Grafana is reached through nginx and requires a username and password. To view Prometheus history, open its Graph page, enter a metric query such as `up`, and select a time range of up to 15 days. Use **Status → Targets** to check whether scrapes are succeeding.

For email notifications, Alertmanager reads `.secrets/gmail_app_password` as a read-only secret file. Use a Gmail App Password, not the normal account password. The `.secrets` directory should be private to the host user (mode `700`); the password file uses mode `644` so Alertmanager can read the mounted file. Change the sender or recipient in `monitoring/alertmanager/alertmanager.yml` according to your needs. The PostgreSQL monitoring role is created automatically when the database volume is first initialized; an existing database volume may need that role provisioned once. `node_exporter` host metrics describe the Docker host; cAdvisor has elevated container privileges to read container and cgroup measurements.

## Team Information

| Member           | Login      | Role(s)                    | Responsibilities                                            |
| ---------------- | ---------- | -------------------------- | ----------------------------------------------------------- |
| Seyed Ali Sanei  | `ssanei`   | Developer, Technical Lead  | TO-DO                                                       |
| Mohamad Mansuri  | `mmansuri` | Developer. Product Owner   | TO-DO                                                       |
| Dimple Janardhan | `djanardh` | Developer, Project Manager | Tracked progress and deadlines. Ensured team communication. |

## Project Management

- Task distribution: TO-DO.
- Meeting schedule and process: TO-DO.
- Project-management tools (for example, GitHub Issues, Trello, or another tool): TO-DO.
- Team communication channel: Telegram.

## Individual Contributions

The implemented features are listed in [Features](#features) and [Modules](#modules).

| Feature or module                  | Contributor(s) | Notes                                                                                                                                                                                                                                          |
| ---------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web-based game                     | mmansuri       | TO-DO                                                                                                                                                                                                                                          |
| Remote players                     | mmansuri       | TO-DO                                                                                                                                                                                                                                          |
| Tournament system                  | ssanei         | TO-DO                                                                                                                                                                                                                                          |
| Game customization                 | ssanei         | TO-DO                                                                                                                                                                                                                                          |
| Standard user management and OAuth | mmansuri       | TO-DO                                                                                                                                                                                                                                          |
| Frontend, backend, and ORM         | ssanei         | TO-DO                                                                                                                                                                                                                                          |
| AI opponent                        | ssanei         | TO-DO                                                                                                                                                                                                                                          |
| Monitoring                         | djanardh       | Prometheus and Grafana were implemented, API metrics were added, Grafana dashboards were provisioned, and Prometheus alerts and Alertmanager email routing were configured. Docker Compose, TLS, and monitoring documentation were integrated. |

Individual challenges and how they were addressed: TO-DO.

## Resources

- TO-DO
- [Prometheus documentation](https://prometheus.io/docs/introduction/overview/)
- [Grafana documentation](https://grafana.com/docs/)

### AI usage

TO-DO
