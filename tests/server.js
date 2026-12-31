// Small static file server for local use and browser tests. Not for production.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".py": "text/plain" };

export function startServer(port, onResult) {
  const server = http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/result" && onResult) {
      let body = "";
      for await (const chunk of req) body += chunk;
      res.end();
      onResult(JSON.parse(body));
      return;
    }
    let name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (name.endsWith("/")) name += "index.html";
    const file = path.join(ROOT, name);
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(ROOT + path.sep) || !type) return res.writeHead(404).end();
    try {
      const content = await readFile(file);
      res.writeHead(200, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" }).end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await startServer(8080);
  console.log("http://localhost:8080/ (simulator: http://localhost:8080/?sim)");
}
