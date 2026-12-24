import { describe, it, expect } from 'vitest';
import { normalizeScreeningQuestions } from '../src/models/recruitment.model.js';

describe('Screening Questions Normalization & Backward Compatibility', () => {
  it('normalizes legacy string questions and object questions uniformly', () => {
    const normalized = normalizeScreeningQuestions([
      'What is your notice period?',
      { text: 'Years of experience?', required: true },
      '   ',
      { text: '  ', required: true },
    ]);

    expect(normalized).toEqual([
      { text: 'What is your notice period?', required: false },
      { text: 'Years of experience?', required: true },
    ]);
  });

  it('handles empty or nullish arrays cleanly', () => {
    expect(normalizeScreeningQuestions([])).toEqual([]);
    expect(normalizeScreeningQuestions(undefined)).toEqual([]);
    expect(normalizeScreeningQuestions(null)).toEqual([]);
  });
});
