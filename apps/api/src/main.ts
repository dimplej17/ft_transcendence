import { NestFactory } from "@nestjs/core";
import { readFileSync } from "node:fs";
import { AppModule } from "./app.module.js";
import { configureApp } from "./app.setup.js";
import type { Env } from "./config/env.js";
import { ENV } from "./config/env.module.js";

async function bootstrap(): Promise<void> {
  const certPath = process.env.API_TLS_CERT;
  const keyPath = process.env.API_TLS_KEY;
  const httpsOptions =
    certPath && keyPath ? { cert: readFileSync(certPath), key: readFileSync(keyPath) } : undefined;
  const app = await NestFactory.create(AppModule, { abortOnError: false, httpsOptions });

  const env = app.get<Env>(ENV);
  configureApp(app, env);

  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
}

await bootstrap();
