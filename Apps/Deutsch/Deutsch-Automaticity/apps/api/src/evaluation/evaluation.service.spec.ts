import { afterEach, describe, expect, it, mock } from 'bun:test';

import { EvaluationService } from './evaluation.service';

const grammar = {
  title: 'Perfekt',
  rule: 'Das Perfekt besteht aus Hilfsverb und Partizip II.',
  examples: ['Ich bin gegangen.'],
};

describe('EvaluationService', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('never treats a malformed provider response as a completed check', async () => {
    for (const data of [
      { matches: [], warnings: { incompleteResults: true } },
      { matches: [], warnings: { incompleteResults: 0 } },
      { matches: [], warnings: 'incomplete' },
      {},
      { matches: null },
      { matches: [{ offset: 4, length: -1 }] },
    ]) {
      globalThis.fetch = mock(() =>
        Promise.resolve(Response.json(data)),
      ) as unknown as typeof fetch;
      const report = await new EvaluationService().evaluate({
        text: 'Ich bin nach Berlin gegangen.',
        grammar,
        kind: 'free',
      });
      expect(report.verified).toBe(false);
      expect(report.ok).toBe(false);
      expect(report.online).toBe(false);
      expect(report.practiceReady).toBe(false);
      expect(report.accuracyScore).toBeNull();
    }
  });

  it('uses LanguageTool matches with an unambiguous replacement', async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(
        Response.json({
          matches: [
            {
              offset: 4,
              length: 4,
              message: 'Möglicher Tippfehler',
              replacements: [{ value: 'bin' }],
              rule: { issueType: 'misspelling' },
            },
          ],
        }),
      ),
    ) as unknown as typeof fetch;

    const report = await new EvaluationService().evaluate({
      text: 'Ich binn gegangen.',
      grammar,
      kind: 'free',
    });

    expect(report.online).toBe(true);
    expect(report.corrected).toBe('Ich bin gegangen.');
    expect(report.ok).toBe(false);
  });

  it('returns useful offline feedback without falsely passing', async () => {
    globalThis.fetch = mock(() =>
      Promise.reject(new Error('offline')),
    ) as unknown as typeof fetch;

    const report = await new EvaluationService().evaluate({
      text: 'Ich habe gegangen.',
      grammar,
      kind: 'free',
    });

    expect(report.online).toBe(false);
    expect(report.corrected).toBe('Ich bin gegangen.');
    expect(report.ok).toBe(false);
    expect(report.networkError).toContain('offline');
  });
});

it('keeps a truncated online response unscored', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response('{')) as unknown as typeof fetch;
    const report = await new EvaluationService().evaluate({
      text: 'Ich bin gegangen.',
      grammar,
      kind: 'free',
    });
    expect(report.verified).toBe(false);
    expect(report.accuracyScore).toBeNull();
    expect(report.practiceReady).toBe(false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
