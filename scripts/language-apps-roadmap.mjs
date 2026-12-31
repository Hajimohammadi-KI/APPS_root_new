import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
// Local study receipts are bound to their exact scope, revision and evidence.
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const destinations = [
  "docs/language-apps-roadmap.html",
  "Apps/English/English-Automaticity/apps/web/public/roadmap.html",
  "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/roadmap.html",
];
const labels = {
  todo: "در انتظار",
  doing: "در حال انجام",
  tested: "آزمایش‌شده",
  published: "منتشرشده",
  blocked: "متوقف: نیاز به دسترسی",
};
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

const changeLabels = {
  published: "منتشر روی لینک اصلی",
  local: "فقط محلی؛ منتشر نشده",
  planned: "برنامه‌ریزی‌شده",
};

// Optional sections. Older JSON without these fields still renders.
function renderLocalLink(app) {
  if (!app.local) return "";
  return `<a dir="ltr" href="${escape(app.local.url)}">${escape(app.local.url)}</a><small>اجرای محلی: <bdi dir="ltr">${escape(app.local.start)}</bdi></small>`;
}

function renderInstall(data) {
  if (!data.install?.length) return "";
  return `<section class="block" aria-labelledby="install-title"><h2 id="install-title">نصب اپ‌ها</h2><p>${escape(data.installIntro ?? "")}</p><div class="grid">${data.install.map((entry) => `<article><h3>${escape(entry.device)}</h3><ol>${entry.steps.map((step) => `<li>${escape(step)}</li>`).join("")}</ol></article>`).join("")}</div></section>`;
}

const workApps = { both: "هر دو اپ", en: "انگلیسی", de: "آلمانی" };

function strategyItems(data) {
  const items = data.items
    .filter((item) => item.delivery)
    .sort((a, b) => a.delivery.order - b.delivery.order);
  for (const item of items) {
    for (const language of ["en", "de"]) {
      const state = item.delivery.apps?.[language];
      if (!state || !Object.hasOwn(labels, state.status))
        throw new Error(`Invalid delivery status ${item.id}/${language}`);
      if (
        state.status === "published" &&
        (!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(state.release ?? "") ||
          !Number.isFinite(Date.parse(state.verifiedAt ?? "")) ||
          !state.evidence?.trim())
      )
        throw new Error(
          `Published delivery ${item.id}/${language} requires release, verifiedAt and evidence`,
        );
    }
  }
  return items;
}

const deliveryLabel = (status) =>
  status === "tested" ? "آزمایش‌شدهٔ محلی" : labels[status];

function renderDelivery(language, state) {
  return `<section class="delivery-app" data-language="${language}" data-status="${escape(state.status)}"><div class="top"><h4>${workApps[language]}</h4><span class="status ${escape(state.status)}">${escape(deliveryLabel(state.status))}</span></div><p><strong>شواهد و وضعیت فعلی:</strong> ${escape(state.evidence ?? "هنوز ثبت نشده")}</p><p><strong>قدم بعدی:</strong> ${escape(state.next ?? "هنوز ثبت نشده")}</p><p class="muted">آخرین ثبت: <bdi>${escape(state.updated ?? "ثبت نشده")}</bdi> · نسخهٔ انتشار: <bdi>${escape(state.release ?? "ثبت نشده")}</bdi> · تأیید دامنهٔ اصلی: <bdi>${escape(state.verifiedAt ?? "ثبت نشده")}</bdi></p></section>`;
}

function renderStrategy(data) {
  const items = strategyItems(data);
  if (!items.length) return "";
  const strategy = data.work?.strategy ?? {};
  return `<section class="block strategy" aria-labelledby="strategy-title"><h2 id="strategy-title">مسیر اجرای استفادهٔ مستقل از گرامر</h2><p><strong>هدف:</strong> ${escape(strategy.goal ?? "")}</p><p>${escape(strategy.scope ?? "")}</p><p class="finding">${escape(strategy.statusPolicy ?? "")}</p><div class="grid">${[
    "en",
    "de",
  ]
    .map((language) => {
      const published = items.filter(
        (item) => item.delivery.apps[language].status === "published",
      ).length;
      return `<div class="progress"><progress value="${published}" max="${items.length}" aria-label="مرحله‌های منتشرشدهٔ ${workApps[language]}"></progress><span>${workApps[language]}: ${published} از ${items.length} مرحله منتشرشده</span></div>`;
    })
    .join("")}</div><ol class="strategy-list">${items
    .map((item) => {
      const stage = item.delivery;
      return `<li><article id="strategy-${escape(item.id)}"><span class="id"><bdi>${escape(item.id)}</bdi> · ${stage.workIds.map((id) => `<bdi>${escape(id)}</bdi>`).join("، ")}</span><h3>${escape(stage.order)}. ${escape(stage.title)}</h3><p>${escape(stage.outcome)}</p><details><summary>معیار پایان این مرحله</summary><ul>${stage.acceptance.map((criterion) => `<li>${escape(criterion)}</li>`).join("")}</ul></details><div class="delivery-apps">${["en", "de"].map((language) => renderDelivery(language, stage.apps[language])).join("")}</div></article></li>`;
    })
    .join("")}</ol></section>`;
}

function strategyMarkdown(data) {
  const items = strategyItems(data);
  if (!items.length) return [];
  const strategy = data.work?.strategy ?? {};
  return [
    "## مسیر اجرای استفادهٔ مستقل از گرامر",
    strategy.goal ?? "",
    strategy.scope ?? "",
    strategy.statusPolicy ?? "",
    ...items.flatMap((item) => [
      `### ${item.delivery.order}. ${item.id} — ${item.delivery.title}`,
      item.delivery.outcome,
      ...item.delivery.acceptance.map(
        (criterion) => `- معیار پایان: ${criterion}`,
      ),
      ...["en", "de"].map((language) => {
        const state = item.delivery.apps[language];
        return `- ${workApps[language]} [${deliveryLabel(state.status)}] — ${state.evidence ?? ""}؛ قدم بعدی: ${state.next ?? ""}؛ آخرین ثبت: ${state.updated ?? "ثبت نشده"}؛ نسخهٔ انتشار: ${state.release ?? "ثبت نشده"}؛ تأیید دامنهٔ اصلی: ${state.verifiedAt ?? "ثبت نشده"}`;
      }),
    ]),
  ];
}

function renderWork(data) {
  const batches = data.work?.batches;
  if (!batches?.length) return "";
  const all = batches.flatMap((batch) => batch.items);
  const done = all.filter((item) =>
    ["tested", "published"].includes(item.status),
  ).length;
  const published = all.filter((item) => item.status === "published").length;
  return `<section class="block" aria-labelledby="work-title"><h2 id="work-title">کارهای تغییر روی اپ‌ها</h2><p>${escape(data.work.intro ?? "")}</p><div class="progress"><progress value="${done}" max="${all.length}" aria-label="کارهای آزمایش‌شده یا منتشرشده"></progress><span>${done} از ${all.length} کار آزمایش شده؛ ${published} کار منتشر شده</span></div>${batches.map((batch) => `<h3>${escape(batch.title)}</h3><ul class="work">${batch.items.map((item) => `<li><div class="top"><span class="id"><bdi dir="ltr">${escape(item.id)}</bdi> · ${escape(workApps[item.app] ?? item.app)}${item.ref ? ` · <bdi dir="ltr">${escape(item.ref)}</bdi>` : ""}</span><span class="status ${escape(item.status)}">${escape(labels[item.status] ?? item.status)}</span></div><strong>${escape(item.title)}</strong><p>${escape(item.detail)}</p><small class="muted">${escape((item.topics ?? []).join("، "))}</small></li>`).join("")}</ul>`).join("")}</section>`;
}

function renderChanges(data) {
  if (!data.changes?.length) return "";
  return `<section class="block" aria-labelledby="changes-title"><h2 id="changes-title">آخرین تغییرات</h2><ol class="changes">${data.changes.map((change) => `<li><div class="top"><span class="id"><bdi>${escape(change.date)}</bdi>${change.ref ? ` · <bdi dir="ltr">${escape(change.ref)}</bdi>` : ""}</span><span class="status ${change.state === "published" ? "published" : change.state === "local" ? "tested" : ""}">${escape(changeLabels[change.state] ?? change.state)}</span></div><strong>${escape(change.title)}</strong><p>${escape(change.detail)}</p></li>`).join("")}</ol></section>`;
}

function renderJumpLinks(data) {
  const links = [
    data.items.some((item) => item.delivery) && [
      "strategy-title",
      "اجرای استراتژی و وضعیت دو اپ",
    ],
    data.install?.length && ["install-title", "نصب اپ‌ها"],
    data.work?.batches?.length && ["work-title", "کارهای تغییر"],
    data.changes?.length && ["changes-title", "آخرین تغییرات"],
    ["items-title", "مراحل اصلاح"],
    data.handoff && ["handoff-title", "ادامه در گفت‌وگوی جدید"],
  ].filter(Boolean);
  if (links.length < 2) return "";
  return `<nav class="jump" aria-label="پرش به بخش‌ها">${links.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav>`;
}

function renderHandoff(data) {
  if (!data.handoff) return "";
  const { prompt, next = [], notes = [] } = data.handoff;
  return `<section class="block handoff" aria-labelledby="handoff-title"><h2 id="handoff-title">ادامه در گفت‌وگوی جدید</h2><p>این متن را در گفت‌وگوی تازه بچسبانید تا کار از همین نقطه ادامه پیدا کند.</p><pre id="handoff-prompt" dir="auto">${escape(prompt)}</pre><button type="button" id="copy-handoff">کپی متن ادامه</button> <span id="copy-status" role="status"></span>${next.length ? `<h3>قدم‌های بعدی</h3><ol>${next.map((step) => `<li>${escape(step)}</li>`).join("")}</ol>` : ""}${notes.length ? `<h3>نکته‌های مهم</h3><ul>${notes.map((note) => `<li>${escape(note)}</li>`).join("")}</ul>` : ""}<script>document.getElementById("copy-handoff").addEventListener("click",async()=>{const s=document.getElementById("copy-status");try{await navigator.clipboard.writeText(document.getElementById("handoff-prompt").textContent);s.textContent="کپی شد."}catch{s.textContent="کپی خودکار ممکن نشد؛ متن را انتخاب و کپی کنید."}});</script></section>`;
}

const checklistText = {
  en: {
    title: "Release checklist",
    project: "English Automaticity & DeutschFlow",
    flag: "Free pilot",
    tools: {
      W26: [
        "Check pronunciation reviews locally",
        "Check consent, the original recording and two independent judgments. Save the private index without the voices. A calibrated warning still requires at least 200 eligible recordings from Persian-speaking learners in each language and a validated model.",
      ],
      W32: [
        "Review C1 and C2 guidance sentence by sentence",
        "Give two teachers the same 12 examples. Compare their judgments and review every flagged or disputed suggestion. Schedule separate writing checks 7 and 30 days after training. Real results are still pending.",
      ],
    },
    priorities: "This release",
    verified:
      "Checked items have been verified in production. Counts cover engineering tasks only.",
    grammar: "More accurate grammar feedback",
    grammarNote:
      "Check verb position in main clauses, questions and sentences with connectors. Compare obwohl with trotzdem and Only then with ordinary statements. Your draft stays intact.",
    coach: "Daily coach",
    coachNote:
      "Practise 10 sentence patterns, then look up connectors by name. Each exercise includes a Persian explanation and saves progress locally.",
    both: "Both apps",
    count: "published tasks",
    log: "All engineering tasks",
    research: "Further evaluation",
    pending: "Still open",
    gates:
      "A teacher still needs to review the content. Pronunciation feedback needs human ratings. Learning outcomes after 7 and 30 days are still unverified.",
    policy:
      "Existing access stays free. Support reports are saved locally. Payments and signed Windows updates are deferred.",
    state: {
      published: "Published",
      tested: "Tested locally",
      doing: "In progress",
      todo: "Pending",
      blocked: "Blocked",
    },
  },
  de: {
    title: "Checkliste zur Veröffentlichung",
    project: "English Automaticity & DeutschFlow",
    flag: "Kostenlose Pilotphase",
    tools: {
      W26: [
        "Aussprachegutachten lokal prüfen",
        "Einwilligung, Originalaufnahme und zwei unabhängige Urteile prüfen. Die private Liste enthält keine Tonaufnahmen. Für eine kalibrierte Warnung fehlen ein validiertes Modell und je Sprache mindestens 200 geeignete Aufnahmen von persischsprachigen Lernenden.",
      ],
      W32: [
        "Hinweise für C1 und C2 Satz für Satz prüfen",
        "Zwei Lehrkräfte prüfen dieselben 12 Beispiele. Alle beanstandeten oder strittigen Hinweise prüfen. Schreibproben 7 und 30 Tage nach dem Training planen. Echte Ergebnisse stehen noch aus.",
      ],
    },
    priorities: "Diese Version",
    verified:
      "Ein Haken bedeutet, dass die Änderung in der veröffentlichten App geprüft wurde. Die Zahlen beziehen sich nur auf technische Aufgaben.",
    grammar: "Präzisere Grammatikhinweise",
    grammarNote:
      "Die Verbstellung in Hauptsätzen, Nebensätzen und Fragen prüfen. Vergleiche obwohl mit trotzdem und Only then mit normalen Aussagesätzen. Dein Entwurf bleibt erhalten.",
    coach: "Tagescoach",
    coachNote:
      "10 Themen zum Satzbau üben und Konnektoren nachschlagen. Zu jeder Aufgabe gibt es eine persische Erklärung. Der Fortschritt wird lokal gespeichert.",
    both: "Beide Apps",
    count: "veröffentlichte Aufgaben",
    log: "Alle technischen Aufgaben",
    research: "Weitere Prüfungen",
    pending: "Noch offen",
    gates:
      "Die fachliche Inhaltsprüfung, menschliche Bewertungen der Aussprache sowie Lernnachweise nach 7 und 30 Tagen stehen noch aus.",
    policy:
      "Der bisherige Zugang bleibt kostenlos. Supportberichte werden lokal gespeichert. Zahlungen und signierte Windows-Updates sind zurückgestellt.",
    state: {
      published: "Veröffentlicht",
      tested: "Lokal geprüft",
      doing: "In Arbeit",
      todo: "Ausstehend",
      blocked: "Blockiert",
    },
  },
};
function checklistEntries(data) {
  return data.work.batches.flatMap((b) => b.items);
}
function labeledGoals(data) {
  return data.items
    .filter((item) => item.label && /^R(?:9[6-9]|10[01])$/.test(item.id))
    .reverse();
}
function bookIcon(data) {
  return data.items.find(
    (item) => item.id === "R86" && item.label && item.description,
  );
}
function currentStatus(data, id) {
  const change = data.changes?.find((change) => change.ref === data.release);
  const status =
    (id === "R86"
      ? bookIcon(data)
      : checklistEntries(data).find((w) => w.id === id)
    )?.status ?? "todo";
  if (id !== "R86" && bookIcon(data)) return status;
  if (status === "published" && change?.state !== "published")
    return change?.state === "local" ? "tested" : "todo";
  return status;
}
function toolStatus(data, id) {
  const item = checklistEntries(data).find((w) => w.id === id)?.implementation;
  if (!item) return null;
  if (
    item.status === "published" &&
    !data.changes?.some(
      (c) => c.ref === item.release && c.state === "published",
    )
  )
    return "tested";
  return item.status;
}
function coachCriteria(data) {
  const rows =
    checklistEntries(data).find((w) => w.id === "W04")?.coachChecks ?? [];
  return rows.map((row, i) => ({
    ...row,
    index: i + 1,
    status:
      row.status === "published" &&
      !data.changes.some(
        (c) => c.ref === row.release && c.state === "published",
      )
        ? "tested"
        : row.status,
  }));
}
function checklistMarkup(data, lang) {
  const t = checklistText[lang],
    items = checklistEntries(data);
  const published = items.filter((w) => w.status === "published").length;
  const appName = (app) =>
    app === "de"
      ? "DeutschFlow"
      : app === "en"
        ? "English Automaticity"
        : t.both;
  const check = (name, status) =>
    `<input type="checkbox" aria-label="${escape(name)}"${status === "published" ? " checked" : ""} disabled>`;
  const state = (status) =>
    `<span class="cl-state" data-state="${escape(status)}">${escape(t.state[status] ?? t.state.todo)}</span>`;
  function row(w) {
    const title = w.label?.[lang] ?? w.title;
    return `<li class="cl-row" data-work="${escape(w.id)}">${check(title, w.status)}<div><small>${escape(w.id)} · ${escape(appName(w.app))}</small>${escape(title)}</div>${state(w.status)}</li>`;
  }
  function priority(id, title, note, links = false) {
    const status = currentStatus(data, id);
    const linksHTML =
      links && status === "published"
        ? `<div class="cl-links">${data.apps.map((app) => `<a href="${escape(app.url)}coach">${escape(app.name)} ↗</a>`).join("")}</div>`
        : "";
    return `<li class="cl-row cl-highlight">${check(title, status)}<div><h3>${escape(title)}</h3><p>${escape(note)}</p>${linksHTML}</div>${state(status)}</li>`;
  }
  function implementation(id) {
    const status = toolStatus(data, id);
    if (!status) return "";
    const [label, note] = t.tools[id];
    // Only link released tools. An owner should not have to search the entire
    // Studio to find a recording form, teacher packet, or the follow-up planner.
    const destinations =
      id === "W26"
        ? [["review-speech", ""]]
        : [
            ["review-writing", "C1 / C2"],
            ["review-days", lang === "de" ? "Tag 7 und 30" : "Days 7 and 30"],
          ];
    const urls =
      status === "published"
        ? `<div class="cl-links">${destinations.flatMap(([hash, caption]) => data.apps.map((app) => `<a href="${escape(app.url)}studio#${hash}">${escape(app.name)}${caption ? " · " + caption : ""} ↗</a>`)).join("")}</div>`
        : "";
    return `<li class="cl-row cl-proof" data-implementation="${id}">${check(label, status)}<div><small>${id} · ${t.both}</small><h3>${escape(label)}</h3><p>${escape(note)}</p>${urls}</div>${state(status)}</li>`;
  }
  // Personal prompts can ship even while teacher validation remains open.
  function personalTool() {
    const progress = items.find((w) => w.id === "W32")?.personalCoach;
    if (!progress) return "";
    const live =
      progress.status === "published" &&
      data.changes.some(
        (c) => c.ref === progress.release && c.state === "published",
      );
    const status = live
      ? "published"
      : progress.status === "published"
        ? "tested"
        : progress.status;
    const title =
      lang === "en"
        ? "Personal checks in the 45-minute coach"
        : "Persönliche Checks im 45-Minuten-Coach";
    const note =
      lang === "en"
        ? "Two short writing prompts before and after practice, then on days 7 and 30. Personal results are saved separately from teacher reviews."
        : "Zwei kurze Schreibaufgaben vor und nach dem Üben sowie nach 7 und 30 Tagen. Persönliche Ergebnisse und Gutachten bleiben getrennt.";
    const links = live
      ? `<div class="cl-links">${data.apps.map((app) => `<a href="${escape(app.url)}coach#personal-check">${escape(app.name)} ↗</a>`).join("")}</div>`
      : "";
    return `<li class="cl-row cl-proof" data-personal-tool="W32">${check(title, status)}<div><small>W32 · ${t.both}</small><h3>${title}</h3><p>${note}</p>${links}</div>${state(status)}</li>`;
  }
  const batches = data.work.batches
    .map(
      (b) =>
        `<details class="cl-group"${b.items.some((i) => i.status !== "published") ? " open" : ""}><summary>${escape(b.label?.[lang] ?? b.title)} <span>${b.items.filter((i) => i.status === "published").length} / ${b.items.length}</span></summary><ul>${b.items.map(row).join("")}</ul></details>`,
    )
    .join("");
  const criteria = coachCriteria(data);
  const coachSection = criteria.length
    ? `<h2>${t.coach} · ${criteria.filter((c) => c.status === "published").length} / ${criteria.length}</h2><ul class="cl-group">${criteria.map((c) => `<li class="cl-row" data-coach-check="${c.index}">${check(c[lang], c.status)}<div><small>W04 · ${c.index}</small>${escape(c[lang])}</div>${state(c.status)}</li>`).join("")}</ul>`
    : "";
  const goals = labeledGoals(data);
  const icon = bookIcon(data);
  return `<section class="cl" lang="${lang}" id="checklist-${lang}" aria-labelledby="cl-title-${lang}">
 <div class="cl-cover"><div class="cl-key">${escape(t.project)}</div>
 <h1 id="cl-title-${lang}">${t.title}</h1>
 <div class="cl-release">${t.flag} · ${escape(data.release)} · <time>${escape(data.updated)}</time></div>
 <div class="cl-meter"><strong>${published} / ${items.length}</strong> ${t.count}</div>
 <progress value="${published}" max="${items.length}" aria-label="${t.count}"></progress><p>${t.verified}</p></div>
 ${coachSection}
 <h2>${t.priorities}</h2><ul class="cl-lead">${personalTool()}${implementation("W26")}${implementation("W32")}${priority("W29", t.grammar, t.grammarNote)}${priority("W04", t.coach, t.coachNote, true)}${icon ? priority("R86", icon.label[lang], icon.description[lang]) : ""}</ul>
 <aside class="cl-note"><h3>${t.pending}</h3><p>${t.gates}</p><p>${t.policy}</p></aside>
 <h2>${t.log}</h2>${batches}
 ${goals.length ? `<h2>${t.research}</h2><ul class="cl-group">${goals.map(row).join("")}</ul>` : ""}</section>`;
}
function checklistMarkdown(data) {
  if (!data.work?.batches?.length) return [];
  const line = (w) =>
    `- [${w.status === "published" ? "x" : " "}] ${w.id} · ${w.label?.en ?? w.title} / ${w.label?.de ?? w.title}`;
  return [
    "# Release checklist / Checkliste zur Veröffentlichung",
    `${data.release} · ${data.updated}`,
    ...coachCriteria(data).map(
      (c) =>
        `- [${c.status === "published" ? "x" : " "}] W04 · ${c.index}. ${c.en} / ${c.de}`,
    ),
    ...["W26", "W32"]
      .filter((id) => toolStatus(data, id))
      .map(
        (id) =>
          "- [" +
          (toolStatus(data, id) === "published" ? "x" : " ") +
          "] " +
          checklistText.en.tools[id][0] +
          " / " +
          checklistText.de.tools[id][0],
      ),
    [
      ["W29", "grammar"],
      ["W04", "coach"],
    ]
      .map(
        ([id, key]) =>
          `- [${currentStatus(data, id) === "published" ? "x" : " "}] ${checklistText.en[key]} / ${checklistText.de[key]}`,
      )
      .join("\n"),
    ...(bookIcon(data) ? [line(bookIcon(data))] : []),
    ...data.work.batches.flatMap((b) => [
      `## ${b.label?.en ?? b.title} / ${b.label?.de ?? b.title}`,
      b.items.map(line).join("\n"),
    ]),
    "## Further evaluation / Weitere Prüfungen",
    labeledGoals(data).map(line).join("\n"),
    "---",
  ];
}
const checklistStyle = `.qa-jump,.qa-sites a{display:inline-block;background:#e3f3eb;padding:10px 14px;border-radius:12px;margin:0 10px 12px 0;color:#075147}.qa{padding:18px;background:white;border:1px solid #c4d6ce;border-radius:16px;margin:20px auto}.qa summary{cursor:pointer;min-height:46px;color:#174e4c;padding:10px 0;border-top:1px solid #dce5e1}.qa li{list-style:none;margin:8px 0}.qa ul{padding:0 8px}.qa input{accent-color:#05604e;opacity:1}body{background:#f5f6f2}
/* Keep open explanations visible in the private checklist as well. */
.qa .open-reason{display:block;color:#a51c2d;font-size:14px;line-height:1.9}
.cl,.cl-switch{font-family:system-ui,"Segoe UI",sans-serif;line-height:1.55;color:#163742}
.cl{display:none}
#list-en:checked ~ #checklist-en,#list-de:checked ~ #checklist-de{display:block}
.cl-radio{position:absolute;width:1px;height:1px;opacity:0}
.cl-switch{display:inline-flex;align-items:center;margin:0 6px 16px 0;padding:9px 18px;font-size:15px;font-weight:650;min-height:44px;background:white;border-radius:28px;border:1px solid #bacbc9;cursor:pointer}
.cl-radio:checked+.cl-switch{background:#006b5d;border-color:#006b5d;color:white}
.cl-radio:focus-visible+.cl-switch{outline:3px solid #7247b3;outline-offset:3px}
.cl-cover{padding:clamp(20px,4vw,36px);border-radius:20px;background:#103643;color:#fafaf5}
.cl-key{color:#8de1ca;font-size:14px;letter-spacing:.04em;font-weight:650}
.cl h1{font-size:clamp(25px,4vw,42px);line-height:1.2;letter-spacing:-.03em;margin:10px 0 14px;hyphens:auto}
.cl-release{font-size:15px;color:#dcf1ed}.cl-release time{white-space:nowrap}
.cl-meter{margin-top:24px;font-size:15px}.cl-meter strong{font-size:21px;margin-right:6px}
.cl progress{display:block;accent-color:#70d7b6;width:100%;height:10px;margin:9px 0 10px;border:0;border-radius:12px;overflow:hidden;background:#365b66}
.cl progress::-webkit-progress-bar{background:#365b66}.cl progress::-webkit-progress-value{background:#70d7b6}
.cl p{font-size:15px;margin:6px 0 0;max-width:83ch;color:#475c65}.cl-cover p{color:#d2e8e4;font-size:14px}
.cl h2{margin:28px 0 12px;font-size:22px;letter-spacing:-.02em}
.cl ul{list-style:none;padding:0;margin:0}
.cl-group,.cl-lead{background:#fff;border:1px solid #d5dfdf;border-radius:16px;margin-bottom:12px;overflow:hidden}
.cl-group summary{padding:16px 20px;font-weight:670;min-height:52px}
.cl-group summary:focus-visible{outline-offset:-4px}
.cl-group summary span{float:right;padding-left:8px;font-variant-numeric:tabular-nums;color:#09695e}
.cl-row{display:grid;align-items:center;grid-template-columns:24px 1fr auto;gap:12px;margin:0;padding:14px 20px;border-top:1px solid #e4e9e9}
.cl-row small{display:block;color:#546873;font-size:13px;font-weight:500;letter-spacing:.02em;margin-bottom:2px}
.cl-row input{width:21px;height:21px;margin:2px 0;appearance:none;border:2px solid #849698;border-radius:5px;align-self:start;opacity:1}
.cl-row input:checked{background:#007263;border-color:#007263}
.cl-row input:checked:after{display:block;content:"";height:10px;width:5px;margin:1px auto;border:solid white;border-width:0 2px 2px 0;transform:rotate(45deg)}
.cl-highlight{padding-block:22px;align-items:start}.cl-highlight:first-child{border-top:none}
.cl-state{border-radius:25px;padding:4px 11px;font-size:13px;font-weight:600;background:#fbefd8;color:#754407}
.cl-state[data-state=published]{color:#056052;background:#e0f4eb}
.cl-state[data-state=tested]{color:#224e88;background:#e7f0ff}
.cl-note{margin-top:16px;border-left:4px solid #d19b35;background:#fff9ed;padding:18px 22px;border-radius:0 12px 12px 0}
.cl-links{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:8px}
.cl-links a{display:inline-flex;align-items:center;min-height:44px;color:#006658;font-weight:650;font-size:15px}
.cl-archive{margin-top:24px;border-top:1px solid #c9d6d6;padding-top:12px}
.cl-archive>summary{font-weight:bold}
@media(max-width:600px){.cl-row{grid-template-columns:22px minmax(0,1fr);gap:8px 10px;padding:16px 14px}.cl-state{grid-column:2;justify-self:start}.cl h3{line-height:1.3}.cl-group summary{padding:14px}.cl-note{padding:15px}.cl-group summary span{float:none;white-space:nowrap}.cl-cover{padding:18px}}
@media(forced-colors:active){.cl-row input{appearance:auto}}
@media print{.cl-radio,.cl-switch,.cl-archive:not([open]){display:none}.cl-row,.cl-cover,.cl-note{break-inside:avoid}.cl{print-color-adjust:exact}}
`;
function languageOptions(locale) {
  return [
    ["en", "English"],
    ["de", "Deutsch"],
  ]
    .map(
      ([id, name]) =>
        `<input class="cl-radio" type="radio" name="checklist-language" id="list-${id}"${locale === id ? " checked" : ""}><label class="cl-switch" lang="${id}" for="list-${id}">${name}</label>`,
    )
    .join("");
}

// Attach the review to existing W/R entries. Each release owns its evidence,
// so a later publication cannot turn an older, unverified claim into a tick.
function reviewAreas(data) {
  const sources = [
    ...data.items,
    ...(data.work?.batches ?? []).flatMap((b) => b.items),
  ];
  const areas = sources
    .filter((x) => x.review)
    .sort((a, b) => a.review.order - b.review.order);
  const known = new Set(sources.map((x) => x.id));
  const results = new Map(areas.map((x) => [x.id, []]));
  const anchors = new Set();
  // A local revision can ship later as part of a named, combined web build.
  // Never infer its publication from whichever release happens to be latest.
  const releases = new Map((data.changes ?? []).map((c) => [c.ref, c]));
  for (const { id, review: r } of areas) {
    if (
      // Order is localized as a number before it appears in the link list.
      // A quality goal must never replace a measured result or the original estimate.
      (r.target !== undefined && (r.target !== 10 || !r.criteria?.trim())) ||
      !Number.isSafeInteger(r.order) ||
      r.order < 1 ||
      !/^[a-z][a-z-]+$/.test(r.anchor) ||
      anchors.has(r.anchor) ||
      !r.related.every((k) => known.has(k))
    )
      throw Error("Invalid review mapping " + id);
    anchors.add(r.anchor);
  }
  for (const entry of data.changes ?? []) {
    for (const p of entry.proofs ?? []) {
      if (
        !results.has(p.area) ||
        !p.fix?.trim() ||
        !p.proof?.trim() ||
        !/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(entry.ref)
      )
        throw Error("Incomplete proof in " + entry.ref);
      // Private reviews and desktop installers cannot be verified by a web
      // deployment, even if a pair of dates is accidentally copied to them.
      if (p.scope !== undefined && !["private", "desktop"].includes(p.scope))
        throw Error("Unknown proof scope in " + entry.ref);
      const outsideWeb = p.scope !== undefined;
      const release = releases.get(p.verified?.release ?? entry.ref);
      if (!release || release.date < entry.date)
        throw Error("Invalid verification release in " + entry.ref);
      const local = outsideWeb || release.state === "local";
      // Both dates must be valid for the build that learners actually tested.
      const languages = ["de", "en"];
      const dates = languages.map((lang) => p.verified?.[lang]);
      const valid = (day, since = release.date) =>
        typeof day === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(day) &&
        day >= since &&
        day <= data.updated &&
        Number.isFinite(Date.parse(day)) &&
        new Date(day).toISOString().slice(0, 10) === day;
      // A desktop cycle or an internal study ends only with its own local
      // receipt. An accidental web date, a stale task or a copied report
      // cannot close it. The digest checks consistency, not reviewer identity.
      const check = p.localCheck;
      const checkedLocally =
        outsideWeb &&
        check?.result === "passed" &&
        valid(check.en, entry.date) &&
        valid(check.de, entry.date) &&
        typeof check.evidence === "string" &&
        check.evidence.trim().length > 0 &&
        check.digest ===
          createHash("sha256")
            .update(
              JSON.stringify([
                entry.ref,
                p.area,
                p.scope,
                p.fix,
                p.proof,
                check.en,
                check.de,
                check.evidence,
              ]),
            )
            .digest("hex");
      const missing = languages.filter((_, i) => !valid(dates[i]));
      const done =
        !outsideWeb && release.state === "published" && !missing.length;
      const missingApps = missing
        .map((l) => (l === "en" ? "انگلیسی" : "آلمانی"))
        .join(" و ");
      results.get(p.area).push({
        // Keep the original revision in the archive and show the checked
        // version to learners only once both canonical checks succeeded.
        ref: done ? release.ref : entry.ref,
        done,
        local,
        outsideWeb,
        // The learner projection may show the date and public scope only.
        localDate: checkedLocally ? [check.en, check.de].sort()[1] : null,
        reason: done
          ? ""
          : outsideWeb
            ? p.openReason || "این بخش در نسخهٔ وب ارائه نمی‌شود."
            : local
              ? p.openReason ||
                "این تغییر فعلاً محلی است و در هر دو نسخهٔ عمومی بررسی نشده است."
              : release.state === "published"
                ? `تأیید نسخهٔ عمومی ${missingApps} هنوز ثبت نشده است.`
                : "پیاده‌سازی و بررسی این تغییر در هر دو برنامه هنوز کامل نشده است.",
        when: done ? dates.sort()[1] : null,
        fix: p.fix,
        // A combined release can report a fresh, public check without
        // relabelling older measurements from the original local revision.
        proof: done ? p.verified.summary?.trim() || p.proof : "",
      });
    }
  }
  return areas.map(({ id, review }) => ({
    id,
    ...review,
    results: results.get(id),
  }));
}
const faCount = (n) => n.toLocaleString("fa-IR");
// Older files store gaps as strings. Match the explanation to the exact text
// so that moving or deleting another row cannot attach the wrong reason.
const gapReason = (area, gap) =>
  area.gapReasons?.[gap] ??
  "نتیجهٔ این بررسی برای هر دو برنامه هنوز ثبت نشده است.";
// Requests are public-safe copy attached only to a current gap. Never use
// private evidence as a fallback or show a request on a local-only proof.
const ownerRequest = (area, gap) => area.ownerRequests?.[gap]?.trim() || "";
// Give the offline owner log a stable, legible cross-reference in both apps.
// Keep it out of the reviewer forms and escape all other text as usual.
const requestHtml = (request) =>
  escape(request).replace(
    /^\[([RW]\d+-[1-9]\d*)\]/,
    '<bdi dir="ltr">[$1]</bdi>',
  );
const reasonHtml = (reason, request = "") =>
  `<span class="open-reason" lang="fa" dir="rtl"><strong>چرا باز است؟</strong> ${escape(reason)}${request ? `<span class="owner-request"><strong>مسئول و مدرک لازم برای ثبت</strong> ${requestHtml(request)}</span>` : ""}</span>`;
const reviewPriority = (n) =>
  n <= 3 ? "اولویت اول" : n <= 7 ? "اولویت دوم" : "پیش از عرضه";
const reviewLinks = {
  install: ["/#install", "راهنمای نصب روی این دستگاه"],
  ease: ["/", "صفحهٔ شروع"],
  coach: ["/coach#personal-check", "آزمون شخصی مربی"],
  adapt: ["/coach", "مربی روزانه"],
  retention: ["/coach#personal-check", "پیگیری روزهای ۷ و ۳۰"],
  speech: ["/studio#review-speech", "فرم بازبینی تلفظ"],
  pilot: ["/support#local-report", "گزارش پشتیبانی"],
};
function reviewMarkdown(data) {
  const areas = reviewAreas(data);
  if (!areas.length) return [];
  return [
    "## معیارهای نقد و نتیجهٔ اصلاحات",
    "نمره‌های اولیه از ۱۰، برآورد کیفی پیش از این اصلاحات هستند. تیک‌ها فقط به تغییرات تأییدشدهٔ هر دو برنامه تعلق دارند.",
    ...areas.flatMap((a) => [
      `### ${a.order}. ${a.label} · ${a.score}/10 · ${a.id}`,
      a.issue,
      // Local completion is distinct from a website tick in print too.
      ...a.results.map((p) =>
        p.localDate
          ? `- تکمیل محلی · ${p.localDate} · ${p.fix} (${p.ref}) · ${p.reason}`
          : `- [${p.done ? "x" : " "}] ${p.fix} (${p.ref}) ${p.done ? p.when + " · " + p.proof : "چرا باز است؟ " + p.reason}`,
      ),
      ...(a.target ? ["هدف ۱۰ از ۱۰ · " + a.criteria] : []),
      // Keep the text export usable without a color display.
      ...a.gaps.map(
        (g) =>
          "- [ ] " +
          g +
          " — چرا باز است؟ " +
          gapReason(a, g) +
          (ownerRequest(a, g)
            ? // Use the same offline field label in the text export.
              " — مسئول و مدرک لازم برای ثبت " + ownerRequest(a, g)
            : ""),
      ),
    ]),
  ];
}
// Private scores stay with the developer checklist. Public output below has a
// separate allow-list and cannot serialize a handoff, learner profile or staff URL.
function privateReview(data) {
  const areas = reviewAreas(data);
  if (!areas.length) return "";
  return `<section class="qa" id="quality" lang="fa" dir="rtl"><h2>ده معیار نقد و نتیجهٔ اصلاحات</h2>
 <p>این نمره‌ها برآورد اولیه از ۱۰ هستند. با انتشار قابلیت‌ها نمرهٔ جدیدی محاسبه نمی‌شود. تیک فقط برای اصلاحی است که در هر دو برنامه بررسی شده است.</p>
 <p class="qa-sites">${["de", "en"].map((l) => `<a href="${l === "de" ? "https://deutsch-automaticity-learn.vercel.app/" : "https://english-automaticity-learn.vercel.app/"}improvements.html">نمای عمومی ${l === "de" ? "آلمانی" : "انگلیسی"}</a>`).join(" ")}</p>
 ${areas
   .map(
     (
       a,
     ) => `<details data-score="${escape(a.score)}"><summary>${escape(a.label)} · <bdi dir="ltr">${escape(a.score)}/10</bdi> · ${faCount(a.results.filter((x) => x.done).length)} تأییدشده · ${faCount(a.gaps.length + a.results.filter((x) => !x.done && !x.localDate).length)} باز</summary>
 ${a.target ? `<p>هدف ۱۰ از ۱۰ · ${escape(a.criteria)}</p>` : ""}
 <p>${escape(a.issue)}</p><p><bdi dir="ltr">${[a.id, ...a.related].map(escape).join(" · ")}</bdi></p>
 <ul>${a.results
   .map((p) =>
     p.localDate
       ? `<li><strong>تکمیل محلی · <bdi dir="ltr">${escape(p.localDate)}</bdi></strong> · ${escape(p.fix)} <bdi>${escape(p.ref)}</bdi> · ${escape(p.reason)}</li>`
       : `<li><input type="checkbox" disabled aria-label="${escape(p.fix)}" ${p.done ? "checked" : ""}> ${escape(p.fix)} <bdi>${escape(p.ref)}</bdi> · ${p.done ? escape(p.when) + " · " + escape(p.proof) : reasonHtml(p.reason)}</li>`,
   )
   .join("")}
 ${a.gaps.map((g) => `<li><input type="checkbox" disabled aria-label="${escape(g)}"> ${escape(g)} ${reasonHtml(gapReason(a, g), ownerRequest(a, g))}</li>`).join("")}</ul></details>`,
   )
   .join("")}</section>`;
}
// A local-only tool is not waiting to go live. Use the same distinction
// in the filter and the heading, including when both kinds share a section.
function localTitle(rows) {
  if (rows.every((p) => p.outsideWeb)) return "خارج از نسخهٔ وب";
  if (rows.some((p) => p.outsideWeb)) return "تغییرهای محلی";
  return "در انتظار انتشار";
}
function publicArea(a, lang) {
  const link = reviewLinks[a.anchor];
  const marked = a.results.filter((p) => p.done);
  // Finished local work stays visible without a checkmark or a public claim.
  const completedLocal = a.results.filter((p) => p.localDate);
  const pending = a.results.filter((p) => !p.done && !p.localDate);
  // Keep the reason beside its task at desktop widths and directly below it
  // on a phone. Local evidence and staff notes are never included in the HTML.
  // Show the local version as an unconfirmed change. Its verification
  // notes are still restricted to the staff archive until both checks pass.
  const entry = (
    text,
    proof = null,
    reason = "",
    request = "",
    local = false,
  ) =>
    `<li data-done="${!!proof}"${!proof && request ? ' data-owner-request="true"' : ""}${!proof && local ? ' data-local-change="true"' : ""}><span class="mark" aria-hidden="true">${proof ? "✓" : ""}</span><div><span class="sr">${proof ? "تأییدشده" : local ? "تغییر محلی" : "باز"} </span>${escape(text)}
 ${proof ? `<small>بررسی هر دو برنامه · <bdi dir="ltr">${escape(proof.when)}</bdi> · نسخهٔ <bdi dir="ltr">${escape(proof.ref)}</bdi></small><p class="proof">${escape(proof.proof)}</p>` : ""}</div>${proof ? "" : reasonHtml(reason, request)}</li>`;
  // Empty sections must leave no whitespace-only markers when a category closes.
  const remaining = pending.length + a.gaps.length;
  // Filter counts must describe the rows on screen, even for mixed sections.
  const requests = a.gaps.filter((g) => ownerRequest(a, g)).length;
  const local = pending.filter((p) => p.local);
  return `<article id="${a.anchor}" data-area="${escape(a.id)}" tabindex="-1">
 <header><span class="number">${faCount(a.order)}</span><div><h2>${escape(a.label)}</h2><span class="kicker" dir="ltr" lang="${lang}">${escape(a[lang] ?? a.label)}</span></div>
 <span class="priority">${reviewPriority(a.order)}</span></header>
 <p class="issue">${escape(a.issue)}</p>
 ${a.target ? `<p data-goal="10"><strong>هدف ۱۰ از ۱۰</strong> · ${escape(a.criteria)}</p>` : ""}
${marked.length ? `<section class="delivered"><h3>اصلاحات تأییدشده <span>${faCount(marked.length)}</span></h3><ul>${marked.map((p) => entry(p.fix, p)).join("")}</ul></section>` : ""}
${completedLocal.length ? `<section class="completed-local"><h3>تکمیل محلی <span>${faCount(completedLocal.length)}</span></h3><ul>${completedLocal.map((p) => `<li data-local-check="true" data-local-change="true"><div>${escape(p.fix)}<small>بررسی محلی هر دو برنامه · <bdi dir="ltr">${escape(p.localDate)}</bdi></small></div><span class="scope-note"><strong>محدودهٔ بررسی</strong> ${escape(p.reason)}</span></li>`).join("")}</ul></section>` : ""}
${remaining ? `<section class="pending"><h3 class="pending-title">کارهای باز <span>${faCount(remaining)}</span></h3>${requests ? `<h3 class="owner-title">نیاز به شما <span>${faCount(requests)}</span></h3>` : ""}${local.length ? `<h3 class="local-title">${localTitle(local)} <span>${faCount(local.length)}</span></h3>` : ""}<ul>${pending.map((p) => entry(p.fix, null, p.reason, "", p.local)).join("")}${a.gaps.map((g) => entry(g, null, gapReason(a, g), ownerRequest(a, g))).join("")}</ul></section>` : ""}
 <footer>${link ? `<a href="${link[0]}">${link[1]} <span aria-hidden="true">←</span></a>` : ""}<a href="#overview">فهرست معیارها ↑</a></footer>
 </article>`;
}

// Preserve the scope of earlier work. A language-specific change belongs only
// to that app and doesn't add to the count of verified cross-app fixes.
function publicReferences(data) {
  const entries = [
    ...(data.work?.batches ?? []).flatMap((b) => b.items),
    ...data.items,
  ].filter((e) => e.publicLabel);
  if (!entries.length) return "";
  const groups = [
    ["W", "تمرین و ارزیابی"],
    ["R", "سابقهٔ بهبود برنامه‌ها"],
  ];
  return `<aside class="refs" id="references"><h2>چک‌لیست‌های مرتبط</h2><p>این شناسه‌ها به سوابق قبلی برمی‌گردند. تعدادشان در آمار بالای صفحه جمع نشده است.</p>
 ${groups
   .map(([prefix, title]) => {
     const rows = entries
       .filter((e) => e.id.startsWith(prefix))
       .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
     const total = rows.length;
     const shipped = rows.filter((e) => e.status === "published").length;
     return `<details><summary>${title} · ${faCount(shipped)} از ${faCount(total)} منتشر شده</summary>
 <ul>${rows
   .map((e) => {
     const scope =
       e.app === "en"
         ? "انگلیسی"
         : e.app === "de"
           ? "آلمانی"
           : e.app === "both"
             ? "هر دو"
             : "";
     const title = scope ? e.publicLabel + " (" + scope + ")" : e.publicLabel;
     // Public reference summaries are separately authored. Never fall back
     // to private findings or handoff notes when a legacy row has no reason.
     const explanation =
       e.status === "published"
         ? ""
         : reasonHtml(
             e.publicReason || "تکمیل و تأیید این مورد هنوز ثبت نشده است.",
           );
     return `<li data-ref="${escape(e.id)}" data-status="${escape(e.status)}"><bdi>${escape(e.id)}</bdi><span>${escape(title)}${explanation}</span><b>${e.status === "published" ? "✓ " : ""}${escape(labels[e.status] ?? labels.todo)}</b></li>`;
   })
   .join("")}</ul></details>`;
   })
   .join("")}</aside>`;
}
function learnerReview(data, lang) {
  const areas = reviewAreas(data);
  const confirmed = areas
    .flatMap((a) => a.results)
    .filter((p) => p.done).length;
  const open = areas.reduce(
    (n, a) =>
      n +
      a.gaps.length +
      a.results.filter((p) => !p.done && !p.localDate).length,
    0,
  );
  // Count each local proof once. Intentional exclusions are not web blockers.
  const localRows = areas.flatMap((a) => a.results).filter((p) => p.local);
  // Do not inflate pending web work with verified local-only results.
  const completedLocal = localRows.filter((p) => p.localDate).length;
  const outsideWeb = localRows.filter(
    (p) => p.outsideWeb && !p.localDate,
  ).length;
  const local = localRows.length - outsideWeb - completedLocal;
  // Derive the number from active requests rather than hardcoding a total.
  const requests = areas.reduce(
    (n, a) => n + a.gaps.filter((g) => ownerRequest(a, g)).length,
    0,
  );
  // Recalculate all parts of the open total, even if a future
  // publication has reached just one language or a gap has no owner action.
  const waiting = open - requests - local - outsideWeb;
  const parts = [
    local &&
      `${faCount(local)} تغییر محلی منتظر انتشار و بررسی در هر دو سایت است.`,
    outsideWeb && `${faCount(outsideWeb)} مورد خارج از نسخهٔ وب است.`,
    requests && `${faCount(requests)} مورد به کمک شما نیاز دارد.`,
    completedLocal &&
      "بررسی‌های محلی تمام شده‌اند و در شمار انتشار وب نیامده‌اند.",
    waiting && `${faCount(waiting)} مورد هنوز در دست بررسی است.`,
  ].filter(Boolean);
  const de = lang === "de";
  const title = de ? "DeutschFlow" : "English Automaticity";
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>رودمپ اصلاحات · ${title}</title><style>${reviewCSS}</style></head>
 <body><main id="overview">
 <nav><a href="/"><span aria-hidden="true">→</span> بازگشت به برنامه</a><bdi class="brand" dir="ltr">${title}</bdi></nav>
 <div class="top"><div class="edition"><span>پایلوت رایگان</span><bdi dir="ltr">${escape(data.updated)} · v${escape(data.release)}</bdi></div>
 <h1>رودمپ اصلاحات</h1>
 <p>هر تیک یعنی اصلاح را در هر دو سایت انگلیسی و آلمانی بررسی کرده‌ایم.</p>
 <div class="counts"><span><strong>${faCount(confirmed)}</strong> اصلاح تأییدشده</span><span><strong>${faCount(open)}</strong> کار باز</span>${completedLocal ? `<span><strong>${faCount(completedLocal)}</strong> تکمیل محلی</span>` : ""}</div>
 ${parts.length ? `<p class="breakdown">${parts.join(" ")}</p>` : ""}</div>
 <details class="index"><summary>رفتن به یکی از ${faCount(areas.length)} معیار</summary><div>${areas.map((a) => `<a href="#${a.anchor}">${faCount(a.order)}. ${escape(a.label)}</a>`).join("")}<a href="#references">همهٔ شناسه‌ها و سوابق</a></div></details>
 <div class="board">
 ${[
   ["all", "همه"],
   ["open", "کارهای باز"],
   ...(requests ? [["owner", `نیاز به شما (${faCount(requests)})`]] : []),
   ...(localRows.length
     ? [["local", `${localTitle(localRows)} (${faCount(localRows.length)})`]]
     : []),
   ["done", "اصلاح‌شده‌ها"],
 ]
   .map(
     ([key, title]) =>
       `<input class="sr" type="radio" name="show" id="show-${key}" ${key === "all" ? "checked" : ""}><label for="show-${key}">${title}</label>`,
   )
   .join("")}
 ${areas.map((a) => publicArea(a, lang)).join("")}</div>
 ${publicReferences(data)}
 <p class="note">تعداد تیک‌ها درصد آمادگی برای فروش یا میزان پیشرفت زبان‌آموز نیست. در حالت آفلاین، آخرین نسخهٔ ذخیره‌شده را می‌بینید.</p>
 </main></body></html>`;
}

const reviewCSS = `*{box-sizing:border-box}html{scroll-padding-top:12px}body{margin:0;background:#f3f6f2;color:#193746;font:16px/1.9 Tahoma,Arial,sans-serif;overflow-wrap:anywhere}
main{width:min(100%,850px);margin:auto;padding:12px clamp(12px,3vw,26px) 36px}
a{color:#006457;text-decoration-thickness:1px;text-underline-offset:4px;display:inline-flex;align-items:center;gap:8px;min-height:44px}
a:focus-visible,summary:focus-visible,input:focus-visible+label,article:focus-visible{outline:3px solid #7356bd;outline-offset:3px}
nav,.edition,header,footer,.counts,.counts span,h3{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
nav,.edition,footer{justify-content:space-between}
nav{margin:0 4px 12px;font-size:14px}
.brand,.kicker,.edition bdi,small bdi{font-family:system-ui,sans-serif}
.brand{font-size:17px;font-weight:700;color:#0a544b}
.top{background:#083f3c;color:white;border-radius:22px;padding:clamp(18px,4vw,32px)}
.edition{font-size:13px;color:#ceeee5}
.edition span{border-radius:8px;background:#155953;color:#e0fff3;padding:3px 12px}
h1,h2,h3,p,ul{margin:0}
h1{font-size:clamp(26px,4vw,35px);margin:10px 0 2px;line-height:1.55}
.top p{max-width:60ch;color:#e0f6f3}
.counts{margin-top:17px;padding-top:12px;border-top:1px solid #428077;gap:10px 30px}
.counts span{font-size:14px;gap:7px}.counts strong{font-size:25px;line-height:1.3;color:#98f1cf}.counts span+span strong{color:#ffdc95}
.index{margin:14px 0}.index summary{padding:9px 14px;cursor:pointer;background:#e2eee8;border-radius:12px;color:#0e584e;font-weight:700}
.index>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));padding:10px}
.index a{padding:5px 10px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;white-space:nowrap;clip-path:inset(50%)}
label{cursor:pointer;display:inline-flex;align-items:center;min-height:44px;padding:6px clamp(9px,2.2vw,20px);border:1px solid #c2d4d0;margin:3px 0 3px 3px;border-radius:24px;color:#254852;font-size:14px;background:white}
input:checked+label{background:#076354;color:white;border-color:#076354}
/* Use native keyboard navigation and show just the selected part of the
   open count. Each article heading must count the rows that remain. */
.top .breakdown{margin-top:8px;max-width:none;font-size:15px}
.local-title,#show-local:checked~article .delivered,#show-local:checked~article .pending-title,#show-local:checked~article .pending li:not([data-local-change]),#show-local:checked~article:not(:has([data-local-change])):not(:target){display:none}
#show-local:checked~article .local-title{display:flex}
/* Keep the five filters on one line on desktop and let them wrap on phones. */
.board>label{padding-inline:clamp(10px,1.3vw,15px)}
input:focus-visible+label{outline:3px solid #6f3800;outline-offset:3px}
.owner-title,#show-owner:checked~article .delivered,#show-owner:checked~article .pending-title,#show-owner:checked~article .pending li:not([data-owner-request]),#show-owner:checked~article:not(:has([data-owner-request])):not(:target){display:none}
#show-owner:checked~article .owner-title{display:flex}
label[for=show-owner]{color:#a51c2d;border-color:#c98089;font-weight:bold}
#show-owner:checked+label{background:#981e30;border-color:#981e30;color:white}
/* A separately verified local result is neither a web fix nor an open task. */
#show-open:checked~article .completed-local,#show-done:checked~article .completed-local,#show-owner:checked~article .completed-local,
#show-open:checked~article .delivered,#show-done:checked~article .pending{display:none}
#show-local:checked~article .pending:not(:has([data-local-change])){display:none}
.counts span:nth-child(3) strong{color:#d7e8ff}
.completed-local h3{color:#285276}.completed-local h3 span{background:#e5f0ff}
.completed-local li{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:10px;padding-block:10px}
.completed-local li+li{border-top:1px solid #e1ebe7}
.scope-note{color:#355776;background:#f1f6fc;border-inline-start:3px solid #a2bfd7;padding:8px 12px;font-size:14px}
.scope-note strong{display:block}
@media(max-width:700px){.completed-local li{grid-template-columns:minmax(0,1fr)}}
#show-open:checked~article:not(:has(.pending)):not(:target),#show-done:checked~article:not(:has(.delivered)):not(:target){display:none}
article{border:1px solid #d5e0dc;background:white;border-radius:18px;padding:clamp(15px,3.8vw,28px);margin:16px 0}
article:target{border-color:#08816c;box-shadow:0 0 0 2px #bde1d6}
header{gap:8px 13px}.number{background:#def4eb;border-radius:12px;font-weight:bold;color:#085849;min-width:44px;line-height:44px;text-align:center;font-size:20px}
header>div{flex:1;min-width:min(100%,150px)}
h2{font-size:clamp(19px,3vw,23px);line-height:1.55}
.kicker{font-size:14px;color:#4f6970;display:block;text-align:right}
.priority{font-size:13px;color:#64471c;background:#fff2d6;padding:3px 10px;border-radius:8px}
.issue{margin:14px 0;color:#3e565f}
section{padding:14px 0 3px;border-top:1px solid #e1ebe7}
h3{font-size:16px;color:#096353}h3 span{color:inherit;background:#e2f5ee;padding:0 8px;line-height:24px;border-radius:8px;font-size:14px}
.pending h3{color:#80500e}.pending h3 span{background:#fff1d2}
/* Place the reason in the same list item, with a readable label even in monochrome. */
.top .breakdown{font-size:14px;margin-top:8px;max-width:none}
.open-reason{display:block;color:#a51c2d;font-size:14px;line-height:1.9;text-align:start}
.open-reason strong{white-space:nowrap}.refs .open-reason{margin-block:4px 8px}
/* Distinguish the requested action from the reason by both its label
   and spacing. The same dark red remains legible on a phone. */
.owner-request{display:block;color:#a51c2d;margin-block-start:9px}
.owner-request strong{display:block}
.pending li[data-owner-request]{grid-template-columns:20px minmax(0,1fr) minmax(0,1.15fr)}
.pending li{display:grid;grid-template-columns:20px minmax(0,1.35fr) minmax(0,1fr);column-gap:12px;row-gap:5px;margin:0;padding:14px 0}
.pending li+li{border-top:1px solid #e1ebe7}
.pending .open-reason{border-inline-start:2px solid #f0c4c6;padding-inline-start:12px}
@media(max-width:700px){.pending li,.pending li[data-owner-request]{grid-template-columns:20px minmax(0,1fr);column-gap:9px}.pending .open-reason{grid-column:2;padding-inline-start:8px}}
ul{list-style:none;padding:0}
li{margin:10px 0;display:flex;gap:10px;align-items:flex-start}
.mark{min-width:20px;height:20px;margin-top:5px;border:2px solid #8e754a;border-radius:6px;text-align:center;font:bold 16px/16px Arial,sans-serif;color:white}
.delivered .mark{border-color:#006c5b;background:#006c5b}
small{display:block;color:#126557;font-size:13px;margin:6px 0 3px}
.proof,.note{color:#46606a;font-size:14px}
footer{padding-top:7px;border-top:1px solid #e1ebe7}footer a{font-size:14px}
footer a:last-child{margin-inline-start:auto;color:#405c66}
.refs{padding:18px;border:1px solid #d5e0dc;border-radius:16px;background:#fff;margin:16px 0}.refs p{color:#46606a;font-size:14px}.refs summary{padding:12px 0;color:#006457;cursor:pointer}.refs details{border-top:1px solid #dce5e1;margin-top:8px}.refs li{font-size:14px;display:grid;grid-template-columns:47px 1fr auto;border-top:1px solid #e4ede9;padding-top:10px}.refs bdi{font:600 14px/1.9 system-ui}.refs b{color:#80500e;font:13px/2 Tahoma,Arial,sans-serif}.refs li[data-status=published] b{color:#006457}@media(max-width:480px){.refs li{grid-template-columns:42px 1fr;gap:3px}.refs b{grid-column:2}body{font-size:15px}.counts{gap:6px 15px}.counts strong{font-size:22px}header{gap:7px}.number{min-width:35px;line-height:38px}.priority{font-size:12px;padding:3px 7px}.top p{font-size:14px}small{line-height:1.85}label{font-size:13px}nav{gap:0 6px}.brand{font-size:15px}}
@media print{nav,.index,.board>label,footer{display:none}.board article section{display:block!important}article{break-inside:avoid}.top,.counts strong,.top p{color:#193746!important}}`;
export function renderRoadmap(data, language = "en") {
  const hasList = Boolean(data.work?.batches?.length);
  const locale = language === "de" ? "de" : "en";
  const review = privateReview(data);
  const top = hasList
    ? (review
        ? '<a class="qa-jump" href="#quality" lang="fa" dir="rtl">نمره‌های اولیه و پیگیری اصلاحات ↓</a>'
        : "") +
      languageOptions(locale) +
      checklistMarkup(data, "en") +
      checklistMarkup(data, "de") +
      review +
      '<details class="cl-archive" lang="fa" dir="rtl"><summary>سوابق فارسی، مدارک آزمون و راهنمای نصب</summary>'
    : review;

  const complete = data.items.filter((item) =>
    ["tested", "published"].includes(item.status),
  ).length;
  return `<!doctype html><html lang="${hasList ? locale : "fa"}" dir="${hasList ? "ltr" : "rtl"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><script defer src="/learning-core/staff-guard.js"></script><title>${hasList ? checklistText[locale].title : "رودمپ اصلاح اپ‌های زبان"}</title><style>
  *{box-sizing:border-box}body{margin:0;overflow-wrap:anywhere;background:#f4f5f9;color:#192139;font:16px/1.85 Tahoma,Arial,sans-serif}main{max-width:1080px;margin:auto;padding:32px 20px 60px}header{border-bottom:1px solid #ccd4e2;padding-bottom:24px}h1{font-size:clamp(25px,5vw,38px);margin:10px 0}h2{font-size:21px}h3{margin:0;font-size:19px}p{margin:10px 0}a{color:#183ea6;text-underline-offset:4px;overflow-wrap:anywhere}a:focus-visible,summary:focus-visible{outline:3px solid #8b3cd6;outline-offset:5px}.muted{color:#526078}.eyebrow{color:#4b338e;font-weight:bold}.apps,.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.app,article{background:white;border:1px solid #d6deeb;border-radius:16px;padding:20px}.apps{margin:24px 0}.app a{display:block;padding:6px 0;min-height:44px}.app small{display:block}.progress{display:flex;align-items:center;flex-wrap:wrap;gap:16px;margin:20px 0}progress{accent-color:#5e42a4;height:16px;width:min(100%,360px)}.status{display:inline-block;border-radius:20px;padding:3px 12px;font-size:13px;background:#edf0f5;color:#35435b}.doing{background:#e9e5fb;color:#453078}.tested{background:#e0f3e9;color:#14603d}.published{background:#d5efe4;color:#114b36}.blocked{background:#fff0d8;color:#704700}.top{display:flex;gap:12px;justify-content:space-between;align-items:start}.id{font:13px/1.6 monospace;color:#65718a}.finding{border-right:3px solid #cbbde6;padding-right:12px}summary{cursor:pointer;padding:10px 0;min-height:44px}details p{font-size:14px;color:#526078}.history{background:#e9edf5;border-radius:16px;padding:20px;margin-top:24px}li{margin:10px 0}footer{margin-top:30px;font-size:14px;color:#526078}.block{margin-top:28px}.work,.changes,.strategy-list{grid-template-columns:minmax(0,1fr)}.work{list-style:none;padding:0;display:grid;gap:10px}.work li{background:white;border:1px solid #d6deeb;border-radius:14px;padding:14px;margin:0}.work p{margin:6px 0;font-size:15px;color:#35435b}.jump{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.jump a{display:inline-flex;align-items:center;min-height:44px;padding:6px 14px;border-radius:22px;background:white;border:1px solid #cbbde6;text-decoration:none}.block article h3{margin-bottom:8px}ol,ul{padding-right:22px}.changes{list-style:none;padding:0;display:grid;gap:12px}.changes li{background:white;border:1px solid #d6deeb;border-radius:16px;padding:16px;margin:0}.changes p{margin:6px 0 0;font-size:15px;color:#35435b}.handoff{background:white;border:2px solid #cbbde6;border-radius:16px;padding:20px}.handoff pre{white-space:pre-wrap;background:#f4f5f9;border-radius:12px;padding:14px;font:14px/1.8 Tahoma,Arial,sans-serif;max-height:420px;overflow:auto}.handoff button{min-height:44px;padding:8px 18px;border-radius:12px;border:1px solid #5e42a4;background:#5e42a4;color:white;font:inherit;cursor:pointer}@media(max-width:660px){main{padding:20px 14px 40px}.apps,.grid{grid-template-columns:minmax(0,1fr)}.top{flex-wrap:wrap}.app,article{padding:17px}}
  .strategy-list{list-style:none;padding:0;display:grid;gap:16px}.strategy-list>li{margin:0}.strategy-list article{scroll-margin-top:20px}.delivery-apps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}.delivery-app{min-width:0;overflow-wrap:anywhere;background:#f4f5f9;border:1px solid #d6deeb;border-radius:12px;padding:14px}.delivery-app h4{margin:0;font-size:17px}.delivery-app p{font-size:14px}.strategy-list details li{margin:6px 0}@media(max-width:660px){.delivery-apps{grid-template-columns:minmax(0,1fr)}}
  ${hasList ? checklistStyle : ""}</style></head><body><main>${top}<header><span class="eyebrow">برنامه بهبود دو اپ زبان</span><h1>رودمپ نقد، اصلاح و انتشار</h1>${data.summary
    .split(/\n\s*\n/)
    .map((part) => `<p>${escape(part)}</p>`)
    .join(
      "",
    )}<p class="muted">به‌روزرسانی: <bdi>${escape(data.updated)}</bdi> · نسخه این برنامه: <bdi>${escape(data.release)}</bdi></p><a href="/">بازگشت به اپ</a>${renderJumpLinks(data)}</header><section class="apps" aria-label="لینک‌های ثابت">${data.apps.map((app) => `<div class="app"><strong dir="ltr">${escape(app.name)}</strong><a dir="ltr" href="${escape(app.url)}">${escape(app.url)}</a>${renderLocalLink(app)}<a href="${escape(new URL("assessment-benchmarks.html", app.url).href)}">آزمون ارزیاب‌های متن و صوت</a><a href="${escape(new URL("microphone-check.html", app.url).href)}">آزمون میکروفن و بازپخش</a><small>${escape(app.publication)}</small></div>`).join("")}</section>${renderStrategy(data)}${renderInstall(data)}${renderWork(data)}${renderChanges(data)}<p>لینک‌های اصلی ثابت می‌مانند. «آزمایش‌شده» به معنی تأیید محلی است؛ «منتشرشده» فقط پس از تأیید نسخه روی لینک اصلی ثبت می‌شود.</p><div class="progress"><progress value="${complete}" max="${data.items.length}" aria-label="تعداد بخش‌های آزمایش‌شده یا منتشرشده"></progress><span>${complete} از ${data.items.length} بخش آزمایش یا منتشر شده</span></div><h2 id="items-title">مراحل اصلاح</h2><section class="grid" aria-label="مراحل اصلاح">${data.items.map((item) => `<article><div class="top"><span class="id">${escape(item.id)}</span><span class="status ${escape(item.status)}">${escape(labels[item.status] ?? item.status)}</span></div><h2>${escape(item.title)}</h2><p class="finding">${escape(item.finding)}</p><p>${escape(item.action)}</p><details><summary>شواهد و نتیجه بررسی</summary><p>${escape(item.evidence)}</p></details></article>`).join("")}</section><section class="history"><h2>سابقه تغییرات</h2><ul>${data.history.map((entry) => `<li>${escape(entry)}</li>`).join("")}</ul></section>${renderHandoff(data)}<footer>با انتشار هر مجموعه اصلاح، همین رودمپ هم به‌روزرسانی می‌شود. برای دیدن آخرین وضعیت، صفحه را تازه کنید. پاسخ‌ها و پیشرفت یادگیری هر دستگاه مستقل هستند مگر انتقال یا همگام‌سازی جداگانه انجام شود.</footer>${hasList ? "</details>" : ""}</main></body></html>`;
}

export function renderRoadmapMarkdown(data) {
  return [
    ...reviewMarkdown(data),
    ...checklistMarkdown(data),
    "# رودمپ نقد و اصلاح اپ‌های زبان",
    `به‌روزرسانی: ${data.updated} · نسخه: ${data.release}`,
    data.summary,
    ...data.apps.map(
      (app) =>
        `- [${app.name}](${app.url})${app.local ? ` · محلی: ${app.local.url} (${app.local.start})` : ""} — ${app.publication}`,
    ),
    ...strategyMarkdown(data),
    ...(data.install?.length
      ? [
          "## نصب اپ‌ها",
          ...data.install.map(
            (entry) => `**${entry.device}:** ${entry.steps.join("؛ ")}`,
          ),
        ]
      : []),
    ...(data.work?.batches?.length
      ? [
          "## کارهای تغییر روی اپ‌ها",
          ...data.work.batches.flatMap((batch) => [
            `### ${batch.title}`,
            ...batch.items.map(
              (item) =>
                `- [${labels[item.status] ?? item.status}] ${item.id} (${workApps[item.app] ?? item.app}${item.ref ? `، ${item.ref}` : ""}) — ${item.title}: ${item.detail}`,
            ),
          ]),
        ]
      : []),
    ...(data.changes?.length
      ? [
          "## آخرین تغییرات",
          ...data.changes.map(
            (change) =>
              `- ${change.date}${change.ref ? ` (${change.ref})` : ""} — ${change.title} [${changeLabels[change.state] ?? change.state}]: ${change.detail}`,
          ),
        ]
      : []),
    "",
    ...data.items.flatMap((item) => [
      `## ${item.id} — ${item.title} (${labels[item.status]})`,
      item.finding,
      item.action,
      `نتیجه: ${item.evidence}`,
      "",
    ]),
    "## سابقه",
    ...data.history.map((entry) => `- ${entry}`),
    ...(data.handoff
      ? [
          "## ادامه در گفت‌وگوی جدید",
          data.handoff.prompt,
          ...(data.handoff.next ?? []).map((step) => `- ${step}`),
        ]
      : []),
    "",
    "منبع وضعیت: language-apps-roadmap.json. صفحه قابل مشاهده: language-apps-roadmap.html.",
  ].join("\n\n");
}

async function readSource(root) {
  return JSON.parse(
    await readFile(resolve(root, "docs/language-apps-roadmap.json"), "utf8"),
  );
}

// Beim App-Build muessen Roadmap, Marker, Manifest und Offline-Cache
// dieselbe Ausgabe bezeichnen. Die Pruefung veraendert keine Dateien.
async function verifyAppRelease(root, app, release) {
  const directory = dirname(resolve(root, destinations[app === "en" ? 1 : 2]));
  const expectedCache = `${app === "en" ? "english-automaticity" : "deutschflow"}-web-${release}`;
  if (!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(release))
    throw new Error("Invalid roadmap release identifier.");
  const checks = [
    ["web-release.json", (content) => {
      const marker = JSON.parse(content);
      return marker.release === release && marker.language === app;
    }],
    ["release-manifest.json", (content) => JSON.parse(content).webRelease === release],
    ["sw.js", (content) => {
      const matches = [...content.matchAll(/^\s*const\s+CACHE\s*=\s*["']([^"']+)["']\s*;/gm)];
      return matches.length === 1 && matches[0][1] === expectedCache;
    }],
  ];
  for (const [file, matches] of checks) {
    try {
      if (matches(await readFile(resolve(directory, file), "utf8"))) continue;
    } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
    }
    throw new Error(`Release mismatch or missing ${app}/${file}; expected ${release}.`);
  }
}

// A proof can change after the app is installed, under the same release.
// A byte change in the worker makes the browser install the updated public
// page. The cache name, learner storage and private roadmap stay untouched.
async function offlineReviewWorker(root, page, html) {
  const path = page.replace("/improvements.html", "/sw.js");
  let source;
  try {
    source = await readFile(resolve(root, path), "utf8");
  } catch (error) {
    // Standalone roadmap previews need no worker. App builds also check
    // the release files, including the presence of sw.js.
    if (error.code === "ENOENT") return null;
    throw error;
  }
  if (!/["']\/improvements\.html["']/u.test(source)) return null;
  const digest = createHash("sha256").update(html).digest("hex");
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const body = source.replace(/^\/\/ Offline improvements SHA-256:[^\r\n]*\r?\n/u, "");
  return [path, `// Offline improvements SHA-256: ${digest}${eol}${body}`];
}

// A root parameter keeps checks testable without changing working directories.
export async function synchronizeRoadmap({
  root = repositoryRoot,
  check = false,
  app,
} = {}) {
  if (app !== undefined && !["en", "de"].includes(app))
    throw new Error(`Unknown app: ${app}. Use en or de.`);
  if (app !== undefined && !check)
    throw new Error(
      "--app requires --check; generation updates every roadmap output.",
    );
  const data = await readSource(root);
  const html = renderRoadmap(data, app);
  const german = app === undefined ? renderRoadmap(data, "de") : null;
  const outputs =
    app === undefined
      ? [
          ...destinations.map((destination, i) => [
            destination,
            i === 2 ? german : html,
          ]),
          [
            "docs/LANGUAGE-APPS-IMPROVEMENT-ROADMAP.md",
            renderRoadmapMarkdown(data),
          ],
        ]
      : [[destinations[app === "en" ? 1 : 2], html]];
  // Only serve the public projection for sources that explicitly opt into the review.
  if (reviewAreas(data).length) {
    for (const lang of app ? [app] : ["en", "de"]) {
      const page = destinations[lang === "en" ? 1 : 2].replace(
        "/roadmap.html",
        "/improvements.html",
      );
      const content = learnerReview(data, lang);
      outputs.push([page, content]);
      const worker = await offlineReviewWorker(root, page, content);
      if (worker) outputs.push(worker);
    }
  }
  if (check) {
    const stale = [];
    for (const [destination, content] of outputs) {
      try {
        const actual = await readFile(resolve(root, destination));
        if (!actual.equals(Buffer.from(content, "utf8")))
          stale.push(destination);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        stale.push(destination);
      }
    }
    if (stale.length)
      throw new Error(
        `Generated roadmap files are stale or missing:\n${stale.map((path) => `- ${path}`).join("\n")}\nFinalize docs/language-apps-roadmap.json, then run bun scripts/language-apps-roadmap.mjs from the repository root before building.`,
      );
    if (app) await verifyAppRelease(root, app, data.release);
  } else {
    for (const [destination, content] of outputs) {
      const file = resolve(root, destination);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, content);
    }
  }
  return outputs.map(([destination]) => destination);
}

function parseOptions(args) {
  const options = { check: false, serve: false };
  for (const arg of args) {
    if (arg === "--check") options.check = true;
    else if (arg === "--serve") options.serve = true;
    else if (arg.startsWith("--app=")) {
      if (options.app !== undefined)
        throw new Error("--app may only be provided once.");
      options.app = arg.slice("--app=".length);
    } else
      throw new Error(
        `Unknown option: ${arg}. Use --check, --app=en|de, or --serve.`,
      );
  }
  if (options.app !== undefined && !["en", "de"].includes(options.app))
    throw new Error(`Unknown app: ${options.app}. Use en or de.`);
  if (options.app !== undefined && !options.check)
    throw new Error("--app requires --check.");
  if (options.serve && (options.check || options.app !== undefined))
    throw new Error("--serve cannot be combined with --check or --app.");
  return options;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const options = parseOptions(process.argv.slice(2));
    if (options.serve) {
      Bun.serve({
        hostname: "127.0.0.1",
        port: 3318,
        async fetch(request) {
          if (!["/", "/roadmap.html"].includes(new URL(request.url).pathname))
            return new Response("Not found", { status: 404 });
          return new Response(renderRoadmap(await readSource(repositoryRoot)), {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        },
      });
      console.log("Roadmap: http://127.0.0.1:3318/");
    } else {
      const paths = await synchronizeRoadmap(options);
      console.log(
        options.check
          ? `Roadmap current in ${paths.length} files.`
          : `Roadmap updated in ${destinations.length} locations.`,
      );
    }
  } catch (error) {
    console.error(`Roadmap: ${error.message}`);
    process.exitCode = 1;
  }
}
