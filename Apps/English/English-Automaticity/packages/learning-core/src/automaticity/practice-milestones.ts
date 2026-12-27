import { practiceDay, type DailyPracticePlan } from "./daily-plan";
import type { SupportLanguage } from "./support-language";

/** Match the dashboard's effort count. No assessment or mastery data is involved. */
export function practiceMilestone(
  plan: DailyPracticePlan | null,
  count: number,
  submittedAt: string,
  support: SupportLanguage,
): string | null {
  if (!plan || plan.paused || practiceDay(submittedAt) !== plan.day)
    return null;
  const goal = plan.responseGoal;
  if (count === 1)
    return {
      fa: `اولین پاسخ امروز ثبت شد · ۱ از ${goal.toLocaleString("fa")}`,
      en: `First response saved today · 1 of ${goal}`,
      de: `Erste Antwort heute gespeichert · 1 von ${goal}`,
    }[support];
  if (count === goal)
    return {
      fa: `به هدف تمرین امروز رسیدی · ${goal.toLocaleString("fa")} پاسخ ثبت شد`,
      en: `Daily practice goal reached · ${goal} responses saved`,
      de: `Tagesziel erreicht · ${goal} Antworten gespeichert`,
    }[support];
  return null;
}

export function reviewInvitation(
  nextReviewAt: string | null,
  at: string,
  support: SupportLanguage,
): string | null {
  if (!nextReviewAt || !(Date.parse(nextReviewAt) > Date.parse(at)))
    return null;
  const date = new Date(nextReviewAt).toLocaleDateString(support, {
    day: "numeric",
    month: "long",
  });
  return {
    fa: `برای امروز کافی است. ${date} یک جمله را از حافظه بساز.`,
    en: `You can stop here. On ${date}, try a sentence from memory.`,
    de: `Für heute reicht es. Bilde am ${date} einen Satz aus dem Gedächtnis.`,
  }[support];
}
