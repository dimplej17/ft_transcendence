const fs = require("node:fs");
const https = require("node:https");
const next = require("next");

const port = Number(process.env.PORT || 3000);
const hostname = "0.0.0.0";
const app = next({ dev: false, dir: process.cwd(), hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = https.createServer(
      {
        cert: fs.readFileSync(process.env.WEB_TLS_CERT || "/run/monitoring-tls/server.crt"),
        key: fs.readFileSync(process.env.WEB_TLS_KEY || "/run/monitoring-tls/server.key"),
      },
      (request, response) => handle(request, response),
    );

    server.listen(port, hostname, () => {
      console.log(`Next.js HTTPS server listening on https://${hostname}:${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start the Next.js HTTPS server", error);
    process.exit(1);
  });
