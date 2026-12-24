import { b2Receptive } from "./level-receptive-b2";
import { c1Receptive } from "./level-receptive-c1";
import type {
  GroundedDetailCheck,
  LevelReceptiveMaterial,
} from "./level-receptive-types";

const authoredMaterials = { ...b2Receptive, ...c1Receptive };

/** جای گزینهٔ درست بین واحدها تغییر می‌کند؛ متن و شاهدِ پاسخ دست‌نخورده می‌مانند. */
function rotateChecks(
  checks: readonly GroundedDetailCheck[],
  shift: number,
): readonly GroundedDetailCheck[] {
  return checks.map((check) => {
    const ordered = [
      ...check.options.slice(shift),
      ...check.options.slice(0, shift),
    ];
    return {
      ...check,
      correctId: String(
        ordered.findIndex((option) => option.id === check.correctId),
      ),
      options: ordered.map((option, index) => ({
        id: String(index),
        label: option.label,
      })),
    };
  });
}

/** شناسهٔ واحد حفظ می‌شود؛ نسخهٔ محتوا، انتخاب‌ها و پاسخ‌های قدیمی را جدا نگه می‌دارد. */
export const levelReceptive: Readonly<Record<string, LevelReceptiveMaterial>> =
  Object.fromEntries(
    Object.entries(authoredMaterials).map(
      ([id, material]): [string, LevelReceptiveMaterial] => {
        const shift =
          Array.from(id).reduce(
            (sum, letter) => sum + letter.charCodeAt(0),
            0,
          ) % 3;
        return [
          id,
          {
            ...material,
            checks: {
              reading: rotateChecks(material.checks.reading, shift),
              listening: rotateChecks(
                material.checks.listening,
                (shift + 1) % 3,
              ),
            },
          },
        ];
      },
    ),
  );
