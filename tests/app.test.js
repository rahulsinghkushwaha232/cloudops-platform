const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { loadConfig } = require("../src/config");
const { createLogger } = require("../src/logger");

const silentLogger = Object.fromEntries(["debug", "info", "warn", "error"].map((level) => [level, () => {}]));

async function withServer(run) {
  const app = createApp(loadConfig({}), { logger: silentLogger });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("configuration supplies defaults and rejects unsafe values", () => {
  assert.deepEqual(loadConfig({}), {
    port: 3000, version: "local-dev", logLevel: "info", serviceName: "cloudops-platform"
  });
  assert.throws(() => loadConfig({ PORT: "0" }), /PORT must be/);
  assert.throws(() => loadConfig({ PORT: "3000abc" }), /PORT must be/);
  assert.throws(() => loadConfig({ APP_VERSION: "bad version" }), /APP_VERSION must be/);
  assert.throws(() => loadConfig({ LOG_LEVEL: "verbose" }), /LOG_LEVEL must be/);
});

test("health and readiness endpoints report service state", async () => {
  await withServer(async (baseUrl) => {
    for (const [path, expected] of [["/health", "healthy"], ["/ready", "ready"]]) {
      const response = await fetch(`${baseUrl}${path}`);
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.status, expected);
      assert.equal(body.service, "cloudops-platform");
      assert.ok(response.headers.get("x-request-id"));
    }
  });
});

test("version and metrics endpoints expose build data and measurements", async () => {
  await withServer(async (baseUrl) => {
    const version = await (await fetch(`${baseUrl}/version`)).json();
    assert.equal(version.version, "local-dev");
    assert.equal(version.service, "cloudops-platform");
    assert.ok(Number.isNaN(Date.parse(version.timestamp)) === false);

    const metricsResponse = await fetch(`${baseUrl}/metrics`);
    const metrics = await metricsResponse.text();
    assert.equal(metricsResponse.status, 200);
    assert.match(metrics, /cloudops_http_requests_total/);
    assert.match(metrics, /cloudops_http_request_duration_seconds/);
  });
});

test("missing routes and malformed JSON return bounded error responses", async () => {
  await withServer(async (baseUrl) => {
    const missing = await fetch(`${baseUrl}/missing`);
    const missingBody = await missing.json();
    assert.equal(missing.status, 404);
    assert.equal(missingBody.error.code, "NOT_FOUND");

    const invalid = await fetch(`${baseUrl}/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{oops"
    });
    const invalidBody = await invalid.json();
    assert.equal(invalid.status, 400);
    assert.equal(invalidBody.error.code, "INVALID_JSON");
    assert.ok(invalidBody.requestId);
  });
});

test("logger emits structured records and applies its severity filter", () => {
  const lines = [];
  const logger = createLogger({ level: "warn", stream: { write: (line) => lines.push(line) } });
  logger.info("hidden");
  logger.warn("visible", { requestId: "sample-id" });
  assert.equal(lines.length, 1);
  const record = JSON.parse(lines[0]);
  assert.equal(record.level, "warn");
  assert.equal(record.message, "visible");
  assert.equal(record.requestId, "sample-id");
  assert.ok(record.timestamp);
});
