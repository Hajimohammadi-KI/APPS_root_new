import { resolve, sep } from "node:path";

const root = resolve(import.meta.dir, "../legacy");
const port = Number(Bun.env.LEGACY_PORT ?? 3301);

function safeFilePath(pathname: string) {
  if (!pathname.startsWith("/legacy/")) return null;
  try {
    const relative = decodeURIComponent(pathname.slice("/legacy/".length));
    if (relative.includes("\0")) return null;
    const filePath = resolve(root, relative || "index.html");
    return filePath.startsWith(root + sep) ? filePath : null;
  } catch {
    return null;
  }
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect("/legacy/index.html");
    const filePath = safeFilePath(url.pathname);
    if (!filePath) return new Response("Not found", { status: 404 });

    const file = Bun.file(filePath);
    if (!(await file.exists()))
      return new Response("Not found", { status: 404 });

    return new Response(file, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  },
});

console.log(`Legacy v27 preview: ${server.url}legacy/index.html`);
