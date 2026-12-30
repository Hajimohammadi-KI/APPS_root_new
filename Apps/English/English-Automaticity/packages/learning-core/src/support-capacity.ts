import { randomUUID } from "node:crypto";
// Gemeinsame Kapazitätsreservierung über atomaren Compare-and-Swap.
// Keine Texte, Bilder, IP-Adressen oder Quittungsschlüssel im Ledger.
type Lang = "en" | "de";
export type CapacityEntry = { id: string; reservation: string };
export type CapacitySnapshot = { entries: CapacityEntry[]; etag: string };
export type CapacityAdapter = {
  read(lang: Lang): Promise<CapacitySnapshot | null>;
  write(
    lang: Lang,
    entries: CapacityEntry[],
    etag: string | null,
  ): Promise<void>;
  inventory(lang: Lang): Promise<{ ids: string[]; complete: boolean }>;
};
export type CapacityResult =
  | { status: "reserved"; reservation: string }
  | { status: "pending" | "full" | "unavailable" };

// Offene Reservierungen werden nie automatisch entfernt. Ein unklarer
// Speicherausgang darf nicht zu einer Überschreitung der Obergrenze führen.
export function capacityCoordinator(adapter: CapacityAdapter, max = 200) {
  async function reserve(lang: Lang, id: string): Promise<CapacityResult> {
    const reservation = randomUUID();
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        const previous = await adapter.read(lang);
        const initial = previous
          ? { entries: previous.entries, complete: true }
          : await adapter.inventory(lang).then((v) => ({
              entries: v.ids.map((id) => ({ id, reservation: "legacy" })),
              complete: v.complete,
            }));
        const existing = initial.entries.find((entry) => entry.id === id);
        if (existing)
          return existing.reservation === reservation
            ? { status: "reserved", reservation }
            : { status: "pending" };
        if (!initial.complete || initial.entries.length >= max)
          return { status: "full" };
        await adapter.write(
          lang,
          [...initial.entries, { id, reservation }],
          previous?.etag ?? null,
        );
        return { status: "reserved", reservation };
      } catch {
        // Unklarer CAS-Ausgang: ausschließlich die eigene Reservierung
        // darf nach erneutem Lesen übernommen werden.
      }
    }
    return { status: "unavailable" };
  }
  async function release(
    lang: Lang,
    id: string,
    reservation: string,
  ): Promise<boolean> {
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        const previous = await adapter.read(lang);
        if (
          !previous ||
          !previous.entries.some(
            (x) => x.id === id && x.reservation === reservation,
          )
        )
          return true;
        // Eine verspätete Wiederholung darf keinen neu belegten Platz löschen.
        await adapter.write(
          lang,
          previous.entries.filter(
            (x) => !(x.id === id && x.reservation === reservation),
          ),
          previous.etag,
        );
        return true;
      } catch {
        /* Bei Ausfall bleibt der sichere Platzverbrauch bestehen. */
      }
    }
    return false;
  }
  return {
    reserve,
    release,
    async usage(lang: Lang) {
      return (await adapter.read(lang))?.entries.length ?? null;
    },
  };
}
