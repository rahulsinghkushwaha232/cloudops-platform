const DEFAULT_PORT = 3000;
const VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;

function loadConfig(env = process.env) {
  const rawPort = env.PORT ?? String(DEFAULT_PORT);
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 through 65535");
  }

  const version = env.APP_VERSION ?? "local-dev";
  if (typeof version !== "string" || !VERSION_PATTERN.test(version)) {
    throw new Error("APP_VERSION must be 1-64 safe version characters");
  }

  const logLevel = (env.LOG_LEVEL ?? "info").toLowerCase();
  if (!new Set(["debug", "info", "warn", "error"]).has(logLevel)) {
    throw new Error("LOG_LEVEL must be debug, info, warn, or error");
  }

  return Object.freeze({ port, version, logLevel, serviceName: "cloudops-platform" });
}

module.exports = { loadConfig };
