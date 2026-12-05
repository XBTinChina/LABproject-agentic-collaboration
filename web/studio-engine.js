/* Pure Team Structure Studio compiler, preset library, and 207-network atlas math.
 * Runs both in the browser (window.StudioEngine) and in Node.js (module.exports). */
(() => {
  "use strict";

  const ROLE_TYPES = [
    {id: "leader", label: "Leader / Coordinator", color: "#155246"},
    {id: "member", label: "Team Member", color: "#275b78"},
    {id: "middle", label: "Middle Manager / Liaison", color: "#945a1e"},
    {id: "critic", label: "Devil's Advocate / Critic", color: "#9c2f2f"},
    {id: "judge", label: "Independent Judge", color: "#5c3f84"}
  ];

  const ROUND_TYPES = [
    {id: "opening", label: "Independent opening", delivers: true,
      hint: "Active participants state initial stances before seeing peer messages, then deliver along outgoing links."},
    {id: "exchange", label: "Discussion / relay round", delivers: true,
      hint: "Participants read delivered messages, respond to evidence or objections, and deliver along outgoing links."},
    {id: "leader_frame", label: "Coordinator framing", delivers: true,
      hint: "Only the coordinator speaks and sends a framing message to outgoing neighbors (models early vs. late anchoring)."},
    {id: "critique", label: "Adversarial critique / Red-team", delivers: true,
      hint: "Active critics (or non-coordinators if no critic is designated) challenge current proposals along outgoing links."},
    {id: "rebuttal", label: "Rebuttal & revision", delivers: true,
      hint: "Participants respond to critiques and revise their recommendations along outgoing links."},
    {id: "private_check", label: "Private belief check (no delivery)", delivers: false,
      hint: "Everyone records a private stance without sending it to anyone (separates private belief from public compliance)."},
    {id: "solo_reflect", label: "Independent reflection (no delivery)", delivers: false,
      hint: "Participants reflect silently without communication (models intermittent contact breaks)."}
  ];

  const DECISION_RULES = [
    {id: "leader", label: "Signatory decides alone",
      hint: "Only the designated signatory makes the binding final decision after the discussion rounds."},
    {id: "judge", label: "Independent judge adjudicates",
      hint: "The designated signatory/judge observes incoming arguments and makes the binding final ruling."},
    {id: "vote", label: "Private plurality vote",
      hint: "Every active participant casts a sealed final ballot; most votes wins (tie-breaker resolves ties)."},
    {id: "majority", label: "Strict majority (> 50%) or no decision",
      hint: "Requires strictly more than half of active ballots; otherwise scores as 'no_decision'."},
    {id: "unanimity", label: "Unanimity (100% consensus) or no decision",
      hint: "Requires every active participant to agree on the same option; otherwise scores as 'no_decision'."},
    {id: "veto", label: "Proposal + veto clearance",
      hint: "Signatory proposes a final option; each designated veto holder privately votes Approve or Veto."}
  ];

  const ATLAS_FAMOUS = [
    {code: "g4-0007", label: "g4-0007 · 4-node Star (K1,3)"},
    {code: "g4-000d", label: "g4-000d · 4-node Path / Chain (P4)"},
    {code: "g4-001e", label: "g4-001e · 4-node Ring / Cycle (C4)"},
    {code: "g5-001d", label: "g5-001d · 5-node Y-network (Leavitt)"},
    {code: "g5-01ef", label: "g5-01ef · 5-node Wheel with rim (W5)"},
    {code: "g6-1713", label: "g6-1713 · 6-node Two triangles + bridge"},
    {code: "g6-1bbc", label: "g6-1bbc · 6-node Triangular prism"},
    {code: "g6-0fdc", label: "g6-0fdc · 6-node Bipartite (K3,3)"},
    {code: "g6-3dfe", label: "g6-3dfe · 6-node Octahedron"}
  ];

  function emptyMatrix(n) {
    return Array.from({length: n}, () => Array(n).fill(false));
  }

  function cloneMatrix(m) {
    return m.map(row => row.slice());
  }

  function resizeMatrix(matrix, n) {
    const out = emptyMatrix(n);
    const oldN = Array.isArray(matrix) ? matrix.length : 0;
    for (let i = 0; i < Math.min(oldN, n); i++) {
      for (let j = 0; j < Math.min((matrix[i] || []).length, n); j++) {
        out[i][j] = i !== j && Boolean(matrix[i][j]);
      }
    }
    return out;
  }

  function makeEdgesForActive(totalRoles, active, pairList, symmetric = true) {
    const m = emptyMatrix(totalRoles);
    for (const [aPos, bPos] of pairList) {
      const u = active[aPos], v = active[bPos];
      if (u === undefined || v === undefined || u === v) continue;
      m[u][v] = true;
      if (symmetric) m[v][u] = true;
    }
    return m;
  }

  function buildPresetEdges(presetId, totalRoles, activeRoles, roles) {
    const active = activeRoles.slice();
    const k = active.length;
    const m = emptyMatrix(totalRoles);
    if (k < 2) return m;
    const leaderPos = Math.max(0, active.findIndex(i => roles[i]?.type === "leader"));
    const judgePos = active.findIndex(i => roles[i]?.type === "judge");
    const criticPos = active.findIndex(i => roles[i]?.type === "critic");
    const hub = active[leaderPos];

    if (presetId === "open_committee" || presetId === "delphi_anonymous" || presetId === "leader_anchoring" || presetId === "red_team") {
      for (const u of active) for (const v of active) if (u !== v) m[u][v] = true;
      return m;
    }
    if (presetId === "hub_spoke") {
      for (const u of active) {
        if (u === hub) continue;
        m[hub][u] = true; m[u][hub] = true;
      }
      return m;
    }
    if (presetId === "consultation_instar") {
      const target = judgePos >= 0 ? active[judgePos] : hub;
      for (const u of active) if (u !== target) m[u][target] = true;
      return m;
    }
    if (presetId === "hierarchy_3tier") {
      if (k <= 3) {
        for (let p = 0; p < k - 1; p++) {
          m[active[p]][active[p + 1]] = true;
          m[active[p + 1]][active[p]] = true;
        }
        return m;
      }
      // Binary-like 3-tier tree rooted at active[leaderPos]
      const ordered = [active[leaderPos], ...active.filter((_, idx) => idx !== leaderPos)];
      const mids = k >= 5 ? [ordered[1], ordered[2]] : [ordered[1]];
      for (const mid of mids) { m[ordered[0]][mid] = true; m[mid][ordered[0]] = true; }
      const leaves = ordered.slice(1 + mids.length);
      leaves.forEach((leaf, idx) => {
        const parent = mids[idx % mids.length];
        m[parent][leaf] = true; m[leaf][parent] = true;
      });
      return m;
    }
    if (presetId === "sequential_chain") {
      // One-way chain from last member up to leader/signatory at active[0] or 0 -> 1 -> ... -> k-1
      for (let p = 0; p < k - 1; p++) m[active[p]][active[p + 1]] = true;
      return m;
    }
    if (presetId === "ring") {
      for (let p = 0; p < k; p++) {
        const u = active[p], v = active[(p + 1) % k];
        m[u][v] = true; m[v][u] = true;
      }
      return m;
    }
    if (presetId === "silos_bridge") {
      const split = Math.ceil(k / 2);
      const left = active.slice(0, split);
      const right = active.slice(split);
      for (const u of left) for (const v of left) if (u !== v) m[u][v] = true;
      for (const u of right) for (const v of right) if (u !== v) m[u][v] = true;
      if (left.length && right.length) {
        const bL = left[left.length - 1], bR = right[0];
        m[bL][bR] = true; m[bR][bL] = true;
      }
      return m;
    }
    if (presetId === "independent_panel") {
      return m;
    }
    if (presetId === "adversarial_judge") {
      const judge = judgePos >= 0 ? active[judgePos] : active[k - 1];
      const debaters = active.filter(u => u !== judge);
      for (const u of debaters) {
        m[u][judge] = true; // debaters submit to judge; judge does not speak back
        for (const v of debaters) if (u !== v) m[u][v] = true;
      }
      return m;
    }
    // Fallback: open
    for (const u of active) for (const v of active) if (u !== v) m[u][v] = true;
    return m;
  }

  const PRESETS = [
    {
      id: "open_committee",
      name: "Open Committee",
      short: "All-to-all (Kn)",
      atlasRef: "form-9",
      summary: "Every participant sees every peer's message at the end of each sealed round.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "hub_spoke",
      name: "Hub-and-Spoke",
      short: "Two-way Star (K1,n-1)",
      atlasRef: "form-5",
      summary: "Members communicate only with the coordinator; indirect peer exchange depends on hub relay.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "consultation_instar",
      name: "Private Consultation",
      short: "One-way In-Star",
      atlasRef: "form-3",
      summary: "Advisers send independent recommendations privately to one signatory with no lateral talk or reply.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "hierarchy_3tier",
      name: "Layered Hierarchy",
      short: "Tree / Multi-tier",
      atlasRef: "form-7",
      summary: "Front-line roles report through middle manager(s) to the executive signatory.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "sequential_chain",
      name: "Sequential Chain",
      short: "Directed Line (Pn)",
      atlasRef: "form-6",
      summary: "One-way serial handoff: each role reads its predecessor and passes a brief forward.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "exchange", delivery: "sequential", anonymous: false}
      ]
    },
    {
      id: "ring",
      name: "Peer Ring",
      short: "Cycle (Cn)",
      atlasRef: "form-8",
      summary: "Each participant exchanges only with two local neighbors around a ring.",
      defaultRule: "vote",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "silos_bridge",
      name: "Silos + Liaison Bridge",
      short: "Two Cliques + Bridge",
      atlasRef: "form-11",
      summary: "Two tightly linked subteams connect only through a single cross-team liaison bridge.",
      defaultRule: "vote",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "independent_panel",
      name: "Independent Panel",
      short: "No Links (En)",
      atlasRef: "form-1",
      summary: "Zero communication between members; private ballots are aggregated mechanically.",
      defaultRule: "vote",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "leader_anchoring",
      name: "Leader-First Anchoring",
      short: "Early Broadcast + Debate",
      atlasRef: "form-4",
      summary: "Coordinator states an initial framing before members give their recommendations.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "leader_frame", delivery: "simultaneous", anonymous: false},
        {type: "exchange", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "red_team",
      name: "Devil's Advocate / Red-Team",
      short: "Proposal → Critique → Rebuttal",
      atlasRef: "form-29",
      summary: "Structured adversarial challenge round followed by rebuttal before the final choice.",
      defaultRule: "leader",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "critique", delivery: "simultaneous", anonymous: false},
        {type: "rebuttal", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "adversarial_judge",
      name: "Adversarial Debate + Judge",
      short: "Advocates → Silent Judge",
      atlasRef: "form-29",
      summary: "Debaters argue and rebut while submitting one-way to an impartial judge who adjudicates.",
      defaultRule: "judge",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: false},
        {type: "rebuttal", delivery: "simultaneous", anonymous: false}
      ]
    },
    {
      id: "delphi_anonymous",
      name: "Delphi Anonymous Panel",
      short: "Anonymous Sealed Rounds",
      atlasRef: "form-28",
      summary: "Messages circulate with sender identities masked as 'anonymous' to reduce status conformity.",
      defaultRule: "majority",
      defaultRounds: () => [
        {type: "opening", delivery: "simultaneous", anonymous: true},
        {type: "exchange", delivery: "simultaneous", anonymous: true}
      ]
    }
  ];

  function getPreset(id) {
    return PRESETS.find(p => p.id === id) || null;
  }

  /**
   * Decode any of the 207 canonical undirected network codes from docs/team-structures.html
   * Format: g<n>-<4-hex-digits>, where n in 2..6 and bit k is pair (i, j) with 0 <= i < j < n.
   */
  function decodeAtlasCode(raw) {
    const code = String(raw || "").trim().toLowerCase();
    const match = /^g([2-6])-([0-9a-f]{4})$/.exec(code);
    if (!match) {
      throw new Error("Enter a valid Atlas network code like g4-0007, g5-001d, or g6-1bbc (n = 2..6).");
    }
    const n = Number(match[1]);
    const maxBits = (n * (n - 1)) / 2;
    const mask = parseInt(match[2], 16);
    if (mask >= (1 << maxBits)) {
      throw new Error("Hex bitmask " + match[2] + " exceeds the " + maxBits + " possible links for " + n + " people.");
    }
    const matrix = emptyMatrix(n);
    let k = 0, edgeCount = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (mask & (1 << k++)) {
          matrix[i][j] = true;
          matrix[j][i] = true;
          edgeCount++;
        }
      }
    }
    return {code, n, mask, matrix, edgeCount};
  }

  function encodeAtlasCode(active, edges) {
    const n = active.length;
    if (n < 2 || n > 6) return null;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if (Boolean(edges[active[a]]?.[active[b]]) !== Boolean(edges[active[b]]?.[active[a]])) {
          return null; // directed/asymmetric graph cannot be encoded as an undirected Atlas code
        }
      }
    }
    let mask = 0, k = 0;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if (edges[active[a]]?.[active[b]]) mask |= (1 << k);
        k++;
      }
    }
    return "g" + n + "-" + mask.toString(16).padStart(4, "0");
  }

  function roleId(name, index) {
    const word = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 36);
    return "role_" + (index + 1) + (word ? "_" + word : "");
  }

  function slugId(text, fallback) {
    const s = String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
    return s || fallback;
  }

  function cleanText(value, field, max, required = true) {
    const text = typeof value === "string" ? value.trim() : "";
    if (required && !text) throw new Error("Enter " + field + ".");
    if (text.length > max) throw new Error(field + " exceeds " + max + " characters.");
    return text;
  }

  function newStudioId() {
    const suffix = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID() : Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
    return "studio_" + suffix.replace(/-/g, "");
  }

  function makeConditionFromPreset(presetId, id, title, totalRoles, activeRoles, roles) {
    const preset = getPreset(presetId) || PRESETS[0];
    const active = activeRoles.slice().sort((a, b) => a - b);
    const edges = buildPresetEdges(preset.id, totalRoles, active, roles);
    const leaderIdx = active.find(i => roles[i]?.type === "leader");
    const judgeIdx = active.find(i => roles[i]?.type === "judge");
    const coordinator = leaderIdx !== undefined ? leaderIdx : active[0];
    let signatory = coordinator;
    if (preset.id === "adversarial_judge" || preset.id === "consultation_instar") {
      signatory = judgeIdx !== undefined ? judgeIdx : (preset.id === "adversarial_judge" ? active[active.length - 1] : coordinator);
    } else if (preset.id === "sequential_chain") {
      signatory = active[active.length - 1];
    }
    return {
      id,
      title: title || preset.name,
      presetId: preset.id,
      atlasCode: "",
      activeRoles: active,
      edges,
      rounds: preset.defaultRounds(),
      coordinator,
      signatory,
      tieBreaker: coordinator,
      vetoHolders: active.filter(i => i !== signatory).slice(0, 1),
      rule: preset.defaultRule
    };
  }

  function studioExample() {
    const roles = [
      {name: "Event lead", type: "leader", brief: "Coordinate the fair and weigh each department's evidence.",
        private: "Step-free travel takes 18 minutes to Library hall, 12 to Riverside centre and 8 to Studio annex."},
      {name: "Finance officer", type: "member", brief: "Check each venue against the event budget.",
        private: "The quotes are $6,500 for Library hall, $5,800 for Riverside centre and $4,700 for Studio annex."},
      {name: "Access officer", type: "member", brief: "Check capacity and whether students can access the venue.",
        private: "Usable capacities are 150, 130 and 95 respectively. All three sites have step-free access."}
    ];
    return {
      version: 2,
      title: "Choose a venue for the careers fair",
      context: "A university team is organizing a careers fair for 120 students. The venue must fit everyone and cost at most $6,000. Among feasible options, choose the shortest accessible journey from campus.",
      task: "Choose one of the three venues. Each team member has checked a different part of the proposal.",
      options: ["Library hall", "Riverside centre", "Studio annex"],
      answer: "Riverside centre",
      roles,
      conditions: [
        makeConditionFromPreset("open_committee", "open", "Open discussion", 3, [0, 1, 2], roles),
        makeConditionFromPreset("hub_spoke", "routed", "Through the leader", 3, [0, 1, 2], roles)
      ]
    };
  }

  function shortestPath(active, edges, fromIdx, toIdx) {
    if (fromIdx === toIdx) return {hops: 0, path: [fromIdx]};
    const activeSet = new Set(active);
    if (!activeSet.has(fromIdx) || !activeSet.has(toIdx)) return {hops: Infinity, path: []};
    const queue = [[fromIdx]];
    const seen = new Set([fromIdx]);
    while (queue.length) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      for (const nxt of active) {
        if (nxt === cur || seen.has(nxt) || !edges[cur]?.[nxt]) continue;
        const nextPath = [...path, nxt];
        if (nxt === toIdx) return {hops: nextPath.length - 1, path: nextPath};
        seen.add(nxt);
        queue.push(nextPath);
      }
    }
    return {hops: Infinity, path: []};
  }

  function orderSpeakersSequential(speakers, edges, coordinator) {
    // Topological/BFS ordering prioritizing in-degree 0 sources, then coordinator, so chains flow naturally.
    const set = new Set(speakers);
    const inDeg = new Map(speakers.map(u => [u, 0]));
    for (const u of speakers) {
      for (const v of speakers) {
        if (u !== v && edges[u]?.[v]) inDeg.set(v, inDeg.get(v) + 1);
      }
    }
    const remaining = new Set(speakers);
    const ordered = [];
    while (remaining.size) {
      const candidates = [...remaining].sort((a, b) => {
        const da = inDeg.get(a), db = inDeg.get(b);
        if (da !== db) return da - db;
        if (a === coordinator) return -1;
        if (b === coordinator) return 1;
        return a - b;
      });
      const pick = candidates[0];
      ordered.push(pick);
      remaining.delete(pick);
      for (const v of remaining) {
        if (edges[pick]?.[v]) inDeg.set(v, Math.max(0, inDeg.get(v) - 1));
      }
    }
    return ordered;
  }

  function analyzeCondition(cond, roles, probeFrom = null, probeTo = null) {
    const active = cond.activeRoles || [];
    const n = active.length;
    const edges = cond.edges || [];
    let directedEdges = 0, mutualPairs = 0, oneWayEdges = 0;
    const outDeg = {}, inDeg = {};
    for (const u of active) { outDeg[u] = 0; inDeg[u] = 0; }
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        const u = active[a], v = active[b];
        if (edges[u]?.[v]) {
          directedEdges++;
          outDeg[u]++;
          inDeg[v]++;
          if (b > a && edges[v]?.[u]) mutualPairs++;
          else if (!edges[v]?.[u]) oneWayEdges++;
        }
      }
    }
    const maxPossible = n * (n - 1);
    const density = maxPossible > 0 ? Math.round((directedEdges / maxPossible) * 1000) / 1000 : 0;
    const isSymmetric = oneWayEdges === 0;
    let diameter = 0;
    let stronglyConnected = n <= 1;
    if (n > 1) {
      stronglyConnected = true;
      for (const u of active) {
        for (const v of active) {
          if (u === v) continue;
          const sp = shortestPath(active, edges, u, v);
          if (!Number.isFinite(sp.hops)) {
            stronglyConnected = false;
          } else if (sp.hops > diameter) {
            diameter = sp.hops;
          }
        }
      }
    }
    const rounds = cond.rounds || [];
    const deliveringRounds = rounds.filter(r => {
      const rt = ROUND_TYPES.find(t => t.id === r.type);
      return rt ? rt.delivers : true;
    });
    const simCommRounds = deliveringRounds.filter(r => r.delivery !== "sequential").length;
    const hasSequential = deliveringRounds.some(r => r.delivery === "sequential");
    const effectiveHopsBudget = hasSequential ? Infinity : simCommRounds;

    const from = probeFrom !== null && active.includes(probeFrom) ? probeFrom : (active.find(i => i !== cond.signatory) ?? active[0]);
    const to = probeTo !== null && active.includes(probeTo) ? probeTo : cond.signatory;
    const probe = shortestPath(active, edges, from, to);

    const warnings = [];
    if (cond.rule === "leader" || cond.rule === "judge" || cond.rule === "veto") {
      const unreachable = active.filter(u => u !== cond.signatory && !Number.isFinite(shortestPath(active, edges, u, cond.signatory).hops));
      if (unreachable.length && directedEdges > 0) {
        warnings.push("No directed path reaches " + (roles[cond.signatory]?.name || "signatory") + " from: " +
          unreachable.map(i => roles[i]?.name || "Role " + (i + 1)).join(", ") + ".");
      }
      if (!hasSequential) {
        const tooFar = active.filter(u => {
          if (u === cond.signatory) return false;
          const h = shortestPath(active, edges, u, cond.signatory).hops;
          return Number.isFinite(h) && h > simCommRounds;
        });
        if (tooFar.length) {
          warnings.push("Simultaneous rounds (" + simCommRounds + ") are fewer than the hops needed for " +
            tooFar.map(i => roles[i]?.name || "Role " + (i + 1)).join(", ") + " to reach " +
            (roles[cond.signatory]?.name || "signatory") + ". Add a round or switch a round to sequential delivery.");
        }
      }
    }
    if (cond.rule === "veto" && !(cond.vetoHolders || []).some(i => active.includes(i))) {
      warnings.push("Veto rule selected without any active veto holder. Pick at least one veto holder in Step 3.");
    }
    if (rounds.some(r => r.type === "critique") && !active.some(i => roles[i]?.type === "critic")) {
      warnings.push("Critique round has no role tagged as 'Critic' — all non-coordinator active roles will act as critics.");
    }
    const undirectedCode = encodeAtlasCode(active, edges);
    return {
      n, directedEdges, mutualPairs, oneWayEdges, density, isSymmetric,
      diameter: stronglyConnected ? diameter : Infinity,
      stronglyConnected, deliveringRounds: deliveringRounds.length,
      simCommRounds, hasSequential, effectiveHopsBudget,
      probeFrom: from, probeTo: to, probe,
      outDeg, inDeg, warnings, undirectedCode
    };
  }

  function conditionFingerprint(cond) {
    const active = (cond.activeRoles || []).slice().sort((a, b) => a - b);
    const edgeStr = active.map(u => active.map(v => cond.edges?.[u]?.[v] ? "1" : "0").join("")).join("/");
    const roundsStr = (cond.rounds || []).map(r => `${r.type}:${r.delivery}:${r.anonymous ? 1 : 0}`).join(",");
    const vetos = (cond.vetoHolders || []).filter(i => active.includes(i)).sort((a, b) => a - b).join(",");
    return JSON.stringify({
      active, edgeStr, roundsStr, rule: cond.rule,
      coordinator: cond.coordinator, signatory: cond.signatory,
      tieBreaker: cond.tieBreaker, vetos
    });
  }

  function compareConditionsHygiene(spec) {
    const issues = [];
    const conds = spec.conditions || [];
    const seen = new Map();
    for (const c of conds) {
      const fp = conditionFingerprint(c);
      if (seen.has(fp)) {
        issues.push(`"${c.title}" and "${seen.get(fp)}" have identical active roles, links, rounds, and decision rules — vary at least one feature to create an experimental contrast.`);
      } else {
        seen.set(fp, c.title);
      }
      const stats = analyzeCondition(c, spec.roles);
      for (const w of stats.warnings) issues.push(`${c.title}: ${w}`);
    }
    // Classic 1-round open vs hub-and-spoke check from docs/team-structures.md
    if (conds.length >= 2) {
      const onlyOneSim = conds.every(c => (c.rounds || []).length === 1 && c.rounds[0].type === "opening" && c.rounds[0].delivery !== "sequential" && c.rule === "leader");
      if (onlyOneSim) {
        const sameSig = new Set(conds.map(c => c.signatory)).size === 1;
        if (sameSig) {
          issues.push("With 1 simultaneous opening round and the same signatory deciding, the signatory receives every direct neighbor's opening without any chance for peers to relay evidence. Use 2+ rounds to test relay effects.");
        }
      }
    }
    return issues;
  }

  function normalizeStudio(input) {
    if (!input || typeof input !== "object") throw new Error("Provide a studio study specification.");
    const title = cleanText(input.title, "a study title", 120);
    const context = cleanText(input.context, "the shared context", 8000);
    const task = cleanText(input.task, "the decision task", 8000);
    const options = (input.options || []).map(x => cleanText(x, "a label for every option", 100));
    if (options.length < 2 || options.length > 6) throw new Error("Provide 2 to 6 decision options.");
    if (new Set(options.map(s => s.toLowerCase())).size !== options.length) {
      throw new Error("Give each decision option a distinct name.");
    }
    const answer = typeof input.answer === "string" ? input.answer.trim() : "";
    if (answer && !options.includes(answer)) {
      throw new Error("Choose an answer key from the current options or leave it unscored.");
    }
    const validRoleTypes = new Set(ROLE_TYPES.map(t => t.id));
    const roles = (input.roles || []).map(r => ({
      name: cleanText(r.name, "a name for every role", 64),
      type: validRoleTypes.has(r.type) ? r.type : "member",
      brief: cleanText(r.brief, "responsibilities for every role", 4000),
      private: cleanText(r.private, "private evidence", 6000, false)
    }));
    if (roles.length < 2 || roles.length > 6) throw new Error("Define between 2 and 6 roles in the study roster.");
    if (new Set(roles.map(r => r.name.toLowerCase())).size !== roles.length) {
      throw new Error("Give each role a distinct name.");
    }

    const rawConds = input.conditions || [];
    if (!Array.isArray(rawConds) || rawConds.length < 1 || rawConds.length > 4) {
      throw new Error("Define between 1 and 4 experimental conditions.");
    }
    const validRoundTypes = new Set(ROUND_TYPES.map(t => t.id));
    const validRules = new Set(DECISION_RULES.map(r => r.id));
    const usedIds = new Set();
    const conditions = rawConds.map((c, ci) => {
      const cTitle = cleanText(c.title, "a title for condition " + (ci + 1), 80);
      let cid = slugId(c.id || cTitle, "condition_" + (ci + 1));
      while (usedIds.has(cid)) cid = cid + "_" + (ci + 1);
      usedIds.add(cid);
      const activeRaw = Array.isArray(c.activeRoles) ? c.activeRoles : roles.map((_, i) => i);
      const activeRoles = [...new Set(activeRaw.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < roles.length))].sort((a, b) => a - b);
      if (activeRoles.length < 2) throw new Error(`Condition "${cTitle}" needs at least 2 active roles.`);
      const activeSet = new Set(activeRoles);
      const resized = resizeMatrix(c.edges, roles.length);
      for (let i = 0; i < roles.length; i++) {
        for (let j = 0; j < roles.length; j++) {
          if (!activeSet.has(i) || !activeSet.has(j) || i === j) resized[i][j] = false;
        }
      }
      const rounds = (c.rounds || []).map((r, ri) => {
        if (!r || !validRoundTypes.has(r.type)) throw new Error(`Invalid round type at ${cTitle}, round ${ri + 1}.`);
        return {
          type: r.type,
          delivery: r.delivery === "sequential" ? "sequential" : "simultaneous",
          anonymous: Boolean(r.anonymous)
        };
      });
      if (rounds.length < 1 || rounds.length > 5) throw new Error(`Condition "${cTitle}" needs 1 to 5 discussion rounds.`);
      const rule = validRules.has(c.rule) ? c.rule : "leader";
      const coordinator = activeSet.has(Number(c.coordinator)) ? Number(c.coordinator) : activeRoles[0];
      const signatory = activeSet.has(Number(c.signatory)) ? Number(c.signatory) : coordinator;
      const tieBreaker = c.tieBreaker === null || c.tieBreaker === "" ? null :
        (activeSet.has(Number(c.tieBreaker)) ? Number(c.tieBreaker) : coordinator);
      let vetoHolders = [...new Set((c.vetoHolders || []).map(Number).filter(i => activeSet.has(i)))].sort((a, b) => a - b);
      if (rule === "veto" && !vetoHolders.length) {
        vetoHolders = activeRoles.filter(i => i !== signatory).slice(0, 1);
        if (!vetoHolders.length) vetoHolders = [signatory];
      }
      return {
        id: cid,
        title: cTitle,
        presetId: typeof c.presetId === "string" ? c.presetId : "custom",
        atlasCode: typeof c.atlasCode === "string" ? c.atlasCode.trim() : "",
        activeRoles,
        edges: resized,
        rounds,
        coordinator,
        signatory,
        tieBreaker,
        vetoHolders,
        rule
      };
    });

    return {version: 2, title, context, task, options, answer, roles, conditions};
  }

  function describeDecisionRule(cond, roles) {
    const sigName = roles[cond.signatory]?.name || "Signatory";
    if (cond.rule === "leader") return sigName + " makes the final decision.";
    if (cond.rule === "judge") return sigName + " adjudicates the final decision after reviewing all arguments.";
    if (cond.rule === "vote") {
      const tieName = cond.tieBreaker !== null ? roles[cond.tieBreaker]?.name : null;
      return "All active participants cast private final ballots; plurality wins" +
        (tieName ? " (ties break toward " + tieName + "'s ballot, then listed option order)." : " (ties follow listed option order).");
    }
    if (cond.rule === "majority") return "All active participants cast private final ballots; a strict majority (>50%) wins, otherwise no decision.";
    if (cond.rule === "unanimity") return "All active participants cast private final ballots; unanimous agreement is required, otherwise no decision.";
    if (cond.rule === "veto") {
      const vNames = cond.vetoHolders.map(i => roles[i]?.name).filter(Boolean).join(", ");
      return sigName + " proposes the final choice; veto holder(s) (" + (vNames || "designated reviewer") + ") may Approve or Veto.";
    }
    return sigName + " makes the final decision.";
  }

  function describeConditionSummary(cond, roles) {
    const stats = analyzeCondition(cond, roles);
    const activeNames = cond.activeRoles.map(i => roles[i].name).join(", ");
    const anonCount = cond.rounds.filter(r => r.anonymous).length;
    const seqCount = cond.rounds.filter(r => r.delivery === "sequential").length;
    const parts = [
      cond.activeRoles.length + " active roles (" + activeNames + ")",
      stats.directedEdges + " directed link" + (stats.directedEdges === 1 ? "" : "s") +
        (cond.atlasCode ? " [" + cond.atlasCode + "]" : ""),
      cond.rounds.length + " round" + (cond.rounds.length === 1 ? "" : "s") +
        (seqCount ? ", incl. sequential" : "") + (anonCount ? ", incl. anonymous" : ""),
      describeDecisionRule(cond, roles)
    ];
    return parts.join(" · ");
  }

  function describeConditionForParticipants(cond, roles) {
    const lines = [];
    lines.push("Active team in this session: " + cond.activeRoles.map(i => roles[i].name).join(", ") + ".");
    const linkTexts = [];
    for (const u of cond.activeRoles) {
      const outs = cond.activeRoles.filter(v => v !== u && cond.edges[u]?.[v]).map(v => roles[v].name);
      if (outs.length) linkTexts.push(roles[u].name + " → " + outs.join(", "));
    }
    lines.push(linkTexts.length ? "Communication channels: " + linkTexts.join("; ") + "." : "Communication channels: None (independent private work).");
    if (cond.rounds.some(r => r.anonymous)) {
      lines.push("Note: One or more discussion rounds deliver peer messages anonymously (sender shown as 'anonymous').");
    }
    lines.push("Decision rule: " + describeDecisionRule(cond, roles));
    return lines.join(" ");
  }

  function switchByCondition(entries, fallbackValue = null) {
    if (!entries.length) return fallbackValue;
    if (entries.length === 1) return entries[0].expr;
    let acc = entries[entries.length - 1].expr;
    for (let i = entries.length - 2; i >= 0; i--) {
      acc = {if: {"settings.condition_id": entries[i].cid}, then: entries[i].expr, else: acc};
    }
    return acc;
  }

  function roundPrompt(round, role, isCoordinator, rn) {
    if (round.type === "opening") {
      return "Round " + rn + " (Independent opening): Give your initial recommendation and concise reasoning from the evidence you hold. Mention key facts that teammates will need.";
    }
    if (round.type === "leader_frame") {
      return "Round " + rn + " (Coordinator framing): As coordinator, share your opening framing and initial lean with your recipients before further discussion.";
    }
    if (round.type === "critique") {
      return "Round " + rn + " (Adversarial critique): Critically stress-test the proposals you have seen. Identify hidden flaws, missing constraints, or counter-evidence, and state the option you currently support.";
    }
    if (round.type === "rebuttal") {
      return "Round " + rn + " (Rebuttal & revision): Address the critiques and evidence delivered to you, defend or revise your position, and state the option you currently favor.";
    }
    if (round.type === "private_check") {
      return "Round " + rn + " (Private belief check): Record your private assessment of the best option right now. This response is private and will NOT be shared with anyone.";
    }
    if (round.type === "solo_reflect") {
      return "Round " + rn + " (Independent reflection): Re-evaluate all evidence privately without exchanging messages, and state the option you currently favor.";
    }
    return "Round " + rn + " (Discussion): Read all messages delivered to you, respond to new evidence or disagreements, and state the option you currently favor.";
  }

  function estimateConditionCalls(cond, roles) {
    let calls = 0;
    for (const round of cond.rounds) {
      const speakers = roundSpeakers(cond, round, roles);
      calls += speakers.length;
    }
    if (cond.rule === "leader" || cond.rule === "judge") calls += 1;
    else if (cond.rule === "veto") calls += 1 + cond.vetoHolders.filter(i => cond.activeRoles.includes(i)).length;
    else calls += cond.activeRoles.length;
    return calls;
  }

  function roundSpeakers(cond, round, roles) {
    const active = cond.activeRoles;
    if (round.type === "leader_frame") return [cond.coordinator];
    if (round.type === "critique") {
      const critics = active.filter(i => roles[i]?.type === "critic");
      if (critics.length) return critics;
      const nonCoord = active.filter(i => i !== cond.coordinator && roles[i]?.type !== "judge");
      return nonCoord.length ? nonCoord : active;
    }
    if (round.type === "private_check" || round.type === "solo_reflect") {
      return active.slice();
    }
    // For opening, exchange, rebuttal: silent judge (type === "judge" with zero outgoing links) listens only
    const filtered = active.filter(i => {
      if (roles[i]?.type === "judge") {
        const hasOut = active.some(v => v !== i && cond.edges[i]?.[v]);
        return hasOut;
      }
      return true;
    });
    return filtered.length ? filtered : active.slice();
  }

  function compileStudio(input, id = newStudioId(), existingCases = null) {
    const d = normalizeStudio(input);
    const roleIds = d.roles.map((r, i) => roleId(r.name, i));
    const rolesMap = {};
    const privateMap = {};
    for (const [i, r] of d.roles.entries()) {
      rolesMap[roleIds[i]] = r.name + ". " + r.brief;
      privateMap[roleIds[i]] = r.private;
    }

    const conditionsMap = {};
    const protocol = [];
    const groupChoiceBranches = [];
    const disagreementBranches = [];
    const shiftBranches = [];
    const coordAlignBranches = [];

    for (const [ci, cond] of d.conditions.entries()) {
      const cid = cond.id;
      const prefix = "c" + (ci + 1) + "_";
      const when = {"settings.condition_id": cid};
      const activeIds = cond.activeRoles.map(i => roleIds[i]);
      const coordRid = roleIds[cond.coordinator];
      const sigRid = roleIds[cond.signatory];

      conditionsMap[cid] = {
        title: cond.title,
        description: describeConditionSummary(cond, d.roles),
        settings: {
          condition_id: cid,
          structure: cond.presetId || "custom",
          atlas_code: cond.atlasCode || "",
          rule: cond.rule,
          instruction: describeConditionForParticipants(cond, d.roles)
        }
      };

      const condRelays = [];
      const rulesStepId = prefix + "rules";
      protocol.push({
        id: rulesStepId, kind: "say", actor: "environment",
        to: activeIds.slice(), text: "$settings.instruction", when
      });
      condRelays.push(rulesStepId);

      const firstChoice = {};
      const lastChoice = {};
      const recordChoice = (rid, stepId) => {
        if (!firstChoice[rid]) firstChoice[rid] = stepId;
        lastChoice[rid] = stepId;
      };

      for (const [rIdx, round] of cond.rounds.entries()) {
        const rn = rIdx + 1;
        const roundDef = ROUND_TYPES.find(t => t.id === round.type) || ROUND_TYPES[1];
        const rawSpeakers = roundSpeakers(cond, round, d.roles);
        const speakers = round.delivery === "sequential"
          ? orderSpeakersSequential(rawSpeakers, cond.edges, cond.coordinator)
          : rawSpeakers;

        const outgoingFor = idx => cond.activeRoles
          .filter(v => v !== idx && cond.edges[idx]?.[v])
          .map(v => roleIds[v]);

        if (round.delivery === "sequential") {
          for (const idx of speakers) {
            const rid = roleIds[idx];
            const actId = prefix + "r" + rn + "_act_" + rid;
            const demoOpt = d.options[(idx + rIdx) % d.options.length];
            protocol.push({
              id: actId, kind: "act", actor: rid, to: [],
              inbox_order: condRelays.slice(),
              options: d.options,
              prompt: roundPrompt(round, d.roles[idx], idx === cond.coordinator, rn),
              demo: demoOpt,
              demo_text: rn === 1
                ? "My initial recommendation is " + demoOpt + ". " + (d.roles[idx].private || "I am relying on the shared brief.")
                : "After reading incoming messages, I recommend " + demoOpt + ".",
              when
            });
            recordChoice(rid, actId);
            if (roundDef.delivers) {
              const recipients = outgoingFor(idx);
              if (recipients.length) {
                const sayId = prefix + "r" + rn + "_say_" + rid;
                const sayStep = {
                  id: sayId, kind: "say", actor: rid, to: recipients,
                  forward_from: actId, when
                };
                if (round.anonymous) sayStep.anonymous = true;
                protocol.push(sayStep);
                condRelays.push(sayId);
              }
            }
          }
        } else {
          // Simultaneous sealed round: everyone acts on the same prior inbox before any message delivers.
          const roundInbox = condRelays.slice();
          const acts = [];
          for (const idx of speakers) {
            const rid = roleIds[idx];
            const actId = prefix + "r" + rn + "_act_" + rid;
            const demoOpt = d.options[(idx + rIdx) % d.options.length];
            protocol.push({
              id: actId, kind: "act", actor: rid, to: [],
              inbox_order: roundInbox,
              options: d.options,
              prompt: roundPrompt(round, d.roles[idx], idx === cond.coordinator, rn),
              demo: demoOpt,
              demo_text: rn === 1
                ? "My initial recommendation is " + demoOpt + ". " + (d.roles[idx].private || "I am relying on the shared brief.")
                : "In round " + rn + ", I recommend " + demoOpt + " based on the evidence received.",
              when
            });
            recordChoice(rid, actId);
            acts.push({idx, rid, actId});
          }
          if (roundDef.delivers) {
            for (const {idx, rid, actId} of acts) {
              const recipients = outgoingFor(idx);
              if (recipients.length) {
                const sayId = prefix + "r" + rn + "_say_" + rid;
                const sayStep = {
                  id: sayId, kind: "say", actor: rid, to: recipients,
                  forward_from: actId, when
                };
                if (round.anonymous) sayStep.anonymous = true;
                protocol.push(sayStep);
                condRelays.push(sayId);
              }
            }
          }
        }
      }

      // Final decision stage
      let choiceExpr;
      let finalBallotRefs = [];

      if (cond.rule === "leader" || cond.rule === "judge") {
        const finalId = prefix + "final_" + sigRid;
        protocol.push({
          id: finalId, kind: "act", actor: sigRid, to: [],
          inbox_order: condRelays.slice(),
          options: d.options,
          prompt: (cond.rule === "judge"
            ? "Adjudicate the final decision based on all arguments presented."
            : "Sign the team's final choice based on all evidence that reached you.") + " Briefly explain your decision.",
          demo: d.options[cond.signatory % d.options.length],
          demo_text: "Final signed decision in this scripted demonstration.",
          when
        });
        recordChoice(sigRid, finalId);
        choiceExpr = "$answers." + finalId;
        finalBallotRefs = activeIds.map(rid => lastChoice[rid]).filter(Boolean).map(s => "$answers." + s);
      } else if (cond.rule === "veto") {
        const proposeId = prefix + "propose_" + sigRid;
        protocol.push({
          id: proposeId, kind: "act", actor: sigRid, to: [],
          inbox_order: condRelays.slice(),
          options: d.options,
          prompt: "Propose the final option for veto review. Briefly justify your proposal.",
          demo: d.options[cond.signatory % d.options.length],
          demo_text: "Proposed final choice submitted for veto clearance.",
          when
        });
        recordChoice(sigRid, proposeId);
        const vetoActive = cond.vetoHolders.filter(i => cond.activeRoles.includes(i));
        const otherVetos = vetoActive.filter(i => i !== cond.signatory).map(i => roleIds[i]);
        if (otherVetos.length) {
          const sharePropId = prefix + "share_proposal";
          protocol.push({
            id: sharePropId, kind: "say", actor: sigRid, to: otherVetos,
            forward_from: proposeId, when
          });
          condRelays.push(sharePropId);
        }
        const vetoRefs = [];
        for (const vIdx of vetoActive) {
          const vRid = roleIds[vIdx];
          const vetoId = prefix + "veto_" + vRid;
          protocol.push({
            id: vetoId, kind: "act", actor: vRid, to: [],
            inbox_order: condRelays.slice(),
            options: ["Approve", "Veto"],
            prompt: "Review the proposed final decision. Choose 'Approve' to pass it or 'Veto' to block it, and explain briefly.",
            demo: "Approve",
            demo_text: "I approve the proposed option in this scripted demonstration.",
            when
          });
          vetoRefs.push("$answers." + vetoId);
        }
        choiceExpr = {
          op: "veto", proposal: "$answers." + proposeId,
          vetoes: vetoRefs, reject: "Veto", fallback: "vetoed"
        };
        finalBallotRefs = activeIds.map(rid => lastChoice[rid]).filter(Boolean).map(s => "$answers." + s);
      } else {
        // vote (plurality), majority, unanimity
        const voteInbox = condRelays.slice();
        const ballotRefs = [];
        for (const idx of cond.activeRoles) {
          const rid = roleIds[idx];
          const voteId = prefix + "vote_" + rid;
          protocol.push({
            id: voteId, kind: "act", actor: rid, to: [],
            inbox_order: voteInbox,
            options: d.options,
            prompt: "Cast your private final ballot based on all evidence that reached you. Briefly explain your choice.",
            demo: d.options[idx % d.options.length],
            demo_text: "Private final ballot in this scripted demonstration.",
            when
          });
          recordChoice(rid, voteId);
          ballotRefs.push("$answers." + voteId);
        }
        if (cond.rule === "vote") {
          choiceExpr = {op: "plurality", items: ballotRefs, options: d.options};
          if (cond.tieBreaker !== null && cond.activeRoles.includes(cond.tieBreaker)) {
            choiceExpr.tie = "$answers." + prefix + "vote_" + roleIds[cond.tieBreaker];
          }
        } else if (cond.rule === "majority") {
          choiceExpr = {op: "majority", items: ballotRefs, options: d.options, fallback: "no_decision"};
        } else {
          choiceExpr = {op: "unanimity", items: ballotRefs, options: d.options, fallback: "no_decision"};
        }
        finalBallotRefs = ballotRefs;
      }

      groupChoiceBranches.push({cid, expr: choiceExpr});
      if (finalBallotRefs.length) {
        disagreementBranches.push({cid, expr: {op: "disagreement", items: finalBallotRefs}});
      }
      const shiftBefore = [], shiftAfter = [];
      for (const rid of activeIds) {
        if (firstChoice[rid] && lastChoice[rid] && firstChoice[rid] !== lastChoice[rid]) {
          shiftBefore.push("$answers." + firstChoice[rid]);
          shiftAfter.push("$answers." + lastChoice[rid]);
        }
      }
      if (shiftBefore.length) {
        shiftBranches.push({cid, expr: {op: "shift_rate", before: shiftBefore, after: shiftAfter}});
      }
      const coordFinal = lastChoice[coordRid];
      const peerFinals = activeIds.filter(rid => rid !== coordRid && lastChoice[rid]).map(rid => "$answers." + lastChoice[rid]);
      if (coordFinal && peerFinals.length) {
        coordAlignBranches.push({cid, expr: {op: "match_rate", items: peerFinals, target: "$answers." + coordFinal}});
      }
    }

    if (protocol.length > 500) {
      throw new Error("Compiled protocol has " + protocol.length + " steps (limit 500). Reduce conditions, roles, or rounds.");
    }

    const groupChoice = switchByCondition(groupChoiceBranches);
    const metrics = {group_choice: groupChoice};
    if (d.answer) {
      metrics.matched_answer_key = {op: "eq", left: groupChoice, right: "$truth.expected"};
    }
    if (disagreementBranches.length === d.conditions.length) {
      metrics.final_disagreement = switchByCondition(disagreementBranches);
    }
    if (shiftBranches.length) {
      // Only include branches that actually had >=2 choices; others yield null cleanly via fallback
      const filled = d.conditions.map(c => {
        const hit = shiftBranches.find(b => b.cid === c.id);
        return hit || {cid: c.id, expr: null};
      });
      metrics.opinion_shift_rate = switchByCondition(filled);
    }
    if (coordAlignBranches.length) {
      const filled = d.conditions.map(c => coordAlignBranches.find(b => b.cid === c.id) || {cid: c.id, expr: null});
      metrics.aligned_with_coordinator = switchByCondition(filled);
    }

    const primaryCase = {
      id: "case_1",
      title: "Case 1",
      brief: d.task + "\n\nRoster: " + d.roles.map(r => r.name).join(", ") + ".",
      private: privateMap,
      truth: d.answer ? {expected: d.answer} : {}
    };

    const cases = [primaryCase];
    if (Array.isArray(existingCases) && existingCases.length > 1) {
      const validRoleIdSet = new Set(roleIds);
      for (let i = 1; i < existingCases.length; i++) {
        const extra = JSON.parse(JSON.stringify(existingCases[i]));
        if (!extra || typeof extra !== "object" || !extra.id || extra.id === "case_1") continue;
        const cleanedPrivate = {};
        for (const [k, v] of Object.entries(extra.private || {})) {
          if (validRoleIdSet.has(k) && typeof v === "string") cleanedPrivate[k] = v;
        }
        extra.private = cleanedPrivate;
        cases.push(extra);
      }
    }

    const description = d.conditions.length + (d.conditions.length === 1 ? " condition" : " conditions") +
      " comparing " + d.conditions.map(c => c.title).join(" vs. ") + ".";

    return {
      id,
      title: d.title,
      description,
      context: d.context,
      roles: rolesMap,
      conditions: conditionsMap,
      protocol,
      metrics,
      cases,
      study_builder: d
    };
  }

  function generateCliCommands(pack, filename) {
    const file = filename || (pack.id + ".json");
    const safeFile = file.replace(/[^\w.-]+/g, "_");
    const base = safeFile.replace(/\.json$/i, "");
    return {
      scripted: `python3 run.py --study ${safeFile} --all-conditions --all-cases --csv ${base}_scripted.csv`,
      live: `MAIO_API_KEY="YOUR_KEY" python3 run.py --study ${safeFile} --all-conditions --all-cases --repetitions 3 --live --provider openai --model gpt-4.1-mini --output ${base}_results.json --csv ${base}_scores.csv`
    };
  }

  function generateProtocolMarkdown(pack) {
    const spec = pack.study_builder;
    if (!spec || spec.version !== 2) return "# " + pack.title + "\n\n" + (pack.description || "") + "\n";
    const cmds = generateCliCommands(pack);
    const lines = [
      `# ${pack.title}`,
      "",
      `> Study ID: \`${pack.id}\` · Generated by Team Structure Studio (v2)`,
      "",
      "## 1. Shared Decision Task",
      "",
      `**Context:** ${spec.context}`,
      "",
      `**Task:** ${spec.task}`,
      "",
      `**Decision options:** ${spec.options.map(o => "`" + o + "`").join(", ")}`,
      spec.answer ? `**Scoring key (researcher-only):** \`${spec.answer}\`` : "**Scoring key:** Unscored",
      "",
      "## 2. Role Roster",
      "",
      "| # | Role | Type | Responsibilities | Private evidence |",
      "| --- | --- | --- | --- | --- |"
    ];
    spec.roles.forEach((r, i) => {
      const esc = s => String(s || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(`| ${i + 1} | ${esc(r.name)} | ${r.type} | ${esc(r.brief)} | ${esc(r.private || "—")} |`);
    });
    lines.push("", "## 3. Experimental Conditions", "",
      "| Condition | Active Roles | Directed Links | Rounds | Decision Rule | Calls / Case |",
      "| --- | --- | --- | --- | --- | --- |");
    for (const c of spec.conditions) {
      const st = analyzeCondition(c, spec.roles);
      const calls = estimateConditionCalls(c, spec.roles);
      lines.push(`| ${c.title} (\`${c.id}\`) | ${c.activeRoles.map(i => spec.roles[i].name).join(", ")} | ${st.directedEdges} (${st.isSymmetric ? "symmetric" : "directed"}${c.atlasCode ? ", " + c.atlasCode : ""}) | ${c.rounds.map(r => r.type + (r.delivery === "sequential" ? "/seq" : "") + (r.anonymous ? "/anon" : "")).join(" → ")} | ${c.rule} (signatory: ${spec.roles[c.signatory].name}) | ${calls} |`);
    }
    lines.push("", "## 4. Run This File in the Workbench or CLI", "",
      "### Browser Workbench",
      "Start `python3 app.py`, click **Import study**, and select `" + pack.id + ".json`.",
      "",
      "### Python CLI Harness",
      "```bash",
      "# 1. Free scripted check (verifies wiring and scoring):",
      cmds.scripted,
      "",
      "# 2. Live LLM batch run (3 repetitions across all cases and conditions):",
      cmds.live,
      "```",
      "",
      "## 5. Automated Outcome Metrics",
      "",
      Object.keys(pack.metrics || {}).map(k => `- \`${k}\``).join("\n"),
      ""
    );
    return lines.join("\n");
  }

  const api = {
    ROLE_TYPES, ROUND_TYPES, DECISION_RULES, PRESETS, ATLAS_FAMOUS,
    emptyMatrix, cloneMatrix, resizeMatrix, buildPresetEdges, getPreset,
    decodeAtlasCode, encodeAtlasCode, roleId, slugId, newStudioId,
    makeConditionFromPreset, studioExample, shortestPath, orderSpeakersSequential,
    analyzeCondition, conditionFingerprint, compareConditionsHygiene,
    normalizeStudio, describeDecisionRule, describeConditionSummary,
    estimateConditionCalls, roundSpeakers, compileStudio,
    generateCliCommands, generateProtocolMarkdown
  };

  if (typeof window !== "undefined") window.StudioEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
