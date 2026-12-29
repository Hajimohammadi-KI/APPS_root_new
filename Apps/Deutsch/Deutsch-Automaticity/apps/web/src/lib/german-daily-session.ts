import "../../public/device-access/german-daily-session.js";

export interface DailySession {
  sessionDay: string;
  completedActivities: number[];
  mistakes: Record<string, unknown>[];
  pastSessions?: Record<string, unknown>[];
  [key: string]: unknown;
}

export const germanDailySession = (
  globalThis as unknown as {
    GermanDailySession: {
      key: string;
      validActivity(value: number): boolean;
      read(store: Pick<Storage, "getItem">, now?: Date): DailySession;
      update(
        store: Pick<Storage, "getItem" | "setItem">,
        change: (previous: DailySession) => DailySession,
        now?: Date,
      ): Promise<DailySession>;
    };
  }
).GermanDailySession;
