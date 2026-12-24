import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = () =>
  readFileSync(
    new URL("../shared/language-home/progress-sync.tsx", import.meta.url),
    "utf8",
  );

// Evaluate the actual panel with inert hooks. Only mounting runs an effect,
// never a learner action, network request, or storage access.
function panel(language: "en" | "de", status: string, resume = "/coach") {
  const tree = new Map<string, Record<string, unknown>>();
  const calls: string[] = [];
  const slots: unknown[] = [];
  const field = { value: "", focus() {} };
  let pagehide: (() => void) | undefined;
  // Simulate another tab replacing a paired account without any network.
  let update: (() => void) | undefined;
  let index = 0;
  let mount: (() => void) | undefined;
  const script = new Bun.Transpiler({
    loader: "tsx",
    tsconfig: { compilerOptions: { jsx: "react" } },
  }).transformSync(
    source()
      .replace(/^import[^;]+;\s*/gm, "")
      .replace(/^export function /gm, "function "),
  );
  const sandbox = {
    React: {
      createElement(tag: unknown, props: Record<string, unknown> | null) {
        if (props && "data-sync-input" in props) {
          (props.ref as { current: typeof field }).current = field;
        }
        for (const key of Object.keys(props ?? {}))
          if (key.startsWith("data-sync-")) tree.set(key, props!);
        return tag;
      },
    },
    Cloud: "cloud",
    ChevronDown: "chevron",
    useCallback(fn: unknown) {
      return fn;
    },
    useState(initial: unknown) {
      const current = index++;
      if (!(current in slots)) slots[current] = initial;
      return [slots[current], (value: unknown) => (slots[current] = value)];
    },
    useRef(initial: unknown) {
      const current = index++;
      return (slots[current] ??= { current: initial });
    },
    useEffect(effect: () => void) {
      mount ??= effect;
    },
    document: { addEventListener() {} },
    window: {
      addEventListener(name: string, handler: () => void) {
        if (name === "pagehide") pagehide = handler;
      },
    },
    progressSync: () => ({
      state: () => ({
        connected: status !== "off",
        // Check the review and recovery controls without exposing real drafts.
        conflicts:
          status === "conflict"
            ? [{ kind: "coach", local: "2", remote: "3" }]
            : [],
        recovery: status === "ready",
        enrolling: status === "missing",
        status,
        lastSync: null,
        resume,
      }),
      subscribe: (fn: () => void) => {
        update = fn;
        return () => {};
      },
      code: () => {
        calls.push("reveal");
        return "a".repeat(32);
      },
      create: async () => calls.push("create"),
      join: async (code: string) =>
        calls.push(code === "B_-a".repeat(8) ? "join" : "incorrect"),
      erase: async () => calls.push("erase"),
      resolve: async (choice: string) => calls.push(choice),
    }),
    language,
    render: () => {},
  };
  runInNewContext(
    script + "\nglobalThis.render = () => ProgressSync({ language });",
    sandbox,
  );
  function draw() {
    index = 0;
    tree.clear();
    sandbox.render();
  }
  draw();
  mount?.();
  draw();
  const get = (name: string) => tree.get("data-sync-" + name);
  return {
    calls,
    get,
    field,
    change(next: string) {
      status = next;
      update?.();
      draw();
    },
    background() {
      pagehide?.();
      draw();
    },
    click(name: string) {
      const props = get(name);
      expect(props?.disabled).not.toBe(true);
      (props?.onClick as () => void)();
      draw();
    },
  };
}
for (const language of ["en", "de"] as const) {
  // A confirmation and any displayed secret belong only to the reviewed account.
  test(
    language + " account refresh invalidates old decisions and comparisons",
    () => {
      for (const action of ["unlink", "erase"]) {
        const ui = panel(language, "ready");
        ui.click(action);
        expect(ui.get("confirm")).toBeDefined();
        ui.change("ready");
        expect(ui.get("confirm")).toBeUndefined();
      }
      const ui = panel(language, "conflict");
      ui.click("preview");
      ui.change("ready");
      ui.change("conflict");
      expect(ui.get("preview")?.["aria-expanded"]).toBe(false);
      ui.click("local");
      ui.change("ready");
      ui.change("conflict");
      expect(ui.get("confirm")).toBeUndefined();
      ui.click("reveal");
      ui.change("ready");
      expect(ui.get("code")).toBeUndefined();
    },
  );
  // Replacing a missing enrollment must require a deliberate new action.
  test(
    language +
      " missing setup offers a fresh code and forbids unverified deletion",
    () => {
      const ui = panel(language, "missing");
      expect(ui.get("erase")).toBeUndefined();
      ui.click("restart");
      expect(ui.calls).toEqual(["create"]);
    },
  );
  // The learner must see what differs and have access to both private versions afterwards.
  test(
    language + " shows a conflict preview and local recovery control",
    () => {
      expect(panel(language, "conflict").get("preview")).toBeDefined();
      expect(panel(language, "ready").get("recovery")).toBeDefined();
    },
  );
  test(language + " sync remains off until an explicit choice", () => {
    const ui = panel(language, "off");
    expect(ui.get("input")?.type).toBe("password");
    expect(ui.get("join")).toBeDefined();
    expect(ui.get("resume")).toBeUndefined();
    expect(ui.calls).toEqual([]);
    ui.click("create");
    expect(ui.calls).toEqual(["create"]);
  });
  test(
    language + " paste validates the whole code and clears it after use",
    () => {
      const ui = panel(language, "off");
      for (const invalid of ["1234", "?".repeat(32), "a".repeat(33)]) {
        ui.field.value = invalid;
        ui.click("join");
        expect(ui.get("input")?.["aria-invalid"]).toBe(true);
      }
      expect(ui.calls).toEqual([]);
      ui.field.value = " " + "B_-a".repeat(8) + "\n";
      ui.click("join");
      expect(ui.calls).toEqual(["join"]);
      expect(ui.field.value).toBe("");
    },
  );
  test(
    language + " code is revealed only on demand and URLs stay local",
    () => {
      const ui = panel(language, "ready", "/practice?task=unit1");
      expect(ui.get("resume")?.href).toBe("/practice?task=unit1");
      expect(ui.get("join")).toBeUndefined();
      expect(ui.get("code")).toBeUndefined();
      expect(ui.calls).toEqual([]);
      ui.click("reveal");
      expect(ui.calls).toEqual(["reveal"]);
      expect(ui.get("code")?.readOnly).toBe(true);
      ui.click("reveal");
      expect(ui.get("code")).toBeUndefined();
      ui.click("reveal");
      ui.background();
      expect(ui.get("code")).toBeUndefined();
      for (const url of [
        "https://outside.invalid",
        "//outside.invalid",
        "/staff",
      ])
        expect(panel(language, "ready", url).get("resume")).toBeUndefined();
    },
  );
  test(
    language + " overwriting a conflict or erasing needs confirmation",
    () => {
      for (const command of ["local", "remote", "erase"]) {
        const ui = panel(language, command === "erase" ? "ready" : "conflict");
        ui.click(command);
        expect(ui.calls).toEqual([]);
        ui.click("cancel");
        expect(ui.calls).toEqual([]);
        ui.click(command);
        ui.click("confirm");
        expect(ui.calls).toEqual([command]);
      }
      const pending = panel(language, "pending");
      expect(pending.get("apply")).toBeDefined();
      expect(pending.calls).toEqual([]);
    },
  );
}
