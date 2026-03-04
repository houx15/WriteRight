import test from "node:test";
import assert from "node:assert/strict";

import {
  createMetricsState,
  getAcceptanceRatio,
  incrementMetric,
  isAiActionAllowed,
} from "../src/core/metrics.js";

test("ai action is blocked while offline", () => {
  assert.equal(isAiActionAllowed({ online: false }), false);
  assert.equal(isAiActionAllowed({ online: true }), true);
});

test("suggestion acceptance ratio is tracked from accepted and rejected counters", () => {
  let metrics = createMetricsState();
  metrics = incrementMetric(metrics, "suggestion_created");
  metrics = incrementMetric(metrics, "suggestion_accepted");
  metrics = incrementMetric(metrics, "suggestion_created");
  metrics = incrementMetric(metrics, "suggestion_rejected");
  metrics = incrementMetric(metrics, "suggestion_created");
  metrics = incrementMetric(metrics, "suggestion_rejected");

  assert.equal(getAcceptanceRatio(metrics), 1 / 3);
});

