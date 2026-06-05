import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";

// 同时启动 API 和前端应用，降低本地开发的启动成本。
const commands = [
  {
    name: "server",
    command: "go",
    args: ["run", "./apps/server/cmd/server"]
  },
  {
    name: "web",
    command: "npm",
    args: ["--workspace", "apps/web", "run", "dev", "--", "--host", "127.0.0.1"]
  }
];

const children = commands.map(({ name, command, args }) => {
  // 给每个子进程日志加前缀，避免前后端日志交错后难以阅读。
  const child = spawn(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
    shell: isWindows
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(`[${name}] ${chunk}`);
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });

  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      shutdown(code);
    }
  });

  return child;
});

function shutdown(code = 0) {
  // 当任一进程退出或用户按下 Ctrl+C 时，统一停止两个长期运行的进程。
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
