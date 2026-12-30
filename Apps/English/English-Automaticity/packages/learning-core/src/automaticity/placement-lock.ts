// Fallback für Browser ohne Web Locks: eine schreibende IndexedDB-Transaktion
// serialisiert die synchronen LocalStorage-Operationen auch zwischen Tabs.
// Die Datenbank enthält KEINE Lerninhalte, nur einen leeren Mutex-Store.
// Ohne beide APIs wird nicht ungeschützt geschrieben.
export async function withPlacementLock<T>(
  key: string,
  operation: () => T,
): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request)
    return navigator.locks.request(key, operation);
  if (typeof indexedDB === "undefined")
    throw Error("Placement write coordination unavailable");
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("automaticity-placement-coordination-v1", 1);
    let rejected = false;
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("mutex"))
        request.result.createObjectStore("mutex");
    };
    request.onerror = () => {
      rejected = true;
      reject(request.error);
    };
    request.onblocked = () => {
      rejected = true;
      reject(Error("Placement coordination blocked"));
    };
    request.onsuccess = () => {
      if (rejected) request.result.close();
      else resolve(request.result);
    };
  });
  db.onversionchange = () => db.close();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("mutex", "readwrite");
      let result: T;
      const request = tx.objectStore("mutex").get(key);
      request.onsuccess = () => {
        try {
          result = operation();
        } catch (error) {
          reject(error);
          try {
            tx.abort();
          } catch {
            /* Transaktion bereits beendet. */
          }
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(tx.error ?? Error("Placement coordination aborted"));
      tx.onerror = () =>
        reject(tx.error ?? Error("Placement coordination failed"));
    });
  } finally {
    db.close();
  }
}
