import { withPlacementLock } from "./automaticity/placement-lock";
import { personalAI } from "./personal-ai";
import { compatibleGrammarEdit } from "./grammar-graph";
import { compatibleTutorEdits } from "./writing-conflicts";
import { normalizeText, tokenizeText, detectTextLanguage } from "./text";
import {
  checkClosedAnswer,
  closedResponseKind,
} from "./automaticity/closed-answer";
import { markedAnswer } from "./automaticity/answer-alignment";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
Object.defineProperty(globalThis, "AutomaticityText", {
  configurable: false,
  enumerable: false,
  writable: false,
  value: Object.freeze({
    personalAI,
    // Web Locks oder gemeinsamer IndexedDB-Mutex; nie ungeschützt schreiben.
    withLearningWriteLock: withPlacementLock,
    // The standalone Grammar Labs must apply the same meaning checks as the API.
    compatibleGrammarEdit,
    compatibleTutorEdits,
    normalizeText,
    tokenizeText,
    detectTextLanguage,
    // The Grammar Labs grade closed answers exactly as the learning path does.
    checkClosedAnswer,
    closedResponseKind,
    markedAnswer,
    buildCorrectionFeedback,
    renderCorrectionFeedback,
  }),
});
export {
  compatibleGrammarEdit,
  compatibleTutorEdits,
  normalizeText,
  tokenizeText,
  detectTextLanguage,
  checkClosedAnswer,
  closedResponseKind,
  markedAnswer,
  buildCorrectionFeedback,
  renderCorrectionFeedback,
};
