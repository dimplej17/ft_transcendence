# Monitoring

Prometheus is the service that gathers and keeps measurements. It asks the services specified below for their measurements every 15 seconds and stores them for 15 days. The small helper services that provide measurements are often called **exporters** or **collectors**. Grafana reads those time series and provides three provisioned dashboards.

## What is collected

- **The API** reports how many requests it handled, their response codes, and how long they took. This is served at `/api/metrics`.
- **PostgreSQL** reports database activity through `postgres_exporter`. It uses a separate monitoring account with permission to read monitoring information.
- **The Docker host** (the computer running Docker) reports CPU, memory, disk, and network information through `node_exporter`.
- **Docker containers** report their CPU and memory use through cAdvisor. Prometheus connects to an HTTPS nginx proxy in front of cAdvisor. That proxy connects to cAdvisor using HTTP on the private Docker network because cAdvisor does not provide HTTPS itself.
- **The API and web app** are checked by Blackbox Exporter. It makes HTTPS requests to the API health page and the web app page and reports whether they respond successfully.
- **Prometheus and Alertmanager** are also checked to see whether they are running and responding.

Grafana displays the collected measurements in three dashboards:

- **Transcendence Overview**: overall service health, host CPU and memory, health checks, and container memory.
- **Transcendence API**: API request rate, server-error rate, and response time.
- **Transcendence PostgreSQL**: database connection count, database size, and transaction rate.

Prometheus also checks alert rules. These flag down services, failed health checks, high API error rate or latency, database monitoring connection failures, low host memory, and sustained high CPU use. Alertmanager groups matching alerts and can email them using Gmail SMTP with TLS.

## HTTPS and access

- The browser-facing site and Grafana use HTTPS through nginx. Grafana requires its own username/password; anonymous access and sign-up are disabled.
- Prometheus UI is **not** served by nginx. It is HTTPS on `https://localhost:9090/` and the host port is bound only to loopback (`127.0.0.1`), so another machine cannot connect to it. It currently has no separate login because it is limited to the local machine.
- Prometheus scrapes the API, Prometheus, Alertmanager, node exporter, PostgreSQL exporter, blackbox exporter, and cAdvisor's TLS proxy using HTTPS and verifies their certificates with the local CA.
- nginx-to-API, nginx-to-Grafana, nginx-to-Next.js, web-to-API, and API-to-PostgreSQL connections use TLS. API and exporter clients verify PostgreSQL's TLS certificate. PostgreSQL can still accept plaintext from other TCP clients until its access rules are tightened. Gmail SMTP requires TLS.
- cAdvisor's TLS proxy speaks HTTP to cAdvisor on the private Compose network. This is the remaining internal plaintext hop; cAdvisor itself has no HTTPS listener.
- Local certificates are created under ignored `.secrets/monitoring-tls/`. The CA private key and service key are local machine material and must not be committed or reused in production. Rootless Docker needs the service key to be readable inside the containers; the parent `.secrets/` directory is restricted to the current host user. `make up` creates the files once automatically for a fresh clone.

## First run and recurring setup

1. Copy `.env.example` to the repository-root `.env` if needed, then replace the documented placeholder passwords with unique values. Do not create another `.env` under `monitoring`; `.env` and `.secrets/` are ignored by Git.
2. For email, create a Gmail **App Password** (requires 2-Step Verification) and place it in `.secrets/gmail_app_password`. The normal Gmail sign-in password is not valid for this SMTP setup. Set the sender and recipient addresses in `alertmanager/alertmanager.yml`.
3. Run `make up`. It generates the local certificates once, builds the app, starts Compose, and waits for health checks. On another PC, that PC needs its own `.env`, Gmail secret if email is desired, and local certificates; `make up` generates the certificates automatically.
4. Open `https://localhost:<HTTPS_PORT>/grafana/` and sign in with `GRAFANA_ADMIN_USER` and `GRAFANA_ADMIN_PASSWORD` from root `.env`.
5. Open `https://localhost:9090/` for Prometheus. Because its certificate is from the local CA, use the browser trust warning or install the CA certificate locally. Check **Status → Targets**; targets should become `UP` after the first scrape.

Daily use is `make up` / `make down`. `make up` generates a local CA only if none exists. The PostgreSQL monitoring-role script runs automatically when the database volume is initialized for the first time. An existing database volume needs that role provisioned once; subsequent startups keep it. The setup script is idempotent.

## Email configuration

Alertmanager reads the host file `.secrets/gmail_app_password`, mounted into its container at `/run/gmail_app_password`. Keep `.secrets/` at mode `700`; the password file uses mode `644` so the non-root Alertmanager process can read its individual read-only mount. These permissions persist on this machine and do not need to be reset each run. On a fresh machine, create the secret file and set the permissions once. Google requires an app password when using Gmail SMTP with a third-party application. If a normal account password was put in that file, replace it with an App Password. If the normal password was ever committed or shared, revoke/change it.

## Linux host note

`node_exporter` mounts host `/proc`, `/sys` and `/`; cAdvisor has elevated container privileges to read container/cgroup metrics. The collected host metrics describe the Docker host, so run this on the Linux Docker host used for evaluation.
