# Monitoring design

## Purpose and scope

Prometheus scrapes the local Compose stack every 15 seconds. The initial setup monitors:

- Prometheus itself, to show whether the metrics service is scrapeable.
- Host CPU, memory, disk space, filesystem, and network statistics via `node_exporter`.
- Per-container resource usage (memory, CPU) via cAdvisor.
- Prometheus Blackbox Exporter makes an HTTP request to a URL and reports whether it succeeded and how long it took (via the API health route (`/api/health`) and frontend root (`/`)).

The API currently has a health endpoint but no Prometheus-format application metrics endpoint. Blackbox probes give a useful availability signal without changing application code. Add request/latency/game-specific API metrics later if the team needs service-level insight. 
TODO: PostgreSQL metrics are deferred until we add a dedicated read-only monitoring DB role; reusing the app's database owner credentials for an exporter would grant unnecessary access.

## Dashboards and alerts

Grafana provisions a Prometheus datasource and the custom **Transcendence Overview** dashboard. It displays scrape status, host CPU and available memory, application health probes, and container memory.

Prometheus evaluates alerts for a scrape target being down, failed application health probes, host available memory below 10%, and host CPU busy above 90%. The current stack has no Alertmanager/notification destination, so these alerts appear in Prometheus and Grafana but do not send email or chat messages.
TODO: Add Alertmanager.

## Access and transport

Grafana has no published container port. It is routed through the existing nginx HTTPS endpoint at `/grafana/` and still requires its login; anonymous access and sign-up are disabled. Set a unique random admin password in the ignored `.env`. Prometheus has no authentication and binds to `127.0.0.1` only for local operator access. It is not routed through nginx.

The browser-to-Grafana connection uses HTTPS via nginx. Nginx-to-Grafana and exporter scrape traffic use HTTP on the private Compose network. If the evaluator interprets the subject's "HTTPS must be used everywhere" as requiring TLS on every internal hop, that requires additional internal TLS configuration; this setup does not claim that broader interpretation is satisfied.

## Host compatibility

`node_exporter` and cAdvisor use Linux host mounts to read host and container statistics. This is intended for a Linux Docker host. Docker Desktop may report VM/container context or have limited cAdvisor data; TODO: confirm behavior.  These exporters are internal-only and have no published ports.

## Local operation

1. Set `GRAFANA_ADMIN_PASSWORD` in `.env` to a decent password.
2. Start the stack with `make up`.
3. Open `https://localhost:<HTTPS_PORT>/grafana/`, accept the development certificate if prompted, sign in with the configured admin credentials, and open the provisioned dashboard.
4. Check `http://localhost:9090/targets` for scrape status and `http://localhost:9090/alerts` for alert state.
5. Stop with `docker compose down`. Prometheus and Grafana data persist in named volumes.
