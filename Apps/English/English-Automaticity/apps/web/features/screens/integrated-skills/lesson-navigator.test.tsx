import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { getIntegratedSkillsLevel } from "@grammar/content";
import { LessonNavigator } from "./lesson-navigator";
test("recorded activity is distinguished from assessed performance and goals are not shown as passed", () => {
  const level = getIntegratedSkillsLevel("A1");
  const unit = level.units[0];
  if (!unit) throw new Error("A1 unit missing");
  const noop = () => {};
  const html = renderToStaticMarkup(
    <LessonNavigator
      level={level}
      unit={unit}
      skill="listening"
      visibleSkills={["listening"]}
      visibleUnitIds={[unit.id]}
      missionMode="standard"
      levelProgress={14}
      completedInLevel={1}
      levelStepCount={336}
      toggleVisibleSkill={noop}
      setMissionMode={noop}
      chooseLevel={noop}
      chooseUnit={noop}
      chooseSkill={noop}
    />,
  );
  expect(html).toContain("Recorded practice");
  expect(html).toContain("14% level activity");
  expect(html).toContain("does not assess correctness or retention");
  expect(html).not.toContain("Level quality gate");
  expect(html).not.toContain("14% level evidence");
});
