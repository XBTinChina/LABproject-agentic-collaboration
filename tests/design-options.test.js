"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const options = require("../web/design-options.js");

function pack(id) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "studies", id + ".json"), "utf8"));
}

test("ideas suggest matching mechanisms and keep every draft selectable", () => {
  const examples = [
    ["Does an early or late manager preference affect supplier selection?", "preference_timing"],
    ["Does an independent reviewer encourage speaking up after punishment?", "reporting_route"],
    ["Will staff handover change which appointments are completed?", "staff_handover"],
    ["What happens to distributed evidence in open discussion?", "discussion_route"],
    ["Do teams choose differently when the office is too warm?", "manual"],
    ["Do supplier decisions depend on whether it is a Friday?", "manual"],
  ];
  for (const [idea, expected] of examples) {
    const drafts = options.suggest(idea);
    assert.equal(drafts[0].id, expected);
    assert.equal(new Set(drafts.map(c => c.id)).size, 5);
    for (const draft of drafts) {
      for (const field of options.fields) assert.ok(draft[field.key].length, field.key);
    }
  }
});

test("primary outcomes exist in the corresponding runnable pack", () => {
  for (const [id, scores] of [["preference_timing", ["corrected_mistaken_preference"]], ["staff_handover", ["goal_completed", "planning_completed"]], ["reporting_route", ["any_report"]]]) {
    const card = options.byId(id);
    const study = pack(card.template);
    for (const name of scores) {
      assert.ok(Object.hasOwn(study.metrics, name));
      assert.ok(card.outcome.includes(name));
    }
  }
});

test("unsupported manipulations remain visibly manual even in a familiar setting", () => {
  const cards = options.suggest("What happens if we vary team size on supplier selection tasks?");
  assert.equal(cards[0].id, "manual");
  assert.equal(cards[0].template, null);
  assert.match(cards[0].contrast, /small and large/);
  assert.equal(options.suggest("Does changing model temperature alter supplier decisions?")[0].id, "manual");
  assert.equal(options.byId("nonexistent"), null);
});

test("edits and researcher ideas do not leak into later or unrelated drafts", () => {
  const first = options.suggest("Does a fictional badge change cooperation?");
  first[0].outcome = "Edited";
  assert.notEqual(options.byId("manual").outcome, "Edited");
  assert.notEqual(options.byId("manual").question, first[0].question);
  assert.ok(first.filter(c => c.id !== "manual").every(c => !JSON.stringify(c).includes("badge")));
});
