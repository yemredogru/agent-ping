const { calculateTokenCost, MODEL_PRICING_TABLE } = require('../src/pricing/token_calculator');

describe('Token Pricing Calculator Unit Tests (Agent-Ping v1.4.0)', () => {
  test('calculates correct cost for OpenAI gpt-4o', () => {
    // gpt-4o: prompt $2.50 / 1M, completion $10.00 / 1M
    const res = calculateTokenCost('gpt-4o', 1000000, 1000000);
    expect(res.promptCostUsd).toBe(2.50);
    expect(res.completionCostUsd).toBe(10.00);
    expect(res.totalCostUsd).toBe(12.50);
    expect(res.totalTokens).toBe(2000000);
  });

  test('calculates correct cost for Anthropic claude-3-5-sonnet', () => {
    // claude-3-5-sonnet: prompt $3.00 / 1M, completion $15.00 / 1M
    const res = calculateTokenCost('openrouter/anthropic/claude-3.5-sonnet', 1250, 420);
    // prompt: 1250 / 1000000 * 3.00 = 0.00375
    // completion: 420 / 1000000 * 15.00 = 0.0063
    expect(res.promptCostUsd).toBe(0.00375);
    expect(res.completionCostUsd).toBe(0.0063);
    expect(res.totalCostUsd).toBe(0.01005);
  });

  test('handles local models zero cost pricing', () => {
    const res = calculateTokenCost('local-model', 50000, 20000);
    expect(res.promptCostUsd).toBe(0);
    expect(res.completionCostUsd).toBe(0);
    expect(res.totalCostUsd).toBe(0);
  });

  test('handles zero / negative / missing token inputs gracefully', () => {
    const res = calculateTokenCost('gpt-4o-mini', -100, undefined);
    expect(res.promptCostUsd).toBe(0);
    expect(res.completionCostUsd).toBe(0);
    expect(res.totalCostUsd).toBe(0);
  });
});
