import "../public/device-access/daily-session.js";

type Session = {
	sessionDay: string;
	completedActivities: number[];
	mistakes: Record<string, unknown>[];
	[key: string]: unknown;
};
export const englishDailySession = (
	globalThis as typeof globalThis & {
		EnglishDailySession: {
			read(store: Pick<Storage, "getItem">, now?: Date): Session;
			update(
				store: Pick<Storage, "getItem" | "setItem">,
				change: (previous: Session) => Session,
				now?: Date,
			): Promise<Session>;
			validActivity(value: number): boolean;
		};
	}
).EnglishDailySession;
