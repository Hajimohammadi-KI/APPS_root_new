import type { NextConfig } from "next";
import path from "node:path";
import {
  localWorkerContentSecurityPolicy,
  securityHeaders,
} from "./security-headers";

const nextConfig: NextConfig = {
  // Vercel builds apps/web directly; desktop builds keep standalone output.
  // Locally the tracing root is this project's own folder (two levels above
  // apps/web); nothing outside the project folder is imported, so a copy of
  // the folder builds the same way on its own as inside a larger checkout. On
  // Vercel the project is always placed at /vercel/path0, and the Vercel Next
  // builder expects the trace root at the container root (five levels up
  // resolves to /); a narrower root breaks its output tracing step.
  ...(!process.env.VERCEL ? { output: "standalone" } : {}),
  outputFileTracingRoot: path.resolve(
    import.meta.dirname,
    process.env.VERCEL ? "../../../../.." : "../..",
  ),
  experimental: {
    useTypeScriptCli: true,
  },
  transpilePackages: [
    "@grammar/content",
    "@grammar/contracts",
    "@grammar/domain",
  ],
  typedRoutes: true,
  // The English app names the same screens /grammar, /daily and /settings;
  // a link or test written for one app should land on the matching screen
  // here instead of a 404. The German paths stay canonical.
  async redirects() {
    return [
      // Keep old bookmarks working without serving a second German app.
      { source: "/legacy", destination: "/", permanent: true },
      { source: "/legacy/index.html", destination: "/", permanent: true },
      {
        source: "/legacy/offline.html",
        destination: "/offline",
        permanent: true,
      },
      { source: "/klassik", destination: "/", permanent: true },
      { source: "/themen", destination: "/studio", permanent: true },
      {
        source: "/deutsch-mit-marija",
        destination: "/ressourcen",
        permanent: true,
      },
      {
        source: "/deutsch-mit-marija/uebung/:materialId",
        destination: "/grammatik",
        permanent: true,
      },
      { source: "/grammar", destination: "/grammatik", permanent: true },
      { source: "/daily", destination: "/heute", permanent: true },
      { source: "/settings", destination: "/einstellungen", permanent: true },
      // A shared course link should lead to this language's progress page.
      { source: "/progress", destination: "/fortschritt", permanent: true },
      {
        source: "/integrierte-fertigkeiten",
        destination: "/fertigkeiten",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/practice", destination: "/learning-core/practice-de.html" },
        {
          source: "/staff/practice",
          destination: "/learning-core/practice-de.html",
        },
        { source: "/heute", destination: "/replacements/de/heute.html" },
        {
          source: "/grammatik",
          destination: "/replacements/de/grammatik.html",
        },
      ],
      afterFiles: process.env.VERCEL
        ? []
        : [
            {
              source: "/api/v1/:path*",
              destination: "http://127.0.0.1:4210/api/v1/:path*",
            },
          ],
    };
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders() },
      // Ausgehende PDF-Weitergabe darf auch den Referrer nicht senden.
      ...["/notizbuch", "/pdf-reader"].map((source) => ({
        source,
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      })),
      ...[
        "/local-transcription/worker.js",
        "/learning-core/local-pronunciation-worker.js",
      ].map((source) => ({
        source,
        headers: [
          {
            key: "Content-Security-Policy",
            value: localWorkerContentSecurityPolicy(),
          },
        ],
      })),
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
