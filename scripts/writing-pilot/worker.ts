import { createServer } from "node:net";
import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
import {
  pipeAddress,
  seal,
  unseal,
} from "../../shared/learning-core/src/writing-pilot-local";
import { WritingDesk, type Work } from "./queue";

// The worker has no public HTTP listener. Both Next previews use the launcher’s
// one-time channel key. Network clients cannot select a teacher role or a model.
export async function startWorker(key: string, schedule: (job: Work) => void) {
  if (!/^[a-f0-9]{64}$/u.test(key)) throw Error("Invalid pilot channel");
  const desk = new WritingDesk(schedule);
  const server = createServer((socket) => {
    let line = "";
    socket.setTimeout(5000, () => socket.destroy());
    socket.setEncoding("utf8");
    socket.on("error", () => socket.destroy());
    socket.on("data", (chunk) => {
      line += chunk;
      if (line.length > 20000) return socket.destroy();
      if (!line.endsWith("\n")) return;
      socket.removeAllListeners("data");
      try {
        const msg = unseal(key, "request", line);
        if (
          !isRecord(msg) ||
          typeof msg.id !== "string" ||
          msg.id.length !== 36 ||
          (msg.language !== "en" && msg.language !== "de") ||
          typeof msg.teacher !== "boolean"
        )
          return socket.destroy();
        const result = desk.handle(msg.language, msg.teacher, msg.command);
        socket.end(seal(key, msg.id, result));
      } catch {
        socket.destroy();
      }
    });
  });
  server.maxConnections = 32;
  await new Promise<void>((ok, fail) => {
    server.once("error", fail);
    server.listen(pipeAddress(key), () => {
      server.off("error", fail);
      ok();
    });
  });
  const expiry = setInterval(() => desk.sweep(), 5000);
  return () => {
    clearInterval(expiry);
    desk.shutdown();
    server.close();
  };
}
