const METRIC_KEYS = [
  "suggestion_created",
  "suggestion_accepted",
  "suggestion_rejected",
];

export function createMetricsState() {
  return {
    suggestion_created: 0,
    suggestion_accepted: 0,
    suggestion_rejected: 0,
  };
}

export function incrementMetric(metrics, metricKey) {
  if (!METRIC_KEYS.includes(metricKey)) {
    return metrics;
  }
  return {
    ...metrics,
    [metricKey]: (metrics[metricKey] || 0) + 1,
  };
}

export function getAcceptanceRatio(metrics) {
  const accepted = metrics.suggestion_accepted || 0;
  const rejected = metrics.suggestion_rejected || 0;
  const total = accepted + rejected;
  if (total === 0) {
    return 0;
  }
  return accepted / total;
}

export function isAiActionAllowed({ online }) {
  return Boolean(online);
}

