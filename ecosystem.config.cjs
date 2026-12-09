const fs = require("fs");
const path = require("path");

function loadDotEnv(envPath) {
  const envVars = {};
  if (!fs.existsSync(envPath)) return envVars;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    envVars[key] = val;
  }
  return envVars;
}

const dotEnv = loadDotEnv(path.join(__dirname, ".env"));

module.exports = {
  apps: [
    {
      name: "service-blog",
      cwd: __dirname,
      script: ".next/standalone/server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        ...dotEnv,
        NODE_ENV: "production",
        PORT: dotEnv.PORT || "3000",
        HOSTNAME: dotEnv.HOSTNAME || "127.0.0.1",
        TZ: dotEnv.TZ || "Asia/Kolkata",
      },
    },
  ],
};
