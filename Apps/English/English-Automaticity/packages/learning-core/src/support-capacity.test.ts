import { expect, test } from "bun:test";
import {
  capacityCoordinator,
  type CapacityAdapter,
  type CapacitySnapshot,
  type CapacityEntry,
} from "./support-capacity";
import { randomUUID } from "node:crypto";
// Zwei unabhängige Koordinatoren simulieren Serverless-Instanzen. Der
// Adapter prüft ETags atomar; keine Produktivdaten oder Blob-Anfrage.
function mock(count = 0) {
  const values = new Map<string, CapacitySnapshot>();
  let version = 0;
  let lost = false;
  let denied = false;
  const initial = Array.from({ length: count }, () => randomUUID());
  const adapter: CapacityAdapter = {
    async read(lang) {
      const x = values.get(lang);
      return x ? structuredClone(x) : null;
    },
    async write(lang, entries, expected) {
      if (denied) throw Error("unavailable");
      if ((values.get(lang)?.etag ?? null) !== expected)
        throw Error("conflict");
      values.set(lang, {
        entries: structuredClone(entries),
        etag: String(++version),
      });
      if (lost) {
        lost = false;
        throw Error("lost response");
      }
    },
    async inventory() {
      return { ids: initial, complete: true };
    },
  };
  return {
    adapter,
    values,
    lose() {
      lost = true;
    },
    deny() {
      denied = true;
    },
    initial,
  };
}
test("strict 200-slot admission across independent instances and languages", async () => {
  const m = mock(199),
    a = capacityCoordinator(m.adapter),
    b = capacityCoordinator(m.adapter);
  const x = randomUUID(),
    y = randomUUID();
  const r = await Promise.all([a.reserve("en", x), b.reserve("en", y)]);
  expect(r.map((x) => x.status).sort()).toEqual(["full", "reserved"]);
  expect(await a.usage("en")).toBe(200);
  expect((await b.reserve("de", randomUUID())).status).toBe("reserved");
  const winner =
    r[0]!.status === "reserved"
      ? { id: x, result: r[0]! }
      : { id: y, result: r[1]! };
  if (winner.result.status !== "reserved") throw Error("winner");
  expect(await b.release("en", winner.id, winner.result.reservation)).toBe(
    true,
  );
  expect(await a.usage("en")).toBe(199);
  expect((await a.reserve("en", randomUUID())).status).toBe("reserved");
  expect(await b.usage("en")).toBe(200);
});
test("same ID claims one reservation; lost CAS response is recovered by the original owner", async () => {
  const m = mock(),
    a = capacityCoordinator(m.adapter),
    b = capacityCoordinator(m.adapter),
    id = randomUUID();
  m.lose();
  const results = await Promise.all([a.reserve("en", id), b.reserve("en", id)]);
  expect(results.map((x) => x.status).sort()).toEqual(["pending", "reserved"]);
  expect(await a.usage("en")).toBe(1);
});
test("late release never removes a newer generation of the same ticket", async () => {
  const m = mock(),
    a = capacityCoordinator(m.adapter),
    b = capacityCoordinator(m.adapter),
    id = randomUUID();
  const one = await a.reserve("en", id);
  if (one.status !== "reserved") throw Error("reserve");
  expect(await b.release("en", id, one.reservation)).toBe(true);
  const two = await b.reserve("en", id);
  if (two.status !== "reserved") throw Error("reserve");
  expect(two.reservation).not.toBe(one.reservation);
  expect(await a.release("en", id, one.reservation)).toBe(true);
  expect(await a.usage("en")).toBe(1);
  expect(await a.release("en", id, two.reservation)).toBe(true);
  expect(await a.usage("en")).toBe(0);
});
test("incomplete or unavailable state fails closed; no speculative release", async () => {
  const m = mock(),
    a = capacityCoordinator(m.adapter);
  const id = randomUUID();
  const r = await a.reserve("en", id);
  if (r.status !== "reserved") throw Error("reserve");
  m.deny();
  expect((await a.reserve("en", randomUUID())).status).toBe("unavailable");
  expect(await a.release("en", id, r.reservation)).toBe(false);
  expect(await a.usage("en")).toBe(1);
  const bad = mock();
  bad.adapter.inventory = async () => ({ ids: [], complete: false });
  expect(
    (await capacityCoordinator(bad.adapter).reserve("de", id)).status,
  ).toBe("full");
});
test("legacy inventory is reserved once and correct deletion releases capacity", async () => {
  const m = mock(1),
    a = capacityCoordinator(m.adapter),
    id = m.initial[0]!;
  const r = await a.reserve("en", randomUUID());
  expect(r.status).toBe("reserved");
  expect(await a.usage("en")).toBe(2);
  expect(await a.release("en", id, "legacy")).toBe(true);
  expect(await a.usage("en")).toBe(1);
});
