import test from "node:test";
import assert from "node:assert/strict";

import {
  splitParagraphs,
  buildParagraphReview,
  setChangeDecision,
  materializeReviewedText,
} from "../src/core/paragraph-review.js";

test("splitParagraphs separates paragraphs by blank lines", () => {
  const paragraphs = splitParagraphs("A\n\nB\n\n\nC");
  assert.deepEqual(paragraphs, ["A", "B", "C"]);
});

test("buildParagraphReview marks modified and inserted paragraphs", () => {
  const review = buildParagraphReview(
    "Opening paragraph.\n\nSecond paragraph.",
    "Opening paragraph updated.\n\nSecond paragraph.\n\nThird paragraph.",
  );

  assert.equal(review.changes.length, 3);
  assert.equal(review.changes[0].type, "modified");
  assert.equal(review.changes[1].type, "unchanged");
  assert.equal(review.changes[2].type, "inserted");
});

test("materializeReviewedText keeps original text until changes are accepted", () => {
  const review = buildParagraphReview("A\n\nB", "A changed\n\nB");
  const pendingText = materializeReviewedText(review);
  assert.equal(pendingText, "A\n\nB");

  const accepted = setChangeDecision(review, review.changes[0].id, "accept");
  const acceptedText = materializeReviewedText(accepted);
  assert.equal(acceptedText, "A changed\n\nB");
});

test("rejecting deletion keeps original paragraph", () => {
  const review = buildParagraphReview("A\n\nB", "A");
  const deletion = review.changes.find((change) => change.type === "deleted");
  assert.notEqual(deletion, undefined);
  const rejected = setChangeDecision(review, deletion.id, "reject");
  assert.equal(materializeReviewedText(rejected), "A\n\nB");
});
