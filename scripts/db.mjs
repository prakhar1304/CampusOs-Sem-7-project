// Manages a project-local PostgreSQL cluster in ./.pgdata (port 5433, trust auth on localhost only).
// Usage: node scripts/db.mjs init | start | stop | status
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, ".pgdata");
const PORT = "5433";

function readEnvPgBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const envFile = path.join(root, ".env");
  if (existsSync(envFile)) {
    const m = readFileSync(envFile, "utf8").match(/^PG_BIN\s*=\s*"?(.*?)"?\s*$/m);
    if (m) return m[1].replace(/\\\\/g, "\\");
  }
  return "C:\\Program Files\\PostgreSQL\\17\\bin";
}
const PG_BIN = readEnvPgBin();
const exe = (name) => path.join(PG_BIN, process.platform === "win32" ? `${name}.exe` : name);

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  return r.status ?? 1;
}

const action = process.argv[2] || "status";

if (action === "init") {
  if (existsSync(path.join(dataDir, "PG_VERSION"))) {
    console.log("✓ .pgdata already initialised");
  } else {
    mkdirSync(dataDir, { recursive: true });
    const code = run(exe("initdb"), ["-D", dataDir, "-U", "ascend", "--auth=trust", "-E", "UTF8", "--locale=C"]);
    if (code !== 0) process.exit(code);
    console.log("✓ Initialised local cluster in .pgdata");
  }
} else if (action === "start") {
  const status = spawnSync(exe("pg_ctl"), ["-D", dataDir, "status"], { encoding: "utf8" });
  if (status.stdout?.includes("server is running")) {
    console.log("✓ Postgres already running on port " + PORT);
  } else {
    const code = run(exe("pg_ctl"), ["-D", dataDir, "-o", `-p ${PORT} -c listen_addresses=localhost`, "-l", path.join(dataDir, "server.log"), "-w", "start"]);
    if (code !== 0) process.exit(code);
  }
  // create the database if missing
  const check = spawnSync(exe("psql"), ["-h", "localhost", "-p", PORT, "-U", "ascend", "-d", "postgres", "-tAc", "SELECT 1 FROM pg_database WHERE datname='ascend'"], { encoding: "utf8" });
  if (!check.stdout?.includes("1")) {
    run(exe("createdb"), ["-h", "localhost", "-p", PORT, "-U", "ascend", "ascend"]);
    console.log("✓ Created database 'ascend'");
  }
  console.log("✓ Postgres ready at postgresql://ascend@localhost:" + PORT + "/ascend");
} else if (action === "stop") {
  process.exit(run(exe("pg_ctl"), ["-D", dataDir, "stop", "-m", "fast"]));
} else {
  process.exit(run(exe("pg_ctl"), ["-D", dataDir, "status"]));
}
