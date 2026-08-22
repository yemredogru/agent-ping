const { StorageAdapter } = require('../db/storage_adapter');
const alertService = require('./alert_service');

// Default budget limit per workspace if not configured ($/day)
const DEFAULT_DAILY_BUDGET_USD = 100.0;

// In-memory forecast store fallback
const memoryForecasts = new Map();

/**
 * Calculates predictive token burn rate and estimated budget exhaustion for a workspace
 * @param {string} workspaceId 
 * @param {object} options { hourlyEvents, dailyBudgetUsd, timeWindowHours }
 * @returns {object} Quota forecast object
 */
function calculateQuotaForecast(workspaceId, options = {}) {
  const dailyBudget = parseFloat(options.dailyBudgetUsd || DEFAULT_DAILY_BUDGET_USD);
  const events = options.events || [];
  const windowHours = parseFloat(options.timeWindowHours || 1.0);

  let totalCostInWindow = 0;
  let totalTokensInWindow = 0;

  events.forEach(evt => {
    const cost = evt.metrics?.total_cost_usd || evt.usd_cost || evt.total_cost_usd || 0;
    const tokens = evt.metrics?.total_tokens || evt.total_tokens || 0;
    totalCostInWindow += parseFloat(cost);
    totalTokensInWindow += parseInt(tokens, 10);
  });

  // Calculate hourly burn rate (USD/hr)
  const currentBurnRateUsdPerHour = Number((totalCostInWindow / Math.max(0.1, windowHours)).toFixed(4));
  const projectedDailyCostUsd = Number((currentBurnRateUsdPerHour * 24).toFixed(2));

  let estimatedHoursToExhaustion = null;
  let estimatedBudgetExhaustionAt = null;
  let riskLevel = 'LOW';

  if (currentBurnRateUsdPerHour > 0) {
    estimatedHoursToExhaustion = Number((dailyBudget / currentBurnRateUsdPerHour).toFixed(2));
    const exhaustionTime = new Date(Date.now() + estimatedHoursToExhaustion * 3600 * 1000);
    estimatedBudgetExhaustionAt = exhaustionTime.toISOString();

    if (estimatedHoursToExhaustion <= 2.0 || projectedDailyCostUsd >= dailyBudget * 1.5) {
      riskLevel = 'CRITICAL';
    } else if (estimatedHoursToExhaustion <= 6.0 || projectedDailyCostUsd >= dailyBudget * 1.0) {
      riskLevel = 'HIGH';
    } else if (estimatedHoursToExhaustion <= 12.0 || projectedDailyCostUsd >= dailyBudget * 0.75) {
      riskLevel = 'MEDIUM';
    }
  }

  const forecast = {
    id: `fc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    workspace_id: workspaceId,
    current_burn_rate_usd_per_hour: currentBurnRateUsdPerHour,
    projected_daily_cost_usd: projectedDailyCostUsd,
    daily_budget_usd: dailyBudget,
    estimated_hours_to_exhaustion: estimatedHoursToExhaustion,
    estimated_budget_exhaustion_at: estimatedBudgetExhaustionAt,
    risk_level: riskLevel,
    tokens_in_window: totalTokensInWindow,
    calculated_at: new Date().toISOString()
  };

  memoryForecasts.set(workspaceId, forecast);

  // Dispatch alert if risk level is HIGH or CRITICAL
  if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') {
    try {
      alertService.evaluateAndDispatchAlerts(workspaceId, {
        event_type: 'TOKEN_QUOTA_FORECAST_ALERT',
        risk_level: riskLevel,
        burn_rate: currentBurnRateUsdPerHour,
        projected_daily_cost: projectedDailyCostUsd,
        exhaustion_at: estimatedBudgetExhaustionAt
      });
    } catch (err) {
      console.warn('[ForecastingService] Alert dispatch warning:', err.message);
    }
  }

  return forecast;
}

/**
 * Retrieves the latest quota forecast for a given workspace
 * @param {string} workspaceId 
 */
function getQuotaForecast(workspaceId) {
  if (memoryForecasts.has(workspaceId)) {
    return memoryForecasts.get(workspaceId);
  }

  return {
    workspace_id: workspaceId,
    current_burn_rate_usd_per_hour: 0.0,
    projected_daily_cost_usd: 0.0,
    daily_budget_usd: DEFAULT_DAILY_BUDGET_USD,
    estimated_hours_to_exhaustion: null,
    estimated_budget_exhaustion_at: null,
    risk_level: 'LOW',
    calculated_at: new Date().toISOString()
  };
}

module.exports = {
  calculateQuotaForecast,
  getQuotaForecast,
  DEFAULT_DAILY_BUDGET_USD
};
