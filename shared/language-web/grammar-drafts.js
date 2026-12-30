/* Per-question drafts are included in the language app's complete backup.
 * A separate merged record protects new tabs from legacy tabs that still save
 * the entire original draft. Keep the original key intact for older clients.
 */
window.createGrammarDrafts = ({
  language,
  answer,
  intent,
  onError,
  onChange,
  onConflict,
}) => {
  const empty = () => ({ answer: "", intent: "", assisted: false });
  let key = null;
  let legacyKey = null;
  let known = empty();
  let assisted = false;
  let readable = true;
  // Eine bereits lokal bearbeitete Antwort bleibt im geöffneten Tab sichtbar.
  const owned = new Set();
  // Fokus kann vor dem ersten input-Ereignis eintreten. In diesem kurzen
  // Zeitfenster darf ein fremdes Storage-Ereignis weder Text noch Cursor setzen.
  const editing = new Set();
  const protectedField = (field) => owned.has(field) || editing.has(field);

  const validate = (draft) => {
    if (
      !draft ||
      typeof draft.answer !== "string" ||
      typeof draft.intent !== "string" ||
      typeof draft.assisted !== "boolean"
    )
      throw new Error("Invalid draft");
    return draft;
  };
  const readStored = (storageKey) => {
    const raw = localStorage.getItem(storageKey);
    return raw === null ? null : validate(JSON.parse(raw));
  };
  const snapshot = (draft) => ({
    answer: draft.answer,
    intent: draft.intent,
    assisted: draft.assisted,
  });
  const preserve = (draft, earlier) => {
    const history = Array.isArray(draft.conflictVersions)
      ? draft.conflictVersions
      : [];
    const version = snapshot(earlier);
    if(history.some(item=>item&&item.answer===version.answer&&item.intent===version.intent&&item.assisted===version.assisted))return history;
    return [...history, version];
  };
  const read = () => {
    const legacy = readStored(legacyKey);
    const current = readStored(key);
    if (!current)
      return {
        draft: {
          ...(legacy ?? empty()),
          legacySnapshot: snapshot(legacy ?? empty()),
        },
        update: Boolean(legacy),
        conflict: false,
      };
    if (!legacy) return { draft: current, update: false, conflict: false };
    const previous = validate(current.legacySnapshot ?? empty());
    const draft = { ...current };
    let conflict = false;
    for (const field of ["answer", "intent"]) {
      // Only a change relative to the old client's own last saved snapshot
      // is a new edit. The legacy client's untouched stale field is ignored.
      if (legacy[field] === previous[field]) continue;
      if (
        current[field] !== previous[field] &&
        current[field] !== legacy[field]
      )
        conflict = true;
      draft[field] = legacy[field];
    }
    draft.assisted ||= legacy.assisted;
    draft.legacySnapshot = snapshot(legacy);
    if (conflict) draft.conflictVersions = preserve(current, current);
    const update = JSON.stringify(draft) !== JSON.stringify(current);
    return { draft, update, conflict };
  };
  const persist = (draft) => {
    const value = JSON.stringify(draft);
    if (value !== localStorage.getItem(key)) {
      localStorage.setItem(key, value);
      if (localStorage.getItem(key) !== value)
        throw new Error("Draft write failed");
    }
  };
  const display = (draft, protectOwned = false) => {
    // Fremde Änderungen an unbearbeiteten Feldern bleiben synchronisiert,
    // lokal getippte Felder werden dagegen nicht stillschweigend ersetzt.
    if(protectOwned) draft = {
      ...draft,
      ...(protectedField("answer") ? {answer:answer.value}:{}),
      ...(intent&&protectedField("intent") ? {intent:intent.value}:{}),
    };
    const changed =
      answer.value !== draft.answer ||
      (intent && intent.value !== draft.intent);
    // Auch eine identische Zuweisung kann die aktuelle Textauswahl aufheben.
    if (answer.value !== draft.answer) answer.value = draft.answer;
    if (intent && intent.value !== draft.intent) intent.value = draft.intent;
    assisted ||= draft.assisted;
    known = draft;
    if (changed) onChange?.();
  };
  const save = () => {
    if (!key) return;
    try {
      if (!readable) throw new Error("Unreadable original draft");
      const { draft: current, conflict: legacyConflict } = read();
      const patch = {};
      if (answer.value !== known.answer) owned.add("answer");
      if (intent && intent.value !== known.intent) owned.add("intent");
      if (owned.has("answer") && answer.value!==current.answer) patch.answer = answer.value;
      if (intent && owned.has("intent") && intent.value!==current.intent) patch.intent = intent.value;
      const divergent = Object.keys(patch).some(
        (field) =>
          current[field] !== known[field] && current[field] !== patch[field],
      );
      const draft = {
        ...current,
        ...patch,
        assisted: assisted || current.assisted,
      };
      if (divergent) draft.conflictVersions = preserve(current, current);
      persist(draft);
      display(draft,true);
      if (divergent || legacyConflict) onConflict?.();
    } catch {
      onError();
    }
  };
  const refresh = (event) => {
    if (
      !key ||
      !readable ||
      (event && event.key !== key && event.key !== legacyKey)
    )
      return;
    try {
      // Do not replace an in-progress unsaved edit. The next local save will
      // merge it against the current storage record and preserve a conflict.
      if (
        answer.value !== known.answer ||
        (intent && intent.value !== known.intent)
      )
        return;
      const { draft, update, conflict } = read();
      const localConflict=(owned.has("answer")&&answer.value!==draft.answer)||
        (intent&&owned.has("intent")&&intent.value!==draft.intent);
      let result=draft;
      if(localConflict){
        const versions=preserve(draft,{answer:answer.value,intent:intent?.value??known.intent,assisted});
        if(versions!==draft.conflictVersions)result={...draft,conflictVersions:versions};
      }
      if(update||result!==draft)persist(result);
      display(result,true);
      if(conflict||localConflict&&result!==draft)onConflict?.();
    } catch {
      onError();
    }
  };
  const watch = (input, field) => {
    if (!input) return;
    input.addEventListener("focus", () => editing.add(field));
    input.addEventListener("blur", () => {
      editing.delete(field);
      // Nur ein unveraendertes Feld uebernimmt nach Fokusverlust den neuen Stand.
      if (!owned.has(field)) refresh();
    });
    input.addEventListener("input", () => {
      owned.add(field);
      save();
    });
  };
  watch(answer, "answer");
  watch(intent, "intent");
  window.addEventListener?.("storage", refresh);
  return {
    load(identity) {
      legacyKey =
        "automaticity:v2:" +
        language +
        ":grammar-draft:" +
        encodeURIComponent(identity);
      // encodeURIComponent never emits a literal colon, so this suffix
      // cannot collide with another question's original draft identity.
      key = legacyKey + ":merged";
      owned.clear();
      assisted = false;
      readable = true;
      known = empty();
      answer.value = "";
      if (intent) intent.value = "";
      try {
        const { draft, update, conflict } = read();
        if (update) persist(draft);
        display(draft);
        if (conflict) onConflict?.();
      } catch {
        readable = false;
        onError();
      }
    },
    get assisted() {
      return assisted;
    },
    markAssisted() {
      assisted = true;
      save();
    },
    save,
  };
};
