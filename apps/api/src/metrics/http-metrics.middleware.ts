import type { NextFunction, Request, Response } from "express";
import { httpRequestDurationSeconds, httpRequestsTotal } from "./metrics.registry.js";

export function httpMetricsMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  // Do not count Prometheus scraping its own endpoint.
  if (request.path === "/api/metrics") {
    next();
    return;
  }

  const startedAt = process.hrtime.bigint();

  // The finish event sees the final status, including errors handled by Nest.
  response.once("finish", () => {
    // Use the route template (for example /users/:id), not the raw URL, to
    // avoid creating a new time series for every user ID.
    const routePath = request.route?.path;
    const route = typeof routePath === "string" ? routePath : "unmatched";
    const labels = {
      method: request.method,
      route,
      status_code: String(response.statusCode),
    };
    const elapsedSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;

    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, elapsedSeconds);
  });

  next();
}
