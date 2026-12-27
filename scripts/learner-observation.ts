import { createHash } from "node:crypto";
import { sheetStyle } from "../shared/learning-core/src/review-template";

// V1 covered three navigation tasks. Only V2 records today's exercise.
// Retain the original trials and allow archived V1 reports in a group.
const legacyVersion = "language-navigation-v1";
const version = "language-navigation-v2";
const tasks = { backup: "پشتیبان‌گیری", review: "مرور", repair: "اصلاح خطا" };
const devices = { mobile: "موبایل", desktop: "دسکتاپ" };
const trials = Object.entries(devices).flatMap(([device, heading]) =>
  Object.entries(tasks).map(([task, label]) => ({
    task,
    device,
    label,
    heading,
  })),
);
const codes = ["P01", "P02", "P03", "P04", "P05"];

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// Keep fixed observations and anonymous aggregates only. A slower response
// is still independent use, and never changes the legacy navigation goal.
function dailyEvidence() {
  const methods = { touch: 0, mouse: 0, reader: 0, keyboard: 0, zoom: 0 };
  const barriers = {
    none: 0,
    locate: 0,
    read: 0,
    focus: 0,
    feedback: 0,
    continue: 0,
  };
  const times: { mobile: number[]; desktop: number[] } = {
    mobile: [],
    desktop: [],
  };
  let independent = 0,
    help = 0,
    miss = 0;
  const own = <T extends object>(keys: T, key: unknown): key is keyof T =>
    typeof key === "string" && Object.hasOwn(keys, key);
  function collect(items: unknown) {
    if (!Array.isArray(items) || items.length !== 2)
      throw Error("Invalid daily observations");
    const seen = new Set<string>();
    for (const row of items) {
      if (
        !isObject(row) ||
        Object.keys(row).sort().join() !==
          "barrier,device,method,outcome,seconds" ||
        !own(times, row.device) ||
        seen.has(row.device)
      )
        throw Error("Invalid device observation");
      seen.add(row.device);
      // A wholly blank device section is an explicit absence of evidence.
      if (
        row.method === "" &&
        row.outcome === "" &&
        row.barrier === "" &&
        row.seconds === null
      )
        continue;
      if (
        !own(methods, row.method) ||
        !own(barriers, row.barrier) ||
        typeof row.seconds !== "number" ||
        !Number.isFinite(row.seconds) ||
        // Match the smallest observable interval allowed by the offline form.
        row.seconds < 0.01 ||
        (row.outcome !== "alone" &&
          row.outcome !== "help" &&
          row.outcome !== "miss")
      )
        throw Error("Incomplete daily observation");
      methods[row.method]++;
      barriers[row.barrier]++;
      times[row.device].push(row.seconds);
      if (row.outcome === "alone") independent++;
      else if (row.outcome === "help") help++;
      else miss++;
    }
  }
  function describe(values: number[]) {
    const sorted = values.slice().sort((a, b) => a - b),
      mid = Math.floor(values.length / 2);
    const medianSeconds = !values.length
      ? null
      : values.length % 2
        ? sorted[mid]!
        : (sorted[mid - 1]! + sorted[mid]!) / 2;
    return { reported: values.length, medianSeconds };
  }
  const result = () => ({
    reported: independent + help + miss,
    independent,
    help,
    miss,
    methods,
    barriers,
    devices: {
      mobile: describe(times.mobile),
      desktop: describe(times.desktop),
    },
  });
  return { collect, result };
}
export function summarizeObservations(records: unknown[]) {
  if (records.length !== codes.length)
    throw Error("Provide five forms for one language");
  const pending = new Set(codes);
  const today = dailyEvidence();
  let language = "",
    complete = 0;
  for (const form of records) {
    if (
      !isObject(form) ||
      (form.version !== version && form.version !== legacyVersion) ||
      // Disallow unsolicited names and free text even in an older form.
      Object.keys(form).sort().join() !==
        (form.version === version
          ? "code,consented,language,rows,today,version"
          : "code,consented,language,rows,version") ||
      form.consented !== true ||
      typeof form.code !== "string" ||
      !pending.delete(form.code) ||
      (form.language !== "en" && form.language !== "de") ||
      (language && language !== form.language) ||
      !Array.isArray(form.rows) ||
      form.rows.length !== trials.length
    )
      throw Error("Invalid or duplicate observation form");
    language = form.language;
    // Older reports cannot supply evidence for newly added questions.
    if (form.version === version) today.collect(form.today);
    else if (Object.hasOwn(form, "today"))
      throw Error("Invalid legacy observation");
    const missing = new Set(
      trials.map(({ device, task }) => device + "." + task),
    );
    let passed = true;
    for (const row of form.rows) {
      if (
        !isObject(row) ||
        // The six legacy navigation rows use only these four fixed fields.
        Object.keys(row).sort().join() !== "device,outcome,seconds,task" ||
        typeof row.device !== "string" ||
        typeof row.task !== "string" ||
        !missing.delete(row.device + "." + row.task) ||
        !["alone", "help", "miss"].includes(String(row.outcome)) ||
        typeof row.outcome !== "string" ||
        typeof row.seconds !== "number" ||
        !Number.isFinite(row.seconds) ||
        row.seconds < 0.01
      )
        throw Error("Invalid or incomplete observation");
      if (row.outcome !== "alone" || row.seconds >= 30) passed = false;
    }
    if (passed) complete++;
  }
  return {
    language,
    participants: records.length,
    complete,
    met: complete >= 4,
    today: today.result(),
  };
}

const program = `const form=document.querySelector("form");
form.addEventListener("submit",event=>{
 event.preventDefault();
 const rows=Array.from(form.querySelectorAll("fieldset"),field=>({
  device:field.dataset.device,task:field.dataset.task,
  seconds:field.querySelector("input").valueAsNumber,outcome:field.querySelector("select").value
 }));
 // Never require an accessibility trial that the volunteer did not perform.
 // Partly filled observations are held back so a result cannot be guessed.
 const today=[];
 for(const section of form.querySelectorAll("[data-today-device]")){
   const fields=Array.from(section.querySelectorAll("input,select"));
   const [method,seconds,outcome,barrier]=fields;
   const missing=fields.find(field=>field.value==="");
   if(fields.some(field=>field.value!=="")&&missing){
    document.querySelector("[role=status]").textContent="برای تمرین امروز، هر چهار گزینهٔ این دستگاه را ثبت کنید یا همه را خالی بگذارید.";
    missing.focus();
    return;
   }
   today.push({device:section.dataset.todayDevice,method:method.value,seconds:seconds.valueAsNumber,outcome:outcome.value,barrier:barrier.value});
 }
 const value={version:form.dataset.version,language:form.elements.language.value,code:form.elements.code.value,consented:form.elements.consent.checked,rows,today};
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}));
 link.download="navigation-"+value.language+"-"+value.code+".json";
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),10000);
 document.querySelector("[role=status]").textContent="فایل پاسخ را در دانلودها بررسی کنید. برای نفر بعد فرم را دوباره باز کنید.";
});`;
export function observationForm() {
  const hash = createHash("sha256").update(program).digest("base64");
  return `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
 <meta name="viewport" content="width=device-width, initial-scale=1"><title>آزمون پیدا کردن مسیرها</title>
 <style>${sheetStyle}
 body{font:18px/1.9 Tahoma,sans-serif;background:#f8f7f1}
 fieldset label{display:block}
 fieldset label:has(:checked){background:#f2f6f7;box-shadow:none}
 fieldset select,fieldset input[type=number]{display:block;max-width:100%;min-width:0;}
 select,input[type=number],fieldset input[type=number]{display:block;padding:8px;width:100%;font:inherit;border:1px solid #718b86;border-radius:10px;min-height:48px;color:inherit;background:#fff}
 input[type=number]{direction:ltr}
 fieldset{margin-block:18px;min-inline-size:0;background:#fffefa}
 </style><main><header><small>فرم مشاهده‌گر · یک زبان‌آموز در هر فایل</small>
 <h1>تمرین امروز و سه مسیر یادگیری</h1>
 <p>با رضایت فرد، از صفحهٔ خانه و با دادهٔ آزمایشی شروع کنید. هر بار فقط نام یکی از سه کار را بگویید. از پایان درخواست تا پیدا کردن دکمهٔ پشتیبان‌گیری یا رسیدن به صفحهٔ مربوط زمان بگیرید. هیچ فایلی را از برنامه خارج نکنید.</p>
 <p>زمان‌سنج نزد مشاهده‌گر بماند. عجله ندهید. اگر کمک کردید یا مسیر پیدا نشد، همان را همراه زمان سپری‌شده ثبت کنید. بین کارها به خانه برگردید. فرد هر وقت بخواهد می‌تواند متوقف شود.</p>
 <p>نام و اطلاعات پزشکی لازم نیست. فرم محلی است و چیزی را خودکار ذخیره یا ارسال نمی‌کند. تا دریافت فایل پاسخ، صفحه را باز نگه دارید.</p></header>
 <form data-version="${version}" autocomplete="off"><section>
 <label>برنامه<select name="language" required><option value="">انتخاب کنید</option><option value="en">انگلیسی</option><option value="de">آلمانی</option></select></label>
 <label>کد متفاوت برای هر نفر در این زبان<select name="code" required><option value="">انتخاب کنید</option>${codes.map((code) => "<option>" + code + "</option>").join("")}</select></label>
 <label class="attest"><input required type="checkbox" name="consent">فرد با شرکت و استفاده از نتیجهٔ بدون نام موافق است.</label></section>
 <!-- Preserve the earlier six timed fieldsets. Today's exercise is
      separate so skipping a device can never appear as an unaided pass. -->
 <h2>تمرین امروز</h2>
 <!-- Include screen-reader users in the same start and timing instruction. -->
 <p>از داوطلب بخواهید از صفحهٔ خانه تمرین امروز را پیدا کند. تا دیدن یا شنیدن سؤال زمان بگیرید. سپس با یک پاسخ ساختگی، دسترسی به بازخورد و رفتن به گام بعد را بررسی کنید. اگر آزمایشی انجام نشد، هر چهار گزینهٔ آن دستگاه را خالی بگذارید.</p>
 ${Object.entries(devices)
   .map(
     ([
       device,
       heading,
     ]) => `<section data-today-device="${device}" aria-labelledby="daily-${device}">
 <h3 id="daily-${device}">تمرین امروز · ${heading}</h3>
 <label>روش اصلی استفاده<select><option value="">انتخاب کنید</option><option value="touch">لمس</option><option value="mouse">ماوس</option><option value="keyboard">فقط صفحه‌کلید</option><option value="reader">صفحه‌خوان</option><option value="zoom">بزرگ‌نمایی</option></select></label>
 <label>زمان تا دیدن یا شنیدن سؤال، به ثانیه<input type="number" step="any" min="0.01" inputmode="decimal"></label>
 <label>نتیجهٔ یافتن تمرین<select><option value="">انتخاب کنید</option><option value="alone">بدون کمک پیدا کرد</option><option value="help">با کمک پیدا کرد</option><option value="miss">پیدا نکرد</option></select></label>
 <label>مهم‌ترین مانع<select><option value="">انتخاب کنید</option><option value="none">مانعی دیده نشد</option><option value="locate">پیدا کردن تمرین</option><option value="read">خواندن یا شنیدن سؤال</option><option value="focus">ترتیب یا نشان تمرکز</option><option value="feedback">دسترسی به بازخورد</option><option value="continue">رسیدن به دکمهٔ ادامه</option></select></label>
 </section>`,
   )
   .join("")}
 <h2>پشتیبان‌گیری، مرور و اصلاح خطا</h2>
 ${trials
   .map(
     ({
       device,
       task,
       label,
       heading,
     }) => `<fieldset data-device="${device}" data-task="${task}"><legend>${heading} · ${label}</legend>
 <label>زمان به ثانیه<input required type="number" step="any" min="0.01" inputmode="decimal"></label>
 <label>نتیجه<select required><option value="">انتخاب کنید</option><option value="alone">بدون کمک پیدا کرد</option><option value="help">با کمک پیدا کرد</option><option value="miss">پیدا نکرد</option></select></label></fieldset>`,
   )
   .join("")}
 <button type="submit">دریافت فایل نتیجهٔ همین نفر</button><p role="status"></p></form></main><script>${program}</script></html>`;
}
