// Points for a correct finding, by difficulty.
const POINTS = { easy: 1, medium: 2, hard: 3 };
const FALSE_ALARM = 0.5;

// flags:     [{ targetId: "JE-010", assertion: "Accuracy" }, ...]
// answerKey: the contents of data/answer-key.json
export function scoreAudit(flags, answerKey) {
  let score = 0;
  const caught = [];          // ids of errors found with the right assertion
  const wrongAssertion = [];  // ids of errors found with the wrong assertion
  const falseAlarms = [];     // targetIds of correct items that were flagged

  for (const flag of flags) {
    const error = answerKey.errors.find((err) => err.targetId === flag.targetId || err.alsoTargets?.includes(flag.targetId));// 1. Find the error in answerKey.errors that this flag points to.
    //    A flag matches an error's targetId, or any id in its alsoTargets list
    //    (not every error has that list).

    if (error === undefined) {
      falseAlarms.push(flag.targetId);
      score -= FALSE_ALARM;
      continue;
    }// 2. If there is no such error, it is a false alarm.

    if (error.assertion === flag.assertion || error.alsoAccepted?.includes(flag.assertion)) {
      if (!caught.includes(error.id)) {
        caught.push(error.id); // 3. If the assertion matches, add the error's id to caught.
        score += POINTS[error.level];
      }
    } else {
      wrongAssertion.push(error.id); // 4. If the assertion does not match, add the error's id to wrongAssertion.
    }
  }

  // 5. List the ids of errors that were never flagged.
  const missed = answerKey.errors.filter((err) => !caught.includes(err.id) && !wrongAssertion.includes(err.id)).map((err) => err.id);

  return { score, caught, wrongAssertion, falseAlarms, missed };
}
