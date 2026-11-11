const { createApp } = require("./src/app");
const { loadConfig } = require("./src/config");
const { createLogger } = require("./src/logger");

function start() {
  const config = loadConfig();
  const logger = createLogger({ level: config.logLevel });
  const app = createApp(config, { logger });
  const server = app.listen(config.port, "0.0.0.0", () => {
    logger.info("service started", { port: config.port, version: config.version });
  });

  const shutdown = (signal) => {
    logger.info("shutdown requested", { signal });
    server.close((error) => {
      if (error) {
        logger.error("server shutdown failed", { errorName: error.name });
        process.exitCode = 1;
      }
    });
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
  return server;
}

if (require.main === module) {
  try {
    start();
  } catch (error) {
    process.stderr.write(`${JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      message: "service configuration is invalid",
      error: error.message
    })}\n`);
    process.exitCode = 1;
  }
}

module.exports = { start };
