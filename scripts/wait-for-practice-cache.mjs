// Poll the resolved boolean. In Playwright 1.62, waitForFunction can accept a
// pending Promise even when it later resolves to false. A global caches.match
// can also find the previous release or the worker's partial download.
export async function waitForPracticeCache(page, expect, language, release) {
  const prefix =
    language === "en" ? "english-automaticity-web-" : "deutschflow-web-";
  const name = prefix + release;
  const paths = [
    "/practice",
    "/learning-core/practice.js",
    `/learning-core/curriculum-${language}.json`,
  ];
  await expect
    .poll(
      () =>
        page.evaluate(
          async ({ name, paths }) => {
            const controller = navigator.serviceWorker.controller;
            const registration =
              await navigator.serviceWorker.getRegistration();
            if (
              controller?.state !== "activated" ||
              registration?.active !== controller ||
              registration.installing ||
              registration.waiting ||
              (await caches.has(`${name}-install-stage`))
            )
              return false;
            const files = await Promise.all(
              paths.map((path) => caches.match(path, { cacheName: name })),
            );
            return files.every((file) => file?.ok);
          },
          { name, paths },
        ),
      { timeout: 60000, message: `Waiting for offline practice in ${name}` },
    )
    .toBe(true);
}
