/** لایهٔ API؛ کنترلر، قرارداد و سرویس وظایف جدا دارند و پاسخ این مسیر به‌تنهایی وضعیت ذخیره‌شدهٔ زبان‌آموز را تغییر نمی‌دهد. */
import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type {
  AssessmentRequest,
  AssessmentResponse,
  LanguageToolMatch,
} from "./assessment.contract";
import { parseLanguageToolResponse } from "./assessment.contract";
// This Nest entry is emitted as Node16 CommonJS. Bun loads and bundles the
// workspace's ESM TypeScript via a static require in both API launch modes.
const {
  resolveWritingEdits,
  writingIssues,
}: {
  writingIssues: (
    source: string,
    language: "en",
  ) => readonly {
    start: number;
    end: number;
    replacement: string | null;
    ruleId: string;
  }[];
  resolveWritingEdits: (
    text: string,
    edits: readonly {
      start: number;
      end: number;
      replacement: string | null;
      original?: string;
    }[],
  ) => {
    corrected: string;
    groups: readonly { status: string; indices: readonly number[] }[];
  };
} = require("@automaticity/learning-core/writing-rules");

// Preview only unique, supported source edits. Use the same time and context
// checks as the browser so evidence survives the API round trip unchanged.
export function applyCorrections(
  text: string,
  matches: LanguageToolMatch[],
): string {
  return reviewMatches(text, parseLanguageToolResponse({ matches }, text))
    .corrected;
}

function reviewMatches(text: string, providerMatches: LanguageToolMatch[]) {
  // LanguageTool may address just “do” in “don't” and offer both “does”
  // and “did”. Keep the submitted tense only if our sentence-level rule
  // independently found exactly the same edit. All ambiguity, context and
  // overlap guards below still apply, including stale provider offsets.
  let presentEdits: Set<number> | undefined;
  const matches = providerMatches.map((match) => {
    const { offset, length, replacements } = match;
    if (
      match.rule?.id !== "HE_VERB_AGR" ||
      length !== 2 ||
      text.slice(offset, offset + 2) !== "do" ||
      replacements.length !== 2 ||
      !replacements.some((item) => item.value === "does") ||
      !replacements.some((item) => item.value === "did")
    )
      return match;
    if (!presentEdits) {
      presentEdits = new Set<number>();
      if (
        !/\b(?:yesterday|last|ago|earlier|previously|formerly|then|when|was|were|had|did|(?:18|19|20)\d\d)\b/iu.test(
          text,
        )
      ) {
        for (const issue of writingIssues(text, "en")) {
          if (
            issue.ruleId === "EN_DO_AGREEMENT" &&
            issue.replacement ===
              "does" + text.slice(issue.start + 2, issue.end)
          )
            presentEdits.add(issue.start);
        }
      }
    }
    return presentEdits.has(offset)
      ? {
          ...match,
          replacements: replacements.filter((item) => item.value === "does"),
        }
      : match;
  });
  // Keep the original match indices so a suppressed edit cannot leak
  // through an API consumer displaying the diagnostic instead of the preview.
  const active = matches.flatMap((m, i) => (m.replacements.length ? [i] : []));
  const edits = active
    .map((i) => matches[i]!)
    .map(({ offset, length, context, replacements }) => ({
      start: offset,
      end: offset + length,
      replacement:
        new Set(replacements.map((row) => row.value)).size === 1
          ? (replacements[0]?.value ?? null)
          : null,
      ...(context
        ? {
            original: context.text.slice(
              context.offset,
              context.offset + context.length,
            ),
          }
        : {}),
    }));
  const { corrected, groups } = resolveWritingEdits(text, edits);
  const withheld = new Set(
    groups
      .filter((g) => g.status !== "agreed")
      .flatMap((g) => g.indices.map((i) => active[i]!)),
  );
  return {
    corrected,
    matches: matches.map((m, i) =>
      withheld.has(i)
        ? { ...m, message: "Review this phrase in context.", replacements: [] }
        : m,
    ),
  };
}

/** کلاس مرز API، مسئولیت درخواست/سرویس را از منطق دامنه جدا می‌کند؛ ساخت نمونه دادهٔ زبان‌آموز را تغییر نمی‌دهد. */
@Injectable()
export class AssessmentService {
  private readonly endpoint =
    process.env.LANGUAGETOOL_URL ?? "https://api.languagetool.org/v2/check";

  /** متن معتبر را با مهلت مشخص به سرویس می‌فرستد و پیشنهادها را اعتبارسنجی می‌کند؛ شکست سرویس به قبولی یا خروجی ساختگی تبدیل نمی‌شود. ورودی‌ها: input. */
  async assess(input: AssessmentRequest): Promise<AssessmentResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(
      /** پایان مهلت، درخواست بالادستی همین ارزیابی را لغو می‌کند تا اتصال معلق باقی نماند. */
      () => controller.abort(),
      12_000,
    );

    try {
      /** فقط متن و پارامتر زبان به سرویس تنظیم‌شده ارسال می‌شود؛ مجوز استفاده از این مسیر باید در فراخواننده رعایت شده باشد و صوت در این درخواست نیست. */
      const response = await fetch(this.endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          text: input.text,
          language: input.language,
        }),
        signal: controller.signal,
      });

      /* پاسخ HTTP ناموفق نتیجهٔ زبانی معتبر نیست و به مسیر خطای سرویس می‌رود. */
      if (!response.ok) {
        throw new BadGatewayException(
          `LanguageTool returned HTTP ${response.status}.`,
        );
      }

      let matches: LanguageToolMatch[];
      try {
        matches = parseLanguageToolResponse(await response.json(), input.text);
      } catch (error) {
        /* شکست عملیات با معنی خطا یا مسیر محافظه‌کارانهٔ موجود منتقل می‌شود؛ دادهٔ ناموفق نتیجهٔ موفق ساختگی نمی‌سازد. */
        /* لغو ناشی از مهلت با خطای شکل JSON اشتباه گرفته نمی‌شود؛ علت اصلی برای مسیر عدم‌دسترسی حفظ می‌شود. */
        if (controller.signal.aborted) throw error;
        throw new BadGatewayException(
          "LanguageTool returned an invalid assessment response.",
        );
      }
      const { corrected, matches: reviewed } = reviewMatches(
        input.text,
        matches,
      );

      return {
        original: input.text,
        corrected,
        changed: corrected !== input.text,
        online: true,
        matches: reviewed,
      };
    } catch (error) {
      /* شکست عملیات با معنی خطا یا مسیر محافظه‌کارانهٔ موجود منتقل می‌شود؛ دادهٔ ناموفق نتیجهٔ موفق ساختگی نمی‌سازد. */
      /* خطای معتبر درگاه با همان معنی عبور می‌کند؛ سایر شکست‌ها جدا به عدم‌دسترسی سرویس نگاشت می‌شوند. */
      if (error instanceof BadGatewayException) throw error;
      const reason =
        error instanceof Error ? error.message : "Unknown upstream error";
      throw new ServiceUnavailableException(
        `Online assessment is unavailable: ${reason}`,
      );
    } finally {
      /** تایمر همین درخواست در هر نتیجه پاک می‌شود تا بعد از پاسخ، لغو دیرهنگام اجرا نشود. */
      clearTimeout(timeout);
    }
  }
}
