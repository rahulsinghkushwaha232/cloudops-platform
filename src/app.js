const { randomUUID } = require("node:crypto");
const express = require("express");
const client = require("@prometheus-io/client");
const { createLogger } = require("./logger");

function createApp(config, { logger = createLogger({ level: config.logLevel }) } = {}) {
  const app = express();
  const registry = new client.Registry();
  registry.setDefaultLabels({ service: config.serviceName });
  client.collectDefaultMetrics({ register: registry });

  const requestCount = new client.Counter({
    name: "cloudops_http_requests_total",
    help: "HTTP requests completed by this service",
    labelNames: ["method", "route", "status_code"],
    registers: [registry]
  });
  const requestDuration = new client.Histogram({
    name: "cloudops_http_request_duration_seconds",
    help: "HTTP request duration in seconds",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [registry]
  });

  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const requestId = randomUUID();
    const startedAt = process.hrtime.bigint();
    res.setHeader("x-request-id", requestId);
    res.on("finish", () => {
      const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
      const route = req.route?.path ?? "unmatched";
      const labels = { method: req.method, route, status_code: String(res.statusCode) };
      requestCount.inc(labels);
      requestDuration.observe(labels, durationSeconds);
      logger.info("http request completed", {
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Math.round(durationSeconds * 1000)
      });
    });
    next();
  });

  app.use(express.json({ limit: "16kb", strict: true }));
  app.get("/", (req, res) => {
    res.type("text/plain").send("CloudOps service is running. See /health for status.");
  });
  app.get("/health", (req, res) => {
    res.status(200).json({ status: "healthy", service: config.serviceName });
  });
  app.get("/ready", (req, res) => {
    res.status(200).json({ status: "ready", service: config.serviceName });
  });
  app.get("/version", (req, res) => {
    res.status(200).json({ service: config.serviceName, version: config.version, timestamp: new Date().toISOString() });
  });
  app.get("/metrics", async (req, res, next) => {
    try {
      res.set("Content-Type", registry.contentType);
      res.send(await registry.metrics());
    } catch (error) {
      next(error);
    }
  });

  app.use((req, res) => {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "No handler exists for this path." },
      requestId: res.getHeader("x-request-id")
    });
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const malformedJson = error instanceof SyntaxError && error.status === 400 && "body" in error;
    const oversizedJson = error.type === "entity.too.large";
    const statusCode = malformedJson ? 400 : oversizedJson ? 413 : 500;
    const code = malformedJson ? "INVALID_JSON" : oversizedJson ? "PAYLOAD_TOO_LARGE" : "INTERNAL_ERROR";
    logger.error("request failed", {
      requestId: res.getHeader("x-request-id"),
      statusCode,
      errorName: error.name
    });
    res.status(statusCode).json({
      error: {
        code,
        message: statusCode === 400 ? "The request body is invalid or too large." : "The service could not complete the request."
      },
      requestId: res.getHeader("x-request-id")
    });
  });

  return app;
}

module.exports = { createApp };
