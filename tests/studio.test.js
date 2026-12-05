"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const SE = require("../web/studio-engine.js");

test("decodeAtlasCode decodes canonical 207-network codes and rejects invalid inputs", () => {
  const star4 = SE.decodeAtlasCode("g4-0007");
  assert.equal(star4.n, 4);
  assert.equal(star4.edgeCount, 3);
  assert.equal(star4.matrix[0][1], true);
  assert.equal(star4.matrix[1][0], true);
  assert.equal(star4.matrix[1][2], false);

  const y5 = SE.decodeAtlasCode("g5-001d");
  assert.equal(y5.n, 5);
  assert.equal(y5.edgeCount, 4);

  const k33 = SE.decodeAtlasCode("g6-0fdc");
  assert.equal(k33.n, 6);
  assert.equal(k33.edgeCount, 9);

  assert.equal(SE.encodeAtlasCode([0, 1, 2, 3], star4.matrix), "g4-0007");
  assert.throws(() => SE.decodeAtlasCode("g7-0001"));
  assert.throws(() => SE.decodeAtlasCode("g3-00ff"));
  assert.throws(() => SE.decodeAtlasCode("bad"));
});

test("all 12 presets compile cleanly with unique step IDs and valid conditions", () => {
  const base = SE.studioExample();
  const roles = [
    ...base.roles,
    {name: "Red-team critic", type: "critic", brief: "Stress-test proposals.", private: ""},
    {name: "Impartial judge", type: "judge", brief: "Adjudicate final choice.", private: ""}
  ];
  for (const preset of SE.PRESETS) {
    const cond = SE.makeConditionFromPreset(preset.id, preset.id, preset.name, roles.length, [0, 1, 2, 3, 4], roles);
    const pack = SE.compileStudio({...base, roles, conditions: [cond]}, "test_" + preset.id);
    assert.equal(pack.id, "test_" + preset.id);
    assert.ok(pack.protocol.length > 0, preset.id);
    const ids = pack.protocol.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length, "Duplicate step ID in " + preset.id);
    assert.equal(Object.keys(pack.conditions)[0], preset.id);
  }
});

test("4-condition heterogeneous variable-role study compiles and preserves extra cases", () => {
  const base = SE.studioExample();
  const roles = [
    ...base.roles,
    {name: "Red-team critic", type: "critic", brief: "Challenge consensus.", private: "Watch for hidden overtime fees."}
  ];
  const c1 = SE.makeConditionFromPreset("open_committee", "open3", "Open 3-role", 4, [0, 1, 2], roles);
  const c2 = SE.makeConditionFromPreset("red_team", "red4", "Red-team 4-role", 4, [0, 1, 2, 3], roles);
  c2.rule = "majority";
  const c3 = SE.makeConditionFromPreset("delphi_anonymous", "delphi", "Anonymous Delphi", 4, [0, 1, 2], roles);
  c3.rule = "unanimity";
  const c4 = SE.makeConditionFromPreset("sequential_chain", "chain_veto", "Chain + Veto", 4, [0, 1, 2, 3], roles);
  c4.rule = "veto";
  c4.vetoHolders = [3];

  const extraCases = [
    {id: "case_1", title: "Case 1", brief: "old", private: {}, truth: {}},
    {id: "case_2", title: "Case 2", brief: "Second venue case", private: {role_1_event_lead: "Extra fact", stale_role: "dropped"}, truth: {expected: "Library hall"}}
  ];
  const pack = SE.compileStudio({...base, roles, conditions: [c1, c2, c3, c4]}, "studio_4cond", extraCases);
  assert.deepEqual(Object.keys(pack.conditions), ["open3", "red4", "delphi", "chain_veto"]);
  assert.equal(pack.cases.length, 2);
  assert.equal(pack.cases[1].id, "case_2");
  assert.equal(pack.cases[1].private.role_1_event_lead, "Extra fact");
  assert.equal("stale_role" in pack.cases[1].private, false);
  assert.ok(pack.protocol.some(s => s.anonymous === true));
  assert.ok(Object.hasOwn(pack.metrics, "group_choice"));
  assert.ok(Object.hasOwn(pack.metrics, "final_disagreement"));
  assert.ok(Object.hasOwn(pack.metrics, "opinion_shift_rate"));
  assert.ok(Object.hasOwn(pack.metrics, "aligned_with_coordinator"));

  const md = SE.generateProtocolMarkdown(pack);
  assert.match(md, /open3/);
  assert.match(md, /run\.py/);
});
