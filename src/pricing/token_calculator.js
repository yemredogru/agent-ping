/**
 * Pricing rates per 1,000,000 tokens (USD)
 */
const MODEL_PRICING_TABLE = {
  // OpenAI
  'gpt-4o': { prompt: 2.50, completion: 10.00 },
  'gpt-4o-mini': { prompt: 0.15, completion: 0.60 },
  'gpt-4-turbo': { prompt: 10.00, completion: 30.00 },
  'gpt-3.5-turbo': { prompt: 0.50, completion: 1.50 },
  
  // Anthropic
  'claude-3-5-sonnet': { prompt: 3.00, completion: 15.00 },
  'claude-3-opus': { prompt: 15.00, completion: 75.00 },
  'claude-3-haiku': { prompt: 0.25, completion: 1.25 },
  
  // OpenRouter / Meta / Local
  'openrouter/anthropic/claude-3.5-sonnet': { prompt: 3.00, completion: 15.00 },
  'meta-llama/llama-3.1-405b-instruct': { prompt: 3.00, completion: 3.00 },
  'meta-llama/llama-3.1-70b-instruct': { prompt: 0.35, completion: 0.40 },
  'local-model': { prompt: 0.00, completion: 0.00 },
};

/**
 * Calculates USD cost for given model and token counts.
 * @param {string} model 
 * @param {number} promptTokens 
 * @param {number} completionTokens 
 * @returns {object} { promptCostUsd, completionCostUsd, totalCostUsd }
 */
function calculateTokenCost(model, promptTokens = 0, completionTokens = 0) {
  const pTokens = Math.max(0, parseInt(promptTokens, 10) || 0);
  const cTokens = Math.max(0, parseInt(completionTokens, 10) || 0);
  
  const normalizedModel = (model || '').toLowerCase().trim();
  
  let rates = MODEL_PRICING_TABLE[normalizedModel];
  if (!rates) {
    // Partial match lookup
    const foundKey = Object.keys(MODEL_PRICING_TABLE).find(key => normalizedModel.includes(key));
    rates = foundKey ? MODEL_PRICING_TABLE[foundKey] : { prompt: 1.00, completion: 3.00 }; // fallback default rate
  }

  const promptCostUsd = (pTokens / 1_000_000) * rates.prompt;
  const completionCostUsd = (cTokens / 1_000_000) * rates.completion;
  const totalCostUsd = promptCostUsd + completionCostUsd;

  return {
    promptCostUsd: Number(promptCostUsd.toFixed(6)),
    completionCostUsd: Number(completionCostUsd.toFixed(6)),
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    totalTokens: pTokens + cTokens
  };
}

module.exports = {
  calculateTokenCost,
  MODEL_PRICING_TABLE
};
