import { resolve } from "node:path";
import {
  personalWritingStudy,
  readStudyJSON,
  type ObservationRequest,
} from "./lib/personal-study-observations";
import { loadRepresentativeRuntime } from "./lib/representative-model-candidate";
import {
  PERSONAL_STUDY_PHASES,
  personalStudyReadiness,
  freezePersonalStudy,
  personalStudyStatus,
  currentPersonalStudyStatus,
  deliverPersonalStudyForm,
  writeFrozenPersonalStudy,
  withdrawPersonalStudy,
  writePersonalStudyDelivery,
  type PersonalStudyPhase,
  type DeliveryContext,
} from "./lib/personal-study-setup";

const root = resolve(import.meta.dir, "..");
const args = Bun.argv.slice(2);
const now = new Date().toISOString();
const option = (name: string) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
// Validate private files before reading them, including both independent review packets.
const json = (path: string) => readStudyJSON(resolve(root, path));
const actions = [
  "--empty",
  "--freeze",
  "--status",
  "--deliver",
  "--withdraw",
  "--template",
  "--record",
  "--report",
].filter((action) => args.includes(action));
if (actions.length !== 1)
  throw Error(
    "Choose --empty, --freeze <draft.json> --catalog <private-catalog.json>, --status <frozen.json>, --withdraw <frozen.json>, or a private study action. Use --deliver|--template|--record|--report <frozen.json> --catalog <catalog.json> --context <live-consent.json>. Delivery and template require --phase pre|post|day7|day30. Record requires --first <teacher.json> --second <independent-reviewer.json>.",
  );
const action = actions[0]!;
if (action === "--empty")
  console.log(JSON.stringify(personalStudyReadiness(), null, 2));
else {
  const path = option(action);
  if (!path || path.startsWith("--"))
    throw Error("An explicit private input file is required");
  const input = await json(path);
  if (action === "--status")
    console.log(
      JSON.stringify(await currentPersonalStudyStatus(root, input), null, 2),
    );
  else if (action === "--withdraw")
    console.log(
      JSON.stringify({
        status: "consent_withdrawn",
        path: await withdrawPersonalStudy(root, input, now),
        automaticMasteryGranted: false,
        causalBenefitEstablished: false,
      }),
    );
  else {
    const catalogPath = option("--catalog");
    if (!catalogPath || catalogPath.startsWith("--"))
      throw Error(
        "A private independently reviewed catalog is required; --empty reports missing preparation without creating a plan",
      );
    const catalog = await json(catalogPath);
    const { packs } = await loadRepresentativeRuntime(root);
    if (action === "--freeze") {
      const frozen = await freezePersonalStudy(
        root,
        input,
        catalog,
        packs,
        now,
      );
      console.log(
        JSON.stringify(
          {
            path: await writeFrozenPersonalStudy(root, frozen),
            status: personalStudyStatus(frozen),
          },
          null,
          2,
        ),
      );
    } else {
      const phase = option("--phase");
      const contextPath = option("--context");
      if (
        ((action === "--deliver" || action === "--template") &&
          !PERSONAL_STUDY_PHASES.includes(phase as PersonalStudyPhase)) ||
        !contextPath ||
        contextPath.startsWith("--")
      )
        throw Error(
          "Private actions require a fresh current consent context file, plus an exact phase for delivery or template",
        );
      const context = (await json(contextPath)) as DeliveryContext;
      // Separate blank copies allow independent marking without printing identities or participant responses.
      if (action !== "--deliver") {
        let request: ObservationRequest;
        if (action === "--record") {
          const first = option("--first"),
            second = option("--second");
          if (
            !first ||
            !second ||
            first.startsWith("--") ||
            second.startsWith("--") ||
            resolve(root, first) === resolve(root, second)
          )
            throw Error(
              "Supply two different files with --first <teacher.json> --second <independent-reviewer.json>",
            );
          // Validate paths now but defer both reads so expired or withdrawn consent prevents file access.
          request = async () => ({
            kind: "record",
            first: await json(first),
            second: await json(second),
          });
        } else
          request =
            action === "--template"
              ? { kind: "template", phase: phase as PersonalStudyPhase }
              : { kind: "report" };
        const summary = await personalWritingStudy(
          root,
          input,
          catalog,
          packs,
          now,
          context,
          request,
        );
        console.log(
          JSON.stringify(
            {
              ...summary,
              instructions:
                action === "--template"
                  ? "Keep the original blank unchanged. Give each reviewer a copy. Label each writing with its responseCode offline. Both reviewers fill reviewerId, role, reviewedAt, independent=true and verdicts correct/error/assisted/uncertain/missing. The registered teacher confirms the session and actual training after baseline. List otherTargetActivities since training as {at,constructionId,kind}, excluding these study forms. The second reviewer sets session=null. Use ISO timestamps with a time zone. Never attach text or audio."
                  : undefined,
            },
            null,
            2,
          ),
        );
      } else {
        const delivery = await deliverPersonalStudyForm(
          root,
          input,
          catalog,
          packs,
          phase as PersonalStudyPhase,
          now,
          context,
        );
        console.log(
          JSON.stringify({
            status: "due_teacher_form_written_privately",
            path: await writePersonalStudyDelivery(root, input, delivery),
            evaluationPerformed: false,
            automaticMasteryGranted: false,
            causalBenefitEstablished: false,
          }),
        );
      }
    }
  }
}
