import { expect, test } from "bun:test";
import { HUMAN_SPEECH_LESSONS, humanSpeechQuestions } from "./human-speech";
import {
  HumanSpeechAnswers,
  HumanSpeechTakePair,
  mountHumanSpeechPractice,
} from "./human-speech-panel";
import { readReceptivePractice } from "./receptive-practice";

const question = humanSpeechQuestions(HUMAN_SPEECH_LESSONS[0]!)[0]!;

test("human listening answers keep an explicit wrong choice through rerenders and schedule checked review", () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const answers = new HumanSpeechAnswers(() => store);
  const wrong = question.options.find(
    (option) => option.id !== question.correctId,
  )!;
  expect(answers.read(question).selectedId).toBe("");
  answers.select(question, wrong.id, 100);
  expect(answers.read(question).selectedId).toBe(wrong.id);
  expect(answers.check(question, 200).outcome).toBe("try_again");
  expect(readReceptivePractice(store, question)?.dueAt).toBe(200);
  expect(new HumanSpeechAnswers(() => store).read(question).selectedId).toBe(
    wrong.id,
  );
  answers.select(question, question.correctId, 300);
  expect(answers.check(question, 400).outcome).toBe("correct");
  expect(readReceptivePractice(store, question)?.dueAt).toBe(86400400);
  expect(readReceptivePractice(store, question)?.attempts).toHaveLength(2);
});

test("blocked or full storage preserves choices and feedback in the live session", () => {
  for (const access of [
    () => {
      throw new Error("blocked");
    },
    () => ({
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    }),
  ]) {
    const answers = new HumanSpeechAnswers(access);
    answers.select(question, question.correctId, 1);
    expect(answers.check(question, 2)).toMatchObject({
      selectedId: question.correctId,
      outcome: "correct",
      saved: false,
    });
    expect(answers.read(question).selectedId).toBe(question.correctId);
    expect(answers.read(question).saved).toBe(false);
  }
});

test("a new question revision cannot inherit an old correct response and invalid options never save", () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const answers = new HumanSpeechAnswers(() => store);
  answers.select(question, question.correctId, 1);
  answers.check(question, 2);
  expect(
    answers.read({ ...question, revision: "another-revision" }).selectedId,
  ).toBe("");
  answers.select(question, "invented-option", 3);
  expect(answers.read(question).selectedId).toBe(question.correctId);
});

test("the first take is kept only by an explicit choice and never overwritten by a later recording", () => {
  let count = 0;
  const revoked: string[] = [];
  const pair = new HumanSpeechTakePair({
    createObjectURL: () => `blob:take-${++count}`,
    revokeObjectURL: (url) => void revoked.push(url),
  });
  pair.replace(new Blob(["first audio"]));
  expect(pair.firstUrl).toBeNull();
  expect(pair.currentUrl).toBe("blob:take-1");
  expect(pair.keepFirst()).toBe(true);
  const first = pair.firstUrl;
  pair.replace(new Blob(["second audio"]));
  expect(pair.firstUrl).toBe(first);
  expect(revoked).toContain("blob:take-1");
  expect(pair.keepFirst()).toBe(false);
  pair.clear();
  expect(pair.firstUrl).toBeNull();
  expect(pair.currentUrl).toBeNull();
  expect(new Set(revoked).size).toBe(3);
});

test("an empty or missing recording cannot become a comparison take", () => {
  const pair = new HumanSpeechTakePair({
    createObjectURL: () => "blob:unused",
    revokeObjectURL: () => {},
  });
  expect(pair.keepFirst()).toBe(false);
  pair.replace(new Blob());
  expect(pair.currentUrl).toBeNull();
  expect(typeof mountHumanSpeechPractice).toBe("function");
});

test("an object URL failure retains the previous take and cannot create a false comparison", () => {
  let failing = false;
  const revoked: string[] = [];
  const pair = new HumanSpeechTakePair({
    createObjectURL: () => {
      if (failing) throw new Error("object URL unavailable");
      return "blob:preserved";
    },
    revokeObjectURL: (url) => void revoked.push(url),
  });
  pair.replace(new Blob(["original"]));
  failing = true;
  expect(pair.replace(new Blob(["replacement"]))).toBe(false);
  expect(pair.currentUrl).toBe("blob:preserved");
  expect(pair.keepFirst()).toBe(false);
  expect(pair.firstUrl).toBeNull();
  expect(revoked).toEqual([]);
  pair.clear();
});
