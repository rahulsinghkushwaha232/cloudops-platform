const LEVELS = Object.freeze({ debug: 10, info: 20, warn: 30, error: 40 });

function createLogger({ level = "info", stream = process.stdout } = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;
  return Object.freeze(Object.fromEntries(
    Object.entries(LEVELS).map(([name, severity]) => [name, (message, fields = {}) => {
      if (severity < threshold) return;
      stream.write(`${JSON.stringify({ timestamp: new Date().toISOString(), level: name, message, ...fields })}\n`);
    }])
  ));
}

module.exports = { createLogger };
