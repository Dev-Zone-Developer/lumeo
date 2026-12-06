// PM2 process file. IMPORTANT: keep instances at 1 and exec_mode "fork".
// PouchDB (LevelDB) locks its data directory, so only one Node process may open it.
const path = require("node:path");

module.exports = {
  apps: [
    {
      name: "lumeo",
      cwd: path.resolve(__dirname, ".."),
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000 -H 127.0.0.1", // listen on localhost only; Nginx is the public entry point
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "1G",
      kill_timeout: 15000, // let in-flight requests finish and LevelDB close cleanly
      env: { NODE_ENV: "production" },
    },
  ],
};
