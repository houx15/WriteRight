export function splitParagraphs(text = "") {
  const normalized = String(text).replace(/\r\n/g, "\n").trim();
  if (normalized === "") {
    return [];
  }
  return normalized.split(/\n{2,}/).map((paragraph) => paragraph.trim());
}

export function buildParagraphReview(originalText, proposedText) {
  const originalParagraphs = splitParagraphs(originalText);
  const proposedParagraphs = splitParagraphs(proposedText);
  const changes = [];
  const length = Math.max(originalParagraphs.length, proposedParagraphs.length);

  for (let index = 0; index < length; index += 1) {
    const original = originalParagraphs[index];
    const proposed = proposedParagraphs[index];
    let type = "unchanged";
    let decision = "accept";

    if (original === undefined) {
      type = "inserted";
      decision = "pending";
    } else if (proposed === undefined) {
      type = "deleted";
      decision = "pending";
    } else if (original !== proposed) {
      type = "modified";
      decision = "pending";
    }

    changes.push({
      id: `change-${index + 1}`,
      index,
      type,
      original: original ?? null,
      proposed: proposed ?? null,
      decision,
    });
  }

  return {
    originalText: String(originalText ?? ""),
    proposedText: String(proposedText ?? ""),
    changes,
  };
}

export function setChangeDecision(review, changeId, decision) {
  if (decision !== "accept" && decision !== "reject") {
    throw new Error("decision must be either accept or reject");
  }

  return {
    ...review,
    changes: review.changes.map((change) => {
      if (change.id !== changeId || change.type === "unchanged") {
        return change;
      }
      return {
        ...change,
        decision,
      };
    }),
  };
}

export function materializeReviewedText(review) {
  const paragraphs = [];

  for (const change of review.changes) {
    if (change.type === "unchanged") {
      if (change.original !== null) {
        paragraphs.push(change.original);
      }
      continue;
    }

    if (change.type === "modified") {
      paragraphs.push(change.decision === "accept" ? change.proposed : change.original);
      continue;
    }

    if (change.type === "inserted") {
      if (change.decision === "accept" && change.proposed !== null) {
        paragraphs.push(change.proposed);
      }
      continue;
    }

    if (change.type === "deleted") {
      if (change.decision !== "accept" && change.original !== null) {
        paragraphs.push(change.original);
      }
    }
  }

  return paragraphs.join("\n\n");
}
