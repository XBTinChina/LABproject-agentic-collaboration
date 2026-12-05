/* Interactive 5-step Team Structure Studio wizard UI.
 * Reusable in both standalone web/studio.html and embedded #builder-dialog in web/index.html. */
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const STEPS = [
    {num: 1, label: "Select structure"},
    {num: 2, label: "Focus & graph"},
    {num: 3, label: "Rounds & rules"},
    {num: 4, label: "Scenario & evidence"},
    {num: 5, label: "Review & export"}
  ];

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (className) node.className = className;
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }

  function opt(value, label) {
    const o = document.createElement("option");
    o.value = String(value);
    o.textContent = String(label);
    return o;
  }

  function roleColor(type) {
    const found = window.StudioEngine.ROLE_TYPES.find(t => t.id === type);
    return found ? found.color : "#275b78";
  }

  function shortLabel(name, max = 12) {
    const s = String(name || "").trim();
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  function nodePositions(active, width, height, padX = 56, padY = 46) {
    const cx = width / 2, cy = height / 2;
    const rx = Math.max(24, width / 2 - padX);
    const ry = Math.max(24, height / 2 - padY);
    const pos = new Map();
    const k = active.length;
    if (k === 1) {
      pos.set(active[0], {x: cx, y: cy});
      return pos;
    }
    if (k === 2) {
      pos.set(active[0], {x: cx - rx * 0.72, y: cy});
      pos.set(active[1], {x: cx + rx * 0.72, y: cy});
      return pos;
    }
    active.forEach((roleIdx, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / k;
      pos.set(roleIdx, {x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle)});
    });
    return pos;
  }

  function renderGraphSvg(cond, roles, options = {}) {
    const interactive = Boolean(options.interactive);
    const width = options.width || (interactive ? 420 : 196);
    const height = options.height || (interactive ? 300 : 126);
    const radius = interactive ? 24 : 11;
    const padX = interactive ? 64 : 28;
    const padY = interactive ? 52 : 24;
    const active = cond.activeRoles || [];
    const edges = cond.edges || [];
    const selectedFrom = options.selectedFrom ?? null;
    const highlightPath = options.highlightPath || [];
    const pathPairs = new Set();
    for (let i = 0; i < highlightPath.length - 1; i++) {
      pathPairs.add(highlightPath[i] + ">" + highlightPath[i + 1]);
    }

    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      class: interactive ? "studio-svg interactive" : "studio-svg mini",
      role: "img",
      "aria-label": `${cond.title || "Team structure"} communication graph`
    });

    const uid = "arr_" + Math.random().toString(36).slice(2, 8);
    const defs = svgEl("defs");
    const makeMarker = (id, color) => {
      const m = svgEl("marker", {
        id, viewBox: "0 0 10 10", refX: "8.5", refY: "5",
        markerWidth: interactive ? "7" : "5.5", markerHeight: interactive ? "7" : "5.5",
        orient: "auto-start-reverse"
      });
      m.append(svgEl("path", {d: "M 0 1.2 L 9 5 L 0 8.8 z", fill: color}));
      return m;
    };
    defs.append(
      makeMarker(uid + "_bi", "#2d6a5c"),
      makeMarker(uid + "_one", "#b06222"),
      makeMarker(uid + "_hi", "#0f4237")
    );
    svg.append(defs);

    const pos = nodePositions(active, width, height, padX, padY);
    const edgeLayer = svgEl("g");
    const nodeLayer = svgEl("g");
    svg.append(edgeLayer, nodeLayer);

    // Draw edges
    for (let a = 0; a < active.length; a++) {
      for (let b = 0; b < active.length; b++) {
        if (a === b) continue;
        const u = active[a], v = active[b];
        if (!edges[u]?.[v]) continue;
        const mutual = Boolean(edges[v]?.[u]);
        if (mutual && a > b) continue; // draw mutual pair once
        const p1 = pos.get(u), p2 = pos.get(v);
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist, uy = dy / dist;
        const gap = radius + (interactive ? 5 : 3);
        const x1 = p1.x + ux * gap, y1 = p1.y + uy * gap;
        const x2 = p2.x - ux * gap, y2 = p2.y - uy * gap;
        const isHi = pathPairs.has(u + ">" + v) || (mutual && pathPairs.has(v + ">" + u));
        if (mutual) {
          const line = svgEl("line", {
            x1, y1, x2, y2,
            stroke: isHi ? "#0f4237" : "#4b7f71",
            "stroke-width": isHi ? (interactive ? 3.4 : 2.2) : (interactive ? 2.1 : 1.4),
            "stroke-opacity": isHi ? "1" : "0.85"
          });
          if (interactive) {
            line.setAttribute("marker-start", `url(#${uid}_${isHi ? "hi" : "bi"})`);
            line.setAttribute("marker-end", `url(#${uid}_${isHi ? "hi" : "bi"})`);
          }
          edgeLayer.append(line);
        } else {
          // Slight quadratic curve for one-way directed links so direction is unmistakable
          const mx = (x1 + x2) / 2 - uy * (interactive ? 14 : 6);
          const my = (y1 + y2) / 2 + ux * (interactive ? 14 : 6);
          const path = svgEl("path", {
            d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
            fill: "none",
            stroke: isHi ? "#0f4237" : "#b06222",
            "stroke-width": isHi ? (interactive ? 3.4 : 2.2) : (interactive ? 2.2 : 1.45),
            "stroke-dasharray": interactive ? "none" : "none",
            "marker-end": `url(#${uid}_${isHi ? "hi" : "one"})`
          });
          edgeLayer.append(path);
        }
      }
    }

    // Draw nodes
    for (const idx of active) {
      const p = pos.get(idx);
      const role = roles[idx] || {name: "Role " + (idx + 1), type: "member"};
      const g = svgEl("g", {
        class: "studio-node" + (selectedFrom === idx ? " selected" : ""),
        transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
      });
      if (interactive) {
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-label", `${role.name}. Click to start or toggle a directed link.`);
      }
      if (selectedFrom === idx) {
        g.append(svgEl("circle", {
          r: radius + 6, fill: "none", stroke: "#b55d20", "stroke-width": 3, "stroke-dasharray": "4 3"
        }));
      }
      const isSig = cond.signatory === idx && ["leader", "judge", "veto"].includes(cond.rule);
      if (isSig) {
        g.append(svgEl("circle", {
          r: radius + 3, fill: "none", stroke: "#155246", "stroke-width": interactive ? 2 : 1.3
        }));
      }
      g.append(svgEl("circle", {
        r: radius, fill: roleColor(role.type), stroke: "#ffffff", "stroke-width": interactive ? 2.2 : 1.4
      }));
      const numText = svgEl("text", {
        "text-anchor": "middle", "dominant-baseline": "central",
        fill: "#ffffff", "font-size": interactive ? "12" : "9", "font-weight": "700"
      });
      numText.textContent = String(idx + 1);
      g.append(numText);

      if (interactive) {
        const label = svgEl("text", {
          y: radius + 15, "text-anchor": "middle",
          fill: "#182a28", "font-size": "11.5", "font-weight": "650"
        });
        label.textContent = shortLabel(role.name, 16);
        g.append(label);
        const badges = [];
        if (cond.coordinator === idx) badges.push("Hub");
        if (isSig) badges.push(cond.rule === "judge" ? "Judge" : "Sign");
        if (cond.rule === "veto" && (cond.vetoHolders || []).includes(idx)) badges.push("Veto");
        if (role.type === "critic") badges.push("Critic");
        if (badges.length) {
          const sub = svgEl("text", {
            y: radius + 28, "text-anchor": "middle",
            fill: "#4b6359", "font-size": "9.5", "font-weight": "600"
          });
          sub.textContent = badges.join(" · ");
          g.append(sub);
        }
        if (options.onNodeClick) {
          g.addEventListener("click", () => options.onNodeClick(idx));
          g.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); options.onNodeClick(idx); }
          });
        }
      }
      nodeLayer.append(g);
    }

    return svg;
  }

  function mount(container, opts = {}) {
    const SE = window.StudioEngine;
    const mode = opts.mode || "embedded"; // "standalone" | "embedded"
    const atlasHref = opts.atlasHref || "team-structures.html";

    let state = SE.studioExample();
    let packId = null;
    let existingCases = null;
    let step = 1;
    let activeCondIdx = 0;
    let selectedNode = null;
    let probeFrom = null;
    let probeTo = null;
    let statusMsg = "";
    let statusError = false;

    function activeCond() {
      if (activeCondIdx >= state.conditions.length) activeCondIdx = 0;
      return state.conditions[activeCondIdx];
    }

    function setError(msg) {
      statusMsg = msg || "";
      statusError = Boolean(msg);
      const errEl = container.querySelector(".studio-error");
      if (errEl) {
        errEl.textContent = statusMsg;
        errEl.classList.toggle("ok", !statusError && Boolean(statusMsg));
      }
    }

    function setInfo(msg) {
      statusMsg = msg || "";
      statusError = false;
      const errEl = container.querySelector(".studio-error");
      if (errEl) {
        errEl.textContent = statusMsg;
        errEl.classList.toggle("ok", Boolean(statusMsg));
      }
    }

    function ensureConditionIntegrity(cond) {
      const n = state.roles.length;
      cond.edges = SE.resizeMatrix(cond.edges, n);
      cond.activeRoles = [...new Set((cond.activeRoles || []).filter(i => i >= 0 && i < n))].sort((a, b) => a - b);
      if (cond.activeRoles.length < 2) {
        cond.activeRoles = state.roles.map((_, i) => i).slice(0, Math.min(2, n));
      }
      const set = new Set(cond.activeRoles);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (!set.has(i) || !set.has(j) || i === j) cond.edges[i][j] = false;
        }
      }
      if (!set.has(cond.coordinator)) cond.coordinator = cond.activeRoles[0];
      if (!set.has(cond.signatory)) cond.signatory = cond.coordinator;
      if (cond.tieBreaker !== null && !set.has(cond.tieBreaker)) cond.tieBreaker = cond.coordinator;
      cond.vetoHolders = (cond.vetoHolders || []).filter(i => set.has(i));
      if (cond.rule === "veto" && !cond.vetoHolders.length) {
        cond.vetoHolders = cond.activeRoles.filter(i => i !== cond.signatory).slice(0, 1);
      }
    }

    function addRosterRole(presetRole) {
      if (state.roles.length >= 6) return;
      const idx = state.roles.length;
      const newRole = presetRole || {
        name: "Specialist " + (idx + 1),
        type: "member",
        brief: "Contribute domain evidence and evaluate proposals.",
        private: ""
      };
      state.roles.push(newRole);
      for (const c of state.conditions) {
        c.edges = SE.resizeMatrix(c.edges, state.roles.length);
      }
      // Activate in current condition by default
      const cur = activeCond();
      if (!cur.activeRoles.includes(idx)) cur.activeRoles.push(idx);
      ensureConditionIntegrity(cur);
    }

    function removeRosterRole(removeIdx) {
      if (state.roles.length <= 2) return;
      state.roles.splice(removeIdx, 1);
      const remapIdx = i => (i > removeIdx ? i - 1 : i);
      for (const c of state.conditions) {
        const nextEdges = SE.emptyMatrix(state.roles.length);
        for (let i = 0; i < state.roles.length + 1; i++) {
          if (i === removeIdx) continue;
          for (let j = 0; j < state.roles.length + 1; j++) {
            if (j === removeIdx) continue;
            nextEdges[remapIdx(i)][remapIdx(j)] = Boolean(c.edges?.[i]?.[j]);
          }
        }
        c.edges = nextEdges;
        c.activeRoles = c.activeRoles.filter(i => i !== removeIdx).map(remapIdx);
        c.coordinator = c.coordinator === removeIdx ? c.activeRoles[0] ?? 0 : remapIdx(c.coordinator);
        c.signatory = c.signatory === removeIdx ? c.activeRoles[0] ?? 0 : remapIdx(c.signatory);
        c.tieBreaker = c.tieBreaker === null ? null : (c.tieBreaker === removeIdx ? c.coordinator : remapIdx(c.tieBreaker));
        c.vetoHolders = (c.vetoHolders || []).filter(i => i !== removeIdx).map(remapIdx);
        ensureConditionIntegrity(c);
      }
      selectedNode = null;
    }

    function applyPresetToActive(presetId) {
      const cond = activeCond();
      const preset = SE.getPreset(presetId);
      if (!preset) return;
      // Ensure helpful specialized role if picking Red-Team or Adversarial Judge and none exists yet
      if (presetId === "red_team" && !cond.activeRoles.some(i => state.roles[i].type === "critic")) {
        if (state.roles.length < 6) {
          addRosterRole({
            name: "Red-team critic", type: "critic",
            brief: "Challenge prevailing proposals, surface hidden risks, and test weak assumptions.",
            private: ""
          });
        }
      }
      if (presetId === "adversarial_judge" && !cond.activeRoles.some(i => state.roles[i].type === "judge")) {
        if (state.roles.length < 6) {
          addRosterRole({
            name: "Impartial judge", type: "judge",
            brief: "Observe all arguments impartially and adjudicate the strongest evidence-backed choice.",
            private: ""
          });
        }
      }
      const fresh = SE.makeConditionFromPreset(presetId, cond.id, preset.name, state.roles.length, cond.activeRoles, state.roles);
      // Preserve custom ID if already open/routed on default example, else use clean slug
      const keepDefaultId = (cond.id === "open" && presetId === "open_committee") ||
        (cond.id === "routed" && presetId === "hub_spoke");
      fresh.id = keepDefaultId ? cond.id : SE.slugId(preset.name, cond.id);
      state.conditions[activeCondIdx] = fresh;
      selectedNode = null;
      setError("");
      render();
    }

    function applyAtlasCodeToActive(codeStr) {
      try {
        const decoded = SE.decodeAtlasCode(codeStr);
        while (state.roles.length < decoded.n) {
          addRosterRole({
            name: "Member " + (state.roles.length + 1),
            type: "member",
            brief: "Evaluate the evidence and contribute to the group decision.",
            private: ""
          });
        }
        const cond = activeCond();
        cond.activeRoles = Array.from({length: decoded.n}, (_, i) => i);
        cond.edges = SE.emptyMatrix(state.roles.length);
        for (let i = 0; i < decoded.n; i++) {
          for (let j = 0; j < decoded.n; j++) {
            cond.edges[i][j] = decoded.matrix[i][j];
          }
        }
        cond.presetId = "atlas";
        cond.atlasCode = decoded.code;
        cond.title = "Atlas " + decoded.code + " (" + decoded.n + " roles)";
        cond.id = SE.slugId(decoded.code, cond.id);
        ensureConditionIntegrity(cond);
        selectedNode = null;
        setInfo(`Loaded ${decoded.code} (${decoded.n} roles, ${decoded.edgeCount} two-way links).`);
        render();
      } catch (err) {
        setError(err.message);
      }
    }

    function buildFactorial2x2() {
      const baseA = state.conditions[0];
      const baseB = state.conditions[1] || SE.makeConditionFromPreset("hub_spoke", "routed", "Through the leader", state.roles.length, baseA.activeRoles, state.roles);
      const cloneCond = (src, id, title, rule) => ({
        ...JSON.parse(JSON.stringify(src)),
        id, title, rule
      });
      state.conditions = [
        cloneCond(baseA, SE.slugId(baseA.id + "_sign", "c1"), baseA.title + " · Signatory", "leader"),
        cloneCond(baseA, SE.slugId(baseA.id + "_vote", "c2"), baseA.title + " · Vote", "vote"),
        cloneCond(baseB, SE.slugId(baseB.id + "_sign", "c3"), baseB.title + " · Signatory", "leader"),
        cloneCond(baseB, SE.slugId(baseB.id + "_vote", "c4"), baseB.title + " · Vote", "vote")
      ];
      activeCondIdx = 0;
      setInfo("Created a 2×2 Structure × Decision Rule factorial design (4 conditions).");
      render();
    }

    function compileCurrent() {
      const id = packId || SE.newStudioId();
      return SE.compileStudio(state, id, existingCases);
    }

    function renderConditionStrip() {
      const strip = el("div", null, "studio-cond-strip");
      const tabs = el("div", null, "studio-cond-tabs");
      state.conditions.forEach((c, ci) => {
        const st = SE.analyzeCondition(c, state.roles);
        const btn = el("button", null, "studio-cond-tab" + (ci === activeCondIdx ? " active" : ""));
        btn.type = "button";
        btn.setAttribute("aria-pressed", ci === activeCondIdx ? "true" : "false");
        btn.append(
          el("strong", `Cond ${String.fromCharCode(65 + ci)}: ${shortLabel(c.title, 22)}`),
          el("small", `${c.activeRoles.length} roles · ${st.directedEdges} links · ${c.rule}`)
        );
        btn.addEventListener("click", () => {
          activeCondIdx = ci;
          selectedNode = null;
          setError("");
          render();
        });
        tabs.append(btn);
      });
      strip.append(tabs);

      const actions = el("div", null, "studio-cond-actions");
      const addBtn = el("button", "+ Add condition", "quiet small");
      addBtn.type = "button";
      addBtn.disabled = state.conditions.length >= 4;
      addBtn.addEventListener("click", () => {
        const usedPresets = new Set(state.conditions.map(c => c.presetId));
        const nextPreset = SE.PRESETS.find(p => !usedPresets.has(p.id)) || SE.PRESETS[0];
        const nextIdx = state.conditions.length + 1;
        const cond = SE.makeConditionFromPreset(
          nextPreset.id,
          SE.slugId(nextPreset.name, "cond_" + nextIdx),
          nextPreset.name,
          state.roles.length,
          state.roles.map((_, i) => i),
          state.roles
        );
        state.conditions.push(cond);
        activeCondIdx = state.conditions.length - 1;
        selectedNode = null;
        setError("");
        render();
      });

      const dupBtn = el("button", "Duplicate", "quiet small");
      dupBtn.type = "button";
      dupBtn.disabled = state.conditions.length >= 4;
      dupBtn.addEventListener("click", () => {
        const src = activeCond();
        const copy = JSON.parse(JSON.stringify(src));
        copy.title = src.title + " (variant)";
        copy.id = SE.slugId(src.id + "_v" + (state.conditions.length + 1), "cond_" + (state.conditions.length + 1));
        state.conditions.push(copy);
        activeCondIdx = state.conditions.length - 1;
        setError("");
        render();
      });

      const delBtn = el("button", "Remove", "quiet small");
      delBtn.type = "button";
      delBtn.disabled = state.conditions.length <= 1;
      delBtn.addEventListener("click", () => {
        if (state.conditions.length <= 1) return;
        state.conditions.splice(activeCondIdx, 1);
        activeCondIdx = Math.max(0, activeCondIdx - 1);
        selectedNode = null;
        setError("");
        render();
      });

      const facBtn = el("button", "2×2 Structure × Rule", "quiet small");
      facBtn.type = "button";
      facBtn.title = "Cross your first two communication structures with Signatory vs. Private Vote (4 conditions)";
      facBtn.addEventListener("click", buildFactorial2x2);

      actions.append(addBtn, dupBtn, delBtn, facBtn);
      strip.append(actions);
      return strip;
    }

    function renderStep1() {
      const cond = activeCond();
      const wrap = el("div", null, "studio-step-body");

      const condBar = el("div", null, "studio-inline-row");
      const nameWrap = el("label", null, "builder-field");
      nameWrap.append(el("span", `Condition ${String.fromCharCode(65 + activeCondIdx)} name`));
      const nameInput = el("input");
      nameInput.type = "text";
      nameInput.maxLength = 80;
      nameInput.value = cond.title;
      nameInput.addEventListener("input", () => {
        cond.title = nameInput.value;
        const tabStrong = container.querySelectorAll(".studio-cond-tab strong")[activeCondIdx];
        if (tabStrong) tabStrong.textContent = `Cond ${String.fromCharCode(65 + activeCondIdx)}: ${shortLabel(cond.title, 22)}`;
      });
      nameWrap.append(nameInput);

      const idWrap = el("label", null, "builder-field");
      idWrap.append(el("span", "Condition ID (for CSV & JSON)"));
      const idInput = el("input");
      idInput.type = "text";
      idInput.maxLength = 32;
      idInput.value = cond.id;
      idInput.addEventListener("input", () => { cond.id = idInput.value; });
      idWrap.append(idInput);

      condBar.append(nameWrap, idWrap);
      wrap.append(condBar);

      const lead = el("p",
        "Pick a canonical team structure for this condition, import any of the 207 graphs from the Team Structures Atlas, or jump to Step 2 to draw custom directed links.",
        "builder-intro");
      wrap.append(lead);

      // 12 Preset Cards Grid
      const grid = el("div", null, "studio-preset-grid");
      for (const preset of SE.PRESETS) {
        const previewCond = SE.makeConditionFromPreset(
          preset.id, preset.id, preset.name,
          Math.max(3, state.roles.length),
          state.roles.map((_, i) => i),
          state.roles
        );
        const card = el("div", null, "studio-preset-card" + (cond.presetId === preset.id ? " active" : ""));
        const top = el("div", null, "studio-preset-top");
        top.append(el("strong", preset.name), el("span", preset.short, "studio-pill"));
        const svgWrap = el("div", null, "studio-preset-svg");
        svgWrap.append(renderGraphSvg(previewCond, state.roles, {interactive: false}));
        const desc = el("p", preset.summary, "studio-preset-desc");
        const foot = el("div", null, "studio-preset-foot");
        const pickBtn = el("button", cond.presetId === preset.id ? "Selected" : "Choose structure",
          cond.presetId === preset.id ? "primary small" : "quiet small");
        pickBtn.type = "button";
        pickBtn.addEventListener("click", () => applyPresetToActive(preset.id));
        const atlasLink = el("a", "Atlas ↗", "studio-tiny-link");
        atlasLink.href = atlasHref + "#" + preset.atlasRef;
        atlasLink.target = "_blank";
        atlasLink.rel = "noopener noreferrer";
        foot.append(pickBtn, atlasLink);
        card.append(top, svgWrap, desc, foot);
        grid.append(card);
      }
      wrap.append(grid);

      // 207-Network Atlas Code Importer
      const atlasBox = el("div", null, "studio-atlas-box");
      const atlasHead = el("div", null, "studio-atlas-head");
      atlasHead.append(el("h3", "Import any of the 207 networks from the Team Structures Atlas"));
      const browseLink = el("a", "Open 207-network Atlas gallery ↗", "studio-tiny-link");
      browseLink.href = atlasHref + "#network-gallery";
      browseLink.target = "_blank";
      browseLink.rel = "noopener noreferrer";
      atlasHead.append(browseLink);

      const atlasControls = el("div", null, "studio-atlas-controls");
      const codeInput = el("input");
      codeInput.type = "text";
      codeInput.placeholder = "e.g. g5-001d or g6-1bbc";
      codeInput.value = cond.atlasCode || "";
      codeInput.setAttribute("aria-label", "Atlas network code");
      const loadCodeBtn = el("button", "Apply Atlas code", "quiet small");
      loadCodeBtn.type = "button";
      loadCodeBtn.addEventListener("click", () => applyAtlasCodeToActive(codeInput.value));

      const famousSelect = el("select");
      famousSelect.setAttribute("aria-label", "Famous Atlas networks");
      famousSelect.append(opt("", "Quick-pick a famous Atlas graph…"),
        ...SE.ATLAS_FAMOUS.map(f => opt(f.code, f.label)));
      famousSelect.addEventListener("change", () => {
        if (!famousSelect.value) return;
        codeInput.value = famousSelect.value;
        applyAtlasCodeToActive(famousSelect.value);
      });

      const customBtn = el("button", "Draw custom graph →", "quiet small");
      customBtn.type = "button";
      customBtn.addEventListener("click", () => { step = 2; render(); });

      atlasControls.append(codeInput, loadCodeBtn, famousSelect, customBtn);
      atlasBox.append(atlasHead,
        el("p", "Copy any code (g2-0000 to g6-7fff) from the interactive Atlas. Importing automatically adds role slots if the graph needs more people.", "builder-hint"),
        atlasControls);
      wrap.append(atlasBox);

      return wrap;
    }

    function renderStep2() {
      const cond = activeCond();
      ensureConditionIntegrity(cond);
      const wrap = el("div", null, "studio-step-body");
      const stats = SE.analyzeCondition(cond, state.roles, probeFrom, probeTo);
      probeFrom = stats.probeFrom;
      probeTo = stats.probeTo;

      const cols = el("div", null, "studio-two-col");

      // LEFT: Interactive SVG + Graph Math
      const left = el("div", null, "studio-card");
      left.append(el("h3", `Communication topology — ${cond.title}`));
      left.append(el("p",
        selectedNode === null
          ? "Click a sender node, then click a recipient node to toggle a directed arrow (sender → recipient). Solid lines are two-way; amber curved arrows are one-way."
          : `Selected sender: ${state.roles[selectedNode]?.name}. Click another node to toggle the link ${state.roles[selectedNode]?.name} → target, or click it again to cancel.`,
        "builder-hint"));

      const svgStage = el("div", null, "studio-svg-stage");
      svgStage.append(renderGraphSvg(cond, state.roles, {
        interactive: true,
        selectedFrom: selectedNode,
        highlightPath: stats.probe.path,
        onNodeClick: idx => {
          if (selectedNode === null) {
            selectedNode = idx;
          } else if (selectedNode === idx) {
            selectedNode = null;
          } else {
            cond.edges[selectedNode][idx] = !cond.edges[selectedNode][idx];
            cond.presetId = "custom";
            cond.atlasCode = SE.encodeAtlasCode(cond.activeRoles, cond.edges) || "";
            selectedNode = null;
          }
          render();
        }
      }));
      left.append(svgStage);

      // Quick graph mutation toolbar
      const tools = el("div", null, "studio-mini-toolbar");
      const mkTool = (label, fn) => {
        const b = el("button", label, "quiet small");
        b.type = "button";
        b.addEventListener("click", () => {
          fn();
          cond.presetId = "custom";
          cond.atlasCode = SE.encodeAtlasCode(cond.activeRoles, cond.edges) || "";
          selectedNode = null;
          render();
        });
        return b;
      };
      tools.append(
        mkTool("Connect all", () => {
          for (const u of cond.activeRoles) for (const v of cond.activeRoles) if (u !== v) cond.edges[u][v] = true;
        }),
        mkTool("Make two-way", () => {
          for (const u of cond.activeRoles) for (const v of cond.activeRoles) {
            if (u !== v && (cond.edges[u][v] || cond.edges[v][u])) { cond.edges[u][v] = true; cond.edges[v][u] = true; }
          }
        }),
        mkTool("Reverse arrows", () => {
          const next = SE.emptyMatrix(state.roles.length);
          for (const u of cond.activeRoles) for (const v of cond.activeRoles) next[v][u] = Boolean(cond.edges[u][v]);
          cond.edges = next;
        }),
        mkTool("Clear links", () => { cond.edges = SE.emptyMatrix(state.roles.length); })
      );
      left.append(tools);

      // Graph Math + Path Probe
      const mathBox = el("div", null, "studio-math-box");
      const chips = el("div", null, "studio-stat-chips");
      chips.append(
        el("span", `n = ${stats.n}`, "studio-chip"),
        el("span", `${stats.directedEdges} directed links`, "studio-chip"),
        el("span", `${stats.mutualPairs} two-way · ${stats.oneWayEdges} one-way`, "studio-chip"),
        el("span", `Density ${(stats.density * 100).toFixed(0)}%`, "studio-chip"),
        el("span", `Diameter ${Number.isFinite(stats.diameter) ? stats.diameter : "∞"}`, "studio-chip")
      );
      if (stats.undirectedCode) {
        chips.append(el("span", `Atlas ${stats.undirectedCode}`, "studio-chip code"));
      }
      mathBox.append(chips);

      // Reachability probe
      const probeRow = el("div", null, "studio-probe-row");
      const fromSel = el("select");
      fromSel.setAttribute("aria-label", "Path probe from role");
      const toSel = el("select");
      toSel.setAttribute("aria-label", "Path probe to role");
      for (const idx of cond.activeRoles) {
        fromSel.append(opt(idx, state.roles[idx].name));
        toSel.append(opt(idx, state.roles[idx].name));
      }
      fromSel.value = String(probeFrom);
      toSel.value = String(probeTo);
      fromSel.addEventListener("change", () => { probeFrom = Number(fromSel.value); render(); });
      toSel.addEventListener("change", () => { probeTo = Number(toSel.value); render(); });
      probeRow.append(el("span", "Shortest path:"), fromSel, el("span", "→"), toSel);
      mathBox.append(probeRow);

      const pathText = Number.isFinite(stats.probe.hops)
        ? `${stats.probe.hops} hop${stats.probe.hops === 1 ? "" : "s"}: ` +
          stats.probe.path.map(i => state.roles[i].name).join(" → ") +
          (stats.probe.hops > stats.effectiveHopsBudget
            ? ` (⚠ needs ${stats.probe.hops} simultaneous rounds; condition currently has ${stats.simCommRounds})`
            : " (✓ reachable under current rounds)")
        : "Unreachable — no directed path exists between these roles.";
      mathBox.append(el("p", pathText, "studio-probe-out" + (!Number.isFinite(stats.probe.hops) || stats.probe.hops > stats.effectiveHopsBudget ? " warn" : "")));
      left.append(mathBox);

      // RIGHT: Active Roles & Directed Matrix
      const right = el("div", null, "studio-stack");

      const rosterCard = el("div", null, "studio-card");
      const rosterHead = el("div", null, "studio-card-head");
      rosterHead.append(el("h3", "Roles active in this condition"));
      const addRoleBtn = el("button", "+ Add role to roster", "quiet small");
      addRoleBtn.type = "button";
      addRoleBtn.disabled = state.roles.length >= 6;
      addRoleBtn.addEventListener("click", () => { addRosterRole(); render(); });
      rosterHead.append(addRoleBtn);
      rosterCard.append(rosterHead,
        el("p", "Check or uncheck roles to vary team composition across conditions (e.g., 3-person team vs. 3-person + Red-Team Critic).", "builder-hint"));

      const roleList = el("div", null, "studio-roster-list");
      state.roles.forEach((role, idx) => {
        const isActive = cond.activeRoles.includes(idx);
        const row = el("div", null, "studio-roster-row" + (isActive ? "" : " inactive"));
        const cb = el("input");
        cb.type = "checkbox";
        cb.checked = isActive;
        cb.disabled = isActive && cond.activeRoles.length <= 2;
        cb.setAttribute("aria-label", `Include ${role.name} in ${cond.title}`);
        cb.addEventListener("change", () => {
          if (cb.checked) {
            if (!cond.activeRoles.includes(idx)) cond.activeRoles.push(idx);
          } else if (cond.activeRoles.length > 2) {
            cond.activeRoles = cond.activeRoles.filter(i => i !== idx);
          }
          ensureConditionIntegrity(cond);
          render();
        });
        const badge = el("span", String(idx + 1), "studio-role-dot");
        badge.style.background = roleColor(role.type);
        const nameIn = el("input");
        nameIn.type = "text";
        nameIn.value = role.name;
        nameIn.maxLength = 64;
        nameIn.setAttribute("aria-label", `Role ${idx + 1} name`);
        nameIn.addEventListener("change", () => { role.name = nameIn.value.trim() || ("Role " + (idx + 1)); render(); });

        const typeSel = el("select");
        typeSel.setAttribute("aria-label", `${role.name} type`);
        for (const rt of SE.ROLE_TYPES) typeSel.append(opt(rt.id, rt.label));
        typeSel.value = role.type;
        typeSel.addEventListener("change", () => { role.type = typeSel.value; render(); });

        const rmBtn = el("button", "×", "quiet small studio-x");
        rmBtn.type = "button";
        rmBtn.disabled = state.roles.length <= 2;
        rmBtn.setAttribute("aria-label", `Remove ${role.name} from study`);
        rmBtn.addEventListener("click", () => { removeRosterRole(idx); render(); });

        row.append(cb, badge, nameIn, typeSel, rmBtn);
        roleList.append(row);
      });
      rosterCard.append(roleList);
      right.append(rosterCard);

      // Directed Adjacency Matrix
      const matCard = el("div", null, "studio-card");
      matCard.append(el("h3", "Directed link matrix (Row → Column)"));
      const tableWrap = el("div", null, "studio-matrix-wrap");
      const table = el("table", null, "studio-matrix");
      const thead = table.createTHead().insertRow();
      thead.append(el("th", "From \\ To"));
      for (const v of cond.activeRoles) thead.append(el("th", `${v + 1}. ${shortLabel(state.roles[v].name, 8)}`));
      const tbody = table.createTBody();
      for (const u of cond.activeRoles) {
        const tr = tbody.insertRow();
        tr.append(el("th", `${u + 1}. ${shortLabel(state.roles[u].name, 10)}`));
        for (const v of cond.activeRoles) {
          const td = tr.insertCell();
          if (u === v) {
            td.textContent = "—";
            td.className = "diag";
          } else {
            const box = el("input");
            box.type = "checkbox";
            box.checked = Boolean(cond.edges[u]?.[v]);
            box.setAttribute("aria-label", `${state.roles[u].name} sends to ${state.roles[v].name}`);
            box.addEventListener("change", () => {
              cond.edges[u][v] = box.checked;
              cond.presetId = "custom";
              cond.atlasCode = SE.encodeAtlasCode(cond.activeRoles, cond.edges) || "";
              render();
            });
            td.append(box);
          }
        }
      }
      tableWrap.append(table);
      matCard.append(tableWrap);
      right.append(matCard);

      cols.append(left, right);
      wrap.append(cols);
      return wrap;
    }

    function renderStep3() {
      const cond = activeCond();
      ensureConditionIntegrity(cond);
      const wrap = el("div", null, "studio-step-body");
      const cols = el("div", null, "studio-two-col");

      // LEFT: Parameterized Rounds
      const roundsCard = el("div", null, "studio-card");
      const rHead = el("div", null, "studio-card-head");
      rHead.append(el("h3", `Discussion rounds — ${cond.title}`));
      const addRoundBtn = el("button", "+ Add round", "quiet small");
      addRoundBtn.type = "button";
      addRoundBtn.disabled = cond.rounds.length >= 5;
      addRoundBtn.addEventListener("click", () => {
        cond.rounds.push({type: "exchange", delivery: "simultaneous", anonymous: false});
        render();
      });
      rHead.append(addRoundBtn);
      roundsCard.append(rHead);

      // Quick round pattern selector
      const patRow = el("div", null, "studio-pattern-row");
      const patSel = el("select");
      patSel.setAttribute("aria-label", "Apply a round pattern");
      patSel.append(
        opt("", "Quick-apply a debate round pattern…"),
        opt("sealed2", "2 sealed rounds (Opening → Exchange)"),
        opt("sealed3", "3 sealed rounds (Opening → Exchange → Exchange)"),
        opt("anchor", "Leader-first anchoring (Leader frame → Exchange)"),
        opt("redteam", "Red-team debate (Opening → Critique → Rebuttal)"),
        opt("seq", "Sequential handoff (1 sequential relay pass)"),
        opt("delphi", "Anonymous Delphi (2 anonymous sealed rounds)"),
        opt("prepost", "Private pre/post check (Private check → Exchange → Private check)")
      );
      patSel.addEventListener("change", () => {
        const patterns = {
          sealed2: [{type: "opening", delivery: "simultaneous", anonymous: false}, {type: "exchange", delivery: "simultaneous", anonymous: false}],
          sealed3: [{type: "opening", delivery: "simultaneous", anonymous: false}, {type: "exchange", delivery: "simultaneous", anonymous: false}, {type: "exchange", delivery: "simultaneous", anonymous: false}],
          anchor: [{type: "leader_frame", delivery: "simultaneous", anonymous: false}, {type: "exchange", delivery: "simultaneous", anonymous: false}],
          redteam: [{type: "opening", delivery: "simultaneous", anonymous: false}, {type: "critique", delivery: "simultaneous", anonymous: false}, {type: "rebuttal", delivery: "simultaneous", anonymous: false}],
          seq: [{type: "exchange", delivery: "sequential", anonymous: false}],
          delphi: [{type: "opening", delivery: "simultaneous", anonymous: true}, {type: "exchange", delivery: "simultaneous", anonymous: true}],
          prepost: [{type: "private_check", delivery: "simultaneous", anonymous: false}, {type: "exchange", delivery: "simultaneous", anonymous: false}, {type: "private_check", delivery: "simultaneous", anonymous: false}]
        };
        if (patterns[patSel.value]) {
          cond.rounds = patterns[patSel.value];
          render();
        }
      });
      patRow.append(patSel);
      roundsCard.append(patRow);

      const roundList = el("div", null, "studio-round-list");
      cond.rounds.forEach((rd, ri) => {
        const rdDef = SE.ROUND_TYPES.find(t => t.id === rd.type) || SE.ROUND_TYPES[1];
        const card = el("div", null, "studio-round-card");
        const top = el("div", null, "studio-round-top");
        top.append(el("strong", `Round ${ri + 1}`));
        const mv = el("div", null, "studio-round-btns");
        const up = el("button", "↑", "quiet small"); up.type = "button"; up.disabled = ri === 0;
        up.setAttribute("aria-label", `Move round ${ri + 1} up`);
        up.addEventListener("click", () => {
          [cond.rounds[ri - 1], cond.rounds[ri]] = [cond.rounds[ri], cond.rounds[ri - 1]];
          render();
        });
        const dn = el("button", "↓", "quiet small"); dn.type = "button"; dn.disabled = ri === cond.rounds.length - 1;
        dn.setAttribute("aria-label", `Move round ${ri + 1} down`);
        dn.addEventListener("click", () => {
          [cond.rounds[ri + 1], cond.rounds[ri]] = [cond.rounds[ri], cond.rounds[ri + 1]];
          render();
        });
        const rm = el("button", "×", "quiet small"); rm.type = "button"; rm.disabled = cond.rounds.length <= 1;
        rm.setAttribute("aria-label", `Remove round ${ri + 1}`);
        rm.addEventListener("click", () => { cond.rounds.splice(ri, 1); render(); });
        mv.append(up, dn, rm);
        top.append(mv);

        const grid = el("div", null, "studio-round-fields");
        const typeSel = el("select");
        typeSel.setAttribute("aria-label", `Round ${ri + 1} stage type`);
        for (const rt of SE.ROUND_TYPES) typeSel.append(opt(rt.id, rt.label));
        typeSel.value = rd.type;
        typeSel.addEventListener("change", () => { rd.type = typeSel.value; render(); });

        const delSel = el("select");
        delSel.setAttribute("aria-label", `Round ${ri + 1} delivery timing`);
        delSel.append(opt("simultaneous", "Simultaneous (sealed)"), opt("sequential", "Sequential (turn-by-turn)"));
        delSel.value = rd.delivery;
        delSel.disabled = !rdDef.delivers;
        delSel.addEventListener("change", () => { rd.delivery = delSel.value; render(); });

        const anonLabel = el("label", null, "studio-check-inline");
        const anonCb = el("input");
        anonCb.type = "checkbox";
        anonCb.checked = Boolean(rd.anonymous);
        anonCb.disabled = !rdDef.delivers;
        anonCb.addEventListener("change", () => { rd.anonymous = anonCb.checked; render(); });
        anonLabel.append(anonCb, el("span", "Anonymous relay"));

        grid.append(typeSel, delSel, anonLabel);
        const speakers = SE.roundSpeakers(cond, rd, state.roles).map(i => state.roles[i].name).join(", ");
        card.append(top, grid, el("small", `${rdDef.hint} Speakers: ${speakers}.`, "builder-hint"));
        roundList.append(card);
      });
      roundsCard.append(roundList);

      // RIGHT: Separated Authority & Decision Rules
      const authCard = el("div", null, "studio-card");
      authCard.append(el("h3", "Authority & final decision rule"),
        el("p", "Keep communication access separate from formal decision rights. You can move signing authority, tie-breaking, or veto rights independently.", "builder-hint"));

      const ruleSel = el("select");
      for (const dr of SE.DECISION_RULES) ruleSel.append(opt(dr.id, dr.label));
      ruleSel.value = cond.rule;
      ruleSel.addEventListener("change", () => {
        cond.rule = ruleSel.value;
        ensureConditionIntegrity(cond);
        render();
      });
      const ruleDef = SE.DECISION_RULES.find(r => r.id === cond.rule) || SE.DECISION_RULES[0];
      const ruleField = el("label", null, "builder-field");
      ruleField.append(el("span", "Decision rule"), ruleSel, el("small", ruleDef.hint));
      authCard.append(ruleField);

      const coordSel = el("select");
      for (const idx of cond.activeRoles) coordSel.append(opt(idx, state.roles[idx].name));
      coordSel.value = String(cond.coordinator);
      coordSel.addEventListener("change", () => { cond.coordinator = Number(coordSel.value); render(); });
      const coordField = el("label", null, "builder-field");
      coordField.append(el("span", "Coordinator / hub role"), coordSel,
        el("small", "Speaks in 'Coordinator framing' rounds and serves as the alignment baseline metric."));
      authCard.append(coordField);

      if (["leader", "judge", "veto"].includes(cond.rule)) {
        const sigSel = el("select");
        for (const idx of cond.activeRoles) sigSel.append(opt(idx, state.roles[idx].name));
        sigSel.value = String(cond.signatory);
        sigSel.addEventListener("change", () => { cond.signatory = Number(sigSel.value); render(); });
        const sigField = el("label", null, "builder-field");
        sigField.append(el("span", cond.rule === "judge" ? "Adjudicating judge" : cond.rule === "veto" ? "Final proposer" : "Signing authority"), sigSel);
        authCard.append(sigField);
      }

      if (cond.rule === "vote") {
        const tieSel = el("select");
        tieSel.append(opt("", "Listed option order only"));
        for (const idx of cond.activeRoles) tieSel.append(opt(idx, state.roles[idx].name + "'s ballot"));
        tieSel.value = cond.tieBreaker === null ? "" : String(cond.tieBreaker);
        tieSel.addEventListener("change", () => { cond.tieBreaker = tieSel.value === "" ? null : Number(tieSel.value); render(); });
        const tieField = el("label", null, "builder-field");
        tieField.append(el("span", "Tie-breaker"), tieSel);
        authCard.append(tieField);
      }

      if (cond.rule === "veto") {
        const vWrap = el("fieldset", null, "studio-veto-box");
        vWrap.append(el("legend", "Veto holders (Approve / Veto)"));
        for (const idx of cond.activeRoles) {
          const lbl = el("label", null, "studio-check-inline");
          const cb = el("input");
          cb.type = "checkbox";
          cb.checked = (cond.vetoHolders || []).includes(idx);
          cb.addEventListener("change", () => {
            const set = new Set(cond.vetoHolders || []);
            if (cb.checked) set.add(idx); else set.delete(idx);
            cond.vetoHolders = [...set].sort((a, b) => a - b);
            render();
          });
          lbl.append(cb, el("span", state.roles[idx].name));
          vWrap.append(lbl);
        }
        authCard.append(vWrap);
      }

      const calls = SE.estimateConditionCalls(cond, state.roles);
      authCard.append(el("p", `Estimated model calls for "${cond.title}": ${calls} call${calls === 1 ? "" : "s"} per case.`, "studio-budget-note"));

      cols.append(roundsCard, authCard);
      wrap.append(cols);
      return wrap;
    }

    function renderStep4() {
      const wrap = el("div", null, "studio-step-body");
      if (Array.isArray(existingCases) && existingCases.length > 1) {
        wrap.append(el("p",
          `This study has ${existingCases.length} cases. Editing here updates Case 1 and preserves Cases 2–${existingCases.length} automatically.`,
          "studio-callout"));
      }

      const scenCard = el("div", null, "studio-card");
      scenCard.append(el("h3", "Shared scenario & decision choices"));

      const ctxArea = el("textarea"); ctxArea.rows = 3; ctxArea.maxLength = 8000; ctxArea.value = state.context;
      ctxArea.addEventListener("input", () => { state.context = ctxArea.value; });
      const ctxField = el("label", null, "builder-field");
      ctxField.append(el("span", "Shared organizational context"), ctxArea);

      const taskArea = el("textarea"); taskArea.rows = 2; taskArea.maxLength = 8000; taskArea.value = state.task;
      taskArea.addEventListener("input", () => { state.task = taskArea.value; });
      const taskField = el("label", null, "builder-field");
      taskField.append(el("span", "Decision task (Case 1)"), taskArea);

      const optArea = el("textarea"); optArea.rows = 3; optArea.value = state.options.join("\n");
      const ansSel = el("select");
      const refreshAnswer = () => {
        const opts = optArea.value.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
        state.options = opts;
        ansSel.replaceChildren(opt("", "No answer key (unscored)"), ...opts.map(v => opt(v, v)));
        if (opts.includes(state.answer)) ansSel.value = state.answer;
        else { state.answer = ""; ansSel.value = ""; }
      };
      optArea.addEventListener("input", refreshAnswer);
      ansSel.addEventListener("change", () => { state.answer = ansSel.value; });
      refreshAnswer();

      const optField = el("label", null, "builder-field");
      optField.append(el("span", "Decision options (2 to 6, one per line)"), optArea);
      const ansField = el("label", null, "builder-field");
      ansField.append(el("span", "Scoring key (researcher-only, never shown to agents)"), ansSel);

      const splitRow = el("div", null, "builder-grid");
      splitRow.append(optField, ansField);
      scenCard.append(ctxField, taskField, splitRow);
      wrap.append(scenCard);

      // Per-role responsibilities & private evidence
      const evCard = el("div", null, "studio-card");
      const evHead = el("div", null, "studio-card-head");
      evHead.append(el("h3", "Role briefs & private evidence (Case 1)"));
      const addBtn = el("button", "+ Add role", "quiet small");
      addBtn.type = "button";
      addBtn.disabled = state.roles.length >= 6;
      addBtn.addEventListener("click", () => { addRosterRole(); render(); });
      evHead.append(addBtn);
      evCard.append(evHead, el("p", "Each agent receives only its own private evidence. Teammates learn it only if communication links and rounds allow sharing.", "builder-hint"));

      const roleGrid = el("div", null, "builder-role-list");
      state.roles.forEach((role, idx) => {
        const fs = el("fieldset", null, "builder-role");
        const lg = el("legend", `${idx + 1}. ${role.name}`);
        const nameIn = el("input"); nameIn.type = "text"; nameIn.value = role.name; nameIn.maxLength = 64;
        nameIn.addEventListener("input", () => { role.name = nameIn.value; lg.textContent = `${idx + 1}. ${role.name || "Role " + (idx + 1)}`; });
        const typeSel = el("select");
        for (const rt of SE.ROLE_TYPES) typeSel.append(opt(rt.id, rt.label));
        typeSel.value = role.type;
        typeSel.addEventListener("change", () => { role.type = typeSel.value; });
        const briefIn = el("textarea"); briefIn.rows = 2; briefIn.maxLength = 4000; briefIn.value = role.brief;
        briefIn.addEventListener("input", () => { role.brief = briefIn.value; });
        const privIn = el("textarea"); privIn.rows = 2; privIn.maxLength = 6000; privIn.value = role.private;
        privIn.addEventListener("input", () => { role.private = privIn.value; });
        const f1 = el("label", null, "builder-field"); f1.append(el("span", "Role name"), nameIn);
        const f2 = el("label", null, "builder-field"); f2.append(el("span", "Role type"), typeSel);
        const f3 = el("label", null, "builder-field"); f3.append(el("span", "Responsibilities"), briefIn);
        const f4 = el("label", null, "builder-field"); f4.append(el("span", "Private evidence (optional)"), privIn);
        fs.append(lg, f1, f2, f3, f4);
        roleGrid.append(fs);
      });
      evCard.append(roleGrid);
      wrap.append(evCard);
      return wrap;
    }

    function renderStep5() {
      const wrap = el("div", null, "studio-step-body");

      // Side-by-side condition cards
      const grid = el("div", null, "studio-compare-grid");
      let totalCalls = 0;
      for (const [ci, c] of state.conditions.entries()) {
        const st = SE.analyzeCondition(c, state.roles);
        const calls = SE.estimateConditionCalls(c, state.roles);
        totalCalls += calls;
        const card = el("div", null, "studio-compare-card");
        card.append(el("h4", `Cond ${String.fromCharCode(65 + ci)}: ${c.title}`),
          renderGraphSvg(c, state.roles, {interactive: false}));
        const ul = el("ul", null, "studio-spec-list");
        ul.append(
          el("li", `Roles (${c.activeRoles.length}): ${c.activeRoles.map(i => state.roles[i].name).join(", ")}`),
          el("li", `Links: ${st.directedEdges} (${st.isSymmetric ? "two-way" : "directed"}${st.undirectedCode ? ", " + st.undirectedCode : ""})`),
          el("li", `Rounds (${c.rounds.length}): ${c.rounds.map(r => r.type + (r.delivery === "sequential" ? "/seq" : "") + (r.anonymous ? "/anon" : "")).join(" → ")}`),
          el("li", `Rule: ${SE.describeDecisionRule(c, state.roles)}`),
          el("li", `Calls / case: ${calls}`)
        );
        card.append(ul);
        grid.append(card);
      }
      wrap.append(grid);

      // Hygiene check
      const issues = SE.compareConditionsHygiene(state);
      const hyBox = el("div", null, "studio-hygiene " + (issues.length ? "warn" : "ok"));
      if (issues.length) {
        hyBox.append(el("strong", "Methodological checks to review:"));
        const ul = el("ul");
        for (const msg of issues) ul.append(el("li", msg));
        hyBox.append(ul);
      } else {
        hyBox.append(el("strong", `✓ Design checks passed — ${state.conditions.length} condition${state.conditions.length === 1 ? "" : "s"}, ${totalCalls} model call${totalCalls === 1 ? "" : "s"} per case.`));
      }
      wrap.append(hyBox);

      // Try live compilation to show exact CLI commands, metrics & JSON preview
      try {
        const compiled = compileCurrent();
        const metricRow = el("div", null, "studio-stat-chips");
        metricRow.append(el("strong", "Auto-scored metrics: "));
        for (const key of Object.keys(compiled.metrics || {})) {
          metricRow.append(el("span", key, "studio-chip code"));
        }
        wrap.append(metricRow);

        const cmds = SE.generateCliCommands(compiled);
        const cliBox = el("div", null, "studio-card");
        cliBox.append(el("h3", "Run the exported study JSON with the repository harness"));
        cliBox.append(el("p",
          "Download the study JSON below, then either import it in the Browser Workbench or run it directly from your terminal with run.py:",
          "builder-hint"));

        const makeCmdBlock = (title, cmd) => {
          const blk = el("div", null, "studio-cmd-block");
          const hd = el("div", null, "studio-cmd-head");
          hd.append(el("span", title));
          const copyBtn = el("button", "Copy command", "quiet small");
          copyBtn.type = "button";
          copyBtn.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(cmd);
              copyBtn.textContent = "Copied!";
              window.setTimeout(() => { copyBtn.textContent = "Copy command"; }, 1800);
            } catch {
              setInfo("Select and copy the command from the box.");
            }
          });
          hd.append(copyBtn);
          const pre = el("pre", cmd, "studio-cmd-pre");
          blk.append(hd, pre);
          return blk;
        };

        cliBox.append(
          makeCmdBlock("1. Free scripted wiring check (0 API calls)", cmds.scripted),
          makeCmdBlock("2. Live LLM batch experiment (3 repetitions → JSON + CSV)", cmds.live)
        );
        wrap.append(cliBox);

        const jsonDet = el("details", null, "studio-json-preview");
        jsonDet.append(el("summary", `Inspect compiled engine JSON (${compiled.protocol.length} protocol steps, ${Object.keys(compiled.roles).length} roles, ${compiled.cases.length} case${compiled.cases.length === 1 ? "" : "s"})`));
        jsonDet.append(el("pre", JSON.stringify(compiled, null, 2)));
        wrap.append(jsonDet);
      } catch (err) {
        wrap.append(el("p", "Fix before exporting: " + err.message, "builder-error"));
      }

      return wrap;
    }

    function render() {
      const root = el("form", null, "studio-wizard");

      // Persistent header: Study title (exact label "Study title" for browser_smoke.py!) + 5-step stepper
      const topBar = el("div", null, "studio-top-bar");
      const titleField = el("label", null, "builder-field studio-title-field");
      titleField.append(el("span", "Study title"));
      const titleInput = el("input");
      titleInput.type = "text";
      titleInput.required = true;
      titleInput.maxLength = 120;
      titleInput.value = state.title;
      titleInput.addEventListener("input", () => { state.title = titleInput.value; });
      titleField.append(titleInput);
      topBar.append(titleField);

      const stepper = el("nav", null, "studio-stepper");
      stepper.setAttribute("aria-label", "Studio wizard steps");
      for (const s of STEPS) {
        const b = el("button", null, "studio-step-btn" + (step === s.num ? " active" : step > s.num ? " done" : ""));
        b.type = "button";
        b.setAttribute("aria-current", step === s.num ? "step" : "false");
        b.append(el("span", String(s.num), "studio-step-num"), el("span", s.label));
        b.addEventListener("click", () => { step = s.num; selectedNode = null; setError(""); render(); });
        stepper.append(b);
      }
      topBar.append(stepper);
      root.append(topBar);

      if (step <= 3) {
        root.append(renderConditionStrip());
      }

      if (step === 1) root.append(renderStep1());
      else if (step === 2) root.append(renderStep2());
      else if (step === 3) root.append(renderStep3());
      else if (step === 4) root.append(renderStep4());
      else root.append(renderStep5());

      // Persistent Footer
      const footer = el("div", null, "studio-footer");
      const navBtns = el("div", null, "studio-nav-btns");
      const backBtn = el("button", "← Back", "quiet");
      backBtn.type = "button";
      backBtn.disabled = step <= 1;
      backBtn.addEventListener("click", () => { step = Math.max(1, step - 1); selectedNode = null; setError(""); render(); });

      const nextBtn = el("button", step < 5 ? `Next: ${STEPS[step].label} →` : "Step 5 of 5", "quiet");
      nextBtn.type = "button";
      nextBtn.disabled = step >= 5;
      nextBtn.addEventListener("click", () => { step = Math.min(5, step + 1); selectedNode = null; setError(""); render(); });
      navBtns.append(backBtn, nextBtn);

      const err = el("p", statusMsg, "builder-error studio-error" + (!statusError && statusMsg ? " ok" : ""));
      err.setAttribute("role", "alert");

      const actionBtns = el("div", null, "studio-action-btns");

      if (opts.onDownloadMd) {
        const mdBtn = el("button", "Protocol (.md)", "quiet");
        mdBtn.type = "button";
        mdBtn.addEventListener("click", () => {
          try {
            const pack = compileCurrent();
            opts.onDownloadMd(pack);
            setInfo("Downloaded Markdown protocol summary.");
          } catch (e) { setError(e.message); }
        });
        actionBtns.append(mdBtn);
      }

      if (opts.onDownloadJson) {
        const jsonBtn = el("button", "Download study JSON", mode === "standalone" ? "primary" : "quiet");
        jsonBtn.type = mode === "standalone" ? "submit" : "button";
        if (mode !== "standalone") {
          jsonBtn.addEventListener("click", () => {
            try {
              const pack = compileCurrent();
              opts.onDownloadJson(pack);
              setInfo("Downloaded runnable study JSON (" + pack.id + ".json).");
            } catch (e) { setError(e.message); }
          });
        }
        actionBtns.append(jsonBtn);
      }

      if (opts.onUse) {
        const useLabel = opts.useLabel || (mode === "standalone" ? "Open in Workbench →" : "Use this study");
        const useBtn = el("button", useLabel, mode === "standalone" ? "quiet" : "primary");
        useBtn.type = mode === "standalone" ? "button" : "submit";
        if (mode === "standalone") {
          useBtn.addEventListener("click", async () => {
            try {
              const pack = compileCurrent();
              await opts.onUse(pack);
            } catch (e) { setError(e.message); }
          });
        }
        actionBtns.append(useBtn);
      }

      footer.append(navBtns, actionBtns);
      root.append(err, footer);

      root.addEventListener("submit", async event => {
        event.preventDefault();
        setError("");
        try {
          const pack = compileCurrent();
          if (mode === "standalone" && opts.onDownloadJson) {
            opts.onDownloadJson(pack);
            setInfo("Downloaded runnable study JSON (" + pack.id + ".json). Import it in the Workbench or run with run.py.");
          } else if (opts.onUse) {
            await opts.onUse(pack);
          }
        } catch (e) {
          setError(e.message || "Could not compile this study.");
        }
      });

      container.replaceChildren(root);
    }

    render();

    return {
      load(pack) {
        if (!pack || !pack.study_builder) throw new Error("This file does not contain editable Studio settings.");
        if (pack.study_builder.version === 2) {
          state = SE.normalizeStudio(JSON.parse(JSON.stringify(pack.study_builder)));
          packId = pack.id || null;
          existingCases = Array.isArray(pack.cases) ? JSON.parse(JSON.stringify(pack.cases)) : null;
        } else if (pack.study_builder.version === 1) {
          // Upgrade v1 builder study cleanly into v2 studio state for editing!
          const v1 = pack.study_builder;
          const roles = (v1.roles || []).map((r, i) => ({
            name: r.name, type: i === Number(v1.leader) ? "leader" : "member",
            brief: r.brief, private: r.private || ""
          }));
          const active = roles.map((_, i) => i);
          const rounds = Array.from({length: Number(v1.rounds) || 2}, (_, ri) => ({
            type: ri === 0 ? "opening" : "exchange", delivery: "simultaneous", anonymous: false
          }));
          const mkCond = (presetId, id, title) => {
            const c = SE.makeConditionFromPreset(presetId, id, title, roles.length, active, roles);
            c.rounds = JSON.parse(JSON.stringify(rounds));
            c.rule = v1.rule === "vote" ? "vote" : "leader";
            c.coordinator = Number(v1.leader) || 0;
            c.signatory = Number(v1.leader) || 0;
            c.tieBreaker = Number(v1.leader) || 0;
            return c;
          };
          const conditions = [];
          if (v1.routing === "compare" || v1.routing === "open") conditions.push(mkCond("open_committee", "open", "Open discussion"));
          if (v1.routing === "compare" || v1.routing === "routed") conditions.push(mkCond("hub_spoke", "routed", "Through the leader"));
          state = SE.normalizeStudio({
            version: 2, title: v1.title, context: v1.context, task: v1.task,
            options: v1.options, answer: v1.answer || "", roles, conditions
          });
          packId = pack.id || null;
          existingCases = Array.isArray(pack.cases) ? JSON.parse(JSON.stringify(pack.cases)) : null;
        } else {
          throw new Error("Unsupported builder version.");
        }
        step = 1;
        activeCondIdx = 0;
        selectedNode = null;
        setInfo("Loaded study into the 5-step Studio.");
        render();
      },
      reset() {
        state = SE.studioExample();
        packId = null;
        existingCases = null;
        step = 1;
        activeCondIdx = 0;
        selectedNode = null;
        statusMsg = "";
        statusError = false;
        render();
      },
      getState() { return JSON.parse(JSON.stringify(state)); },
      compile() { return compileCurrent(); }
    };
  }

  window.StudioUI = {mount, renderGraphSvg};
})();
