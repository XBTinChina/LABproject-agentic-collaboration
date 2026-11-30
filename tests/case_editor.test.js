"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {duplicate, leaves, optionsFor} = require("../web/case-editor.js");
const source = require("../studies/xinyi_supplier.json");

test("nested evidence and scores in copied cases are independent", () => {
  const pack = structuredClone(source), base = pack.cases[0];
  const copy = duplicate(pack, base);
  copy.private.manager = "New preference";
  copy.truth.score_by_supplier.A = 99;
  assert.notEqual(copy.private.manager, base.private.manager);
  assert.notEqual(copy.truth.score_by_supplier.A, base.truth.score_by_supplier.A);
  assert.notEqual(duplicate(pack, base).id, copy.id);
});

test("score choices are derived from the protocol without exposing scripts", () => {
  const fields = leaves(source.cases[0].truth);
  assert.deepEqual(optionsFor(source, fields.find(f => f.key === "best_supplier")), ["A", "B", "C"]);
  assert.equal(fields.find(f => f.path.join(".") === "score_by_supplier.A").value, 14);
});
