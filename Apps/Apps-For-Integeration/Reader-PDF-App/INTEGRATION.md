# Research PDF Studio — integration

## Iframe

```html
<iframe
  id="research-pdf-studio"
  src="https://research-pdf-studio.vercel.app/?embed=1"
  width="100%"
  height="900"
  allow="clipboard-write"
  style="border:0;border-radius:18px"
></iframe>
```

## Send text or a Google Drive link to the reader

```js
const frame = document.querySelector("#research-pdf-studio");

frame.contentWindow.postMessage({
  type: "research-pdf-studio:set-selection",
  payload: "The selected article excerpt"
}, "https://research-pdf-studio.vercel.app");

frame.contentWindow.postMessage({
  type: "research-pdf-studio:open-drive-file",
  payload: "https://drive.google.com/file/d/FILE_ID/view"
}, "https://research-pdf-studio.vercel.app");
```

## Receive selection and annotation events

```js
window.addEventListener("message", (event) => {
  if (event.origin !== "https://research-pdf-studio.vercel.app") return;

  if (event.data?.type === "research-pdf-studio:selection") {
    console.log("Selected PDF text", event.data.payload);
  }

  if (event.data?.type === "research-pdf-studio:marks") {
    console.log("Current annotations", event.data.payload);
  }
});
```

Never use `"*"` as the target origin in a production host. API keys are not included in annotation JSON exports.

The reader exchanges messages only with its direct parent when that parent's
origin is trusted. The reader's own origin and the canonical English and German
language-app origins are trusted by default. To allow another host, set
`NEXT_PUBLIC_READER_EMBED_ORIGINS` at build time to a comma-separated list of
exact origins, such as `https://learning.example,http://localhost:3202`, then
rebuild the reader. Paths, credentials, query strings, and wildcards are not
accepted. Without this configuration an external iframe can still display the
reader, but it cannot send selections or receive annotations.

## Google Drive

- A public single-file link works without OAuth when the file is shared as “Anyone with the link”.
- Private files and folder listing use a Google OAuth Client ID and a popup token flow.
- Add your deployed origin, for example `https://your-domain.example`, as an Authorized JavaScript origin in Google Cloud.
- This popup flow does not use a callback URL.

## Local development

```powershell
bun install --frozen-lockfile
bun run build
bun run start:local -- --hostname 127.0.0.1 --port 4332
```

Use `/api/health` for readiness. Do not treat port 4332 alone as evidence that
the Reader is available. The local-PDF endpoint is deliberately loopback-only;
same-Wi-Fi clients may use the interface but must select their own PDF locally.

