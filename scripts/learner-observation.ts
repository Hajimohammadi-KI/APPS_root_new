import { createHash } from "node:crypto";
import { sheetStyle } from "../shared/learning-core/src/review-template";

const version = "language-navigation-v1";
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
export function summarizeObservations(records: unknown[]) {
  if (records.length !== codes.length)
    throw Error("Provide five forms for one language");
  const pending = new Set(codes);
  let language = "",
    complete = 0;
  for (const form of records) {
    if (
      !isObject(form) ||
      form.version !== version ||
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
    const missing = new Set(
      trials.map(({ device, task }) => device + "." + task),
    );
    let passed = true;
    for (const row of form.rows) {
      if (
        !isObject(row) ||
        typeof row.device !== "string" ||
        typeof row.task !== "string" ||
        !missing.delete(row.device + "." + row.task) ||
        !["alone", "help", "miss"].includes(String(row.outcome)) ||
        typeof row.outcome !== "string" ||
        typeof row.seconds !== "number" ||
        !Number.isFinite(row.seconds) ||
        row.seconds <= 0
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
  };
}

const program = `const form=document.querySelector("form");
form.addEventListener("submit",event=>{
 event.preventDefault();
 const rows=Array.from(form.querySelectorAll("fieldset"),field=>({
  device:field.dataset.device,task:field.dataset.task,
  seconds:field.querySelector("input").valueAsNumber,outcome:field.querySelector("select").value
 }));
 const value={version:form.dataset.version,language:form.elements.language.value,code:form.elements.code.value,consented:form.elements.consent.checked,rows};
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
 <h1>پیدا کردن سه مسیر</h1>
 <p>با رضایت فرد، از صفحهٔ خانه و با دادهٔ آزمایشی شروع کنید. هر بار فقط نام یکی از سه کار را بگویید. از پایان درخواست تا پیدا کردن دکمهٔ پشتیبان‌گیری یا رسیدن به صفحهٔ مربوط زمان بگیرید. هیچ فایلی را از برنامه خارج نکنید.</p>
 <p>زمان‌سنج نزد مشاهده‌گر بماند. عجله ندهید. اگر کمک کردید یا مسیر پیدا نشد، همان را همراه زمان سپری‌شده ثبت کنید. بین کارها به خانه برگردید. فرد هر وقت بخواهد می‌تواند متوقف شود.</p>
 <p>نام و اطلاعات پزشکی لازم نیست. فرم محلی است و چیزی را خودکار ذخیره یا ارسال نمی‌کند. تا دریافت فایل پاسخ، صفحه را باز نگه دارید.</p></header>
 <form data-version="${version}" autocomplete="off"><section>
 <label>برنامه<select name="language" required><option value="">انتخاب کنید</option><option value="en">انگلیسی</option><option value="de">آلمانی</option></select></label>
 <label>کد متفاوت برای هر نفر در این زبان<select name="code" required><option value="">انتخاب کنید</option>${codes.map((code) => "<option>" + code + "</option>").join("")}</select></label>
 <label class="attest"><input required type="checkbox" name="consent">فرد با شرکت و استفاده از نتیجهٔ بدون نام موافق است.</label></section>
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
