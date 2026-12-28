import { startLearner } from "./writing-pilot-learner";
import { startTeacher } from "./writing-pilot-teacher";
import { language } from "./writing-pilot-dom";
import { writingHost } from "../writing-pilot-contract";

// Only the protected document picks the teacher presentation. The API still
// verifies a signed teacher session on every read and decision.
if (location.host === writingHost(language)) {
  if (document.body.dataset.mode === "teacher") startTeacher();
  else startLearner();
}
