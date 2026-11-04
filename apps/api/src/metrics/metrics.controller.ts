import { Controller, Get, Res } from "@nestjs/common";
import type { Response } from "express";
import { metricsRegistry } from "./metrics.registry.js";

@Controller()
export class MetricsController {
  @Get("metrics")
  async expose(@Res() response: Response): Promise<void> {
    response.setHeader("Content-Type", metricsRegistry.contentType);
    response.end(await metricsRegistry.metrics());
  }
}
