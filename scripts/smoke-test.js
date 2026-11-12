const { spawnSync } = require("node:child_process");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");

function command(program, args, options = {}) {
  const result = spawnSync(program, args, {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: options.inherit ? "inherit" : "pipe",
    windowsHide: true
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    throw new Error(`${program} ${args.join(" ")} failed${detail ? `: ${detail}` : ""}`);
  }
  return result.stdout ?? "";
}

function publishedPort(composeConfig, serviceName, containerPort) {
  const service = composeConfig.services?.[serviceName];
  const port = service?.ports?.find((item) => Number(item.target) === containerPort && item.protocol === "tcp");
  if (!port?.published) throw new Error(`Could not resolve the published ${serviceName} port from Compose configuration`);
  return Number(port.published);
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(`${url} returned invalid JSON`);
  }
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return body;
}

async function verifyService(baseUrl) {
  const home = await fetch(baseUrl, { signal: AbortSignal.timeout(5000) });
  const homeText = await home.text();
  if (!home.ok || !homeText.includes("CloudOps service is running")) {
    throw new Error(`Home endpoint check failed (HTTP ${home.status})`);
  }

  const health = await getJson(`${baseUrl}/health`);
  if (health.status !== "healthy" || health.service !== "cloudops-platform") {
    throw new Error("Health endpoint returned an unexpected service status");
  }

  const readiness = await getJson(`${baseUrl}/ready`);
  if (readiness.status !== "ready" || readiness.service !== "cloudops-platform") {
    throw new Error("Readiness endpoint returned an unexpected service status");
  }

  const version = await getJson(`${baseUrl}/version`);
  if (!version.version || version.service !== "cloudops-platform") {
    throw new Error("Version endpoint did not include service and build information");
  }

  const metricsResponse = await fetch(`${baseUrl}/metrics`, { signal: AbortSignal.timeout(5000) });
  const metrics = await metricsResponse.text();
  if (!metricsResponse.ok) throw new Error(`Metrics endpoint returned HTTP ${metricsResponse.status}`);
  for (const name of ["cloudops_http_requests_total", "cloudops_http_request_duration_seconds_bucket"]) {
    if (!metrics.includes(name)) throw new Error(`Metrics output is missing ${name}`);
  }

  return { health: health.status, readiness: readiness.status, version: version.version, metrics: true };
}

async function verifyPrometheus(baseUrl) {
  const deadline = Date.now() + 45000;
  let lastProblem = "target has not been discovered";
  while (Date.now() < deadline) {
    try {
      const result = await getJson(`${baseUrl}/api/v1/targets`);
      const target = result.data?.activeTargets?.find((item) => item.labels?.job === "cloudops-service");
      if (target?.health === "up") return true;
      lastProblem = target?.lastError || target?.health || lastProblem;
    } catch (error) {
      lastProblem = error.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Prometheus did not report a healthy service scrape: ${lastProblem}`);
}

async function main() {
  console.log("Starting local application and monitoring services...");
  command("docker", ["compose", "up", "-d", "--build", "--wait", "--wait-timeout", "180"], { inherit: true });

  const composeConfig = JSON.parse(command("docker", ["compose", "config", "--format", "json"]));
  const appPort = publishedPort(composeConfig, "app", 3000);
  const prometheusPort = publishedPort(composeConfig, "prometheus", 9090);
  const checks = await verifyService(`http://127.0.0.1:${appPort}`);
  await verifyPrometheus(`http://127.0.0.1:${prometheusPort}`);

  console.log("Smoke test passed:");
  console.log(`- service health: ${checks.health}`);
  console.log(`- service readiness: ${checks.readiness}`);
  console.log(`- build version: ${checks.version}`);
  console.log("- application request and duration metrics are present");
  console.log("- Prometheus reports the application scrape target up");
  console.log("Compose remains running; use `make down` when finished.");
}

main().catch((error) => {
  console.error(`Smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
