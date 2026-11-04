import { collectDefaultMetrics, Counter, Histogram, Registry } from "@prometheus-io/client";

export const metricsRegistry = new Registry();

collectDefaultMetrics({
  register: metricsRegistry,
  prefix: "transcendence_",
});

export const httpRequestsTotal = new Counter({
  name: "transcendence_http_requests_total",
  help: "Total HTTP requests handled by the API.",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
  name: "transcendence_http_request_duration_seconds",
  help: "HTTP request duration in seconds.",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});
