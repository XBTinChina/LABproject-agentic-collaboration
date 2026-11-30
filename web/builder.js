/* The builder compiles a form into a normal study definition. The Python engine runs it. */
(() => {
  "use strict";

  function example() {
    return {
      title: "Choose a venue for the careers fair",
      context: "A university team is organizing a careers fair for 120 students. The venue must fit everyone and cost at most $6,000. Among feasible options, choose the shortest accessible journey from campus.",
      task: "Choose one of the three venues. Each team member has checked a different part of the proposal.",
      options: ["Library hall", "Riverside centre", "Studio annex"],
      answer: "Riverside centre",
      roles: [
        {name: "Event lead", brief: "Coordinate the fair and weigh each department's evidence.", private: "Step-free travel takes 18 minutes to Library hall, 12 to Riverside centre and 8 to Studio annex."},
        {name: "Finance officer", brief: "Check each venue against the event budget.", private: "The quotes are $6,500 for Library hall, $5,800 for Riverside centre and $4,700 for Studio annex."},
        {name: "Access officer", brief: "Check capacity and whether students can access the venue.", private: "Usable capacities are 150, 130 and 95 respectively. All three sites have step-free access."}
      ],
      leader: 0, rounds: 2, routing: "compare", rule: "leader"
    };
  }

  function roleId(name, index) {
    const word = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 36);
    return "role_" + (index + 1) + (word ? "_" + word : "");
  }

  function cleanText(value, field, max, required = true) {
    const text = typeof value === "string" ? value.trim() : "";
    if (required && !text) throw new Error("Enter " + field + ".");
    if (text.length > max) throw new Error(field + " exceeds " + max + " characters.");
    return text;
  }

  function normalize(input) {
    const d = {
      title: cleanText(input.title, "a study title", 120),
      context: cleanText(input.context, "the shared context", 8000),
      task: cleanText(input.task, "the decision task", 8000),
      options: (input.options || []).map(x => cleanText(x, "a label for every option", 100)),
      roles: (input.roles || []).map(r => ({
        name: cleanText(r.name, "a name for every role", 64),
        brief: cleanText(r.brief, "responsibilities for every role", 4000),
        private: cleanText(r.private, "private evidence", 6000, false)
      })),
      answer: input.answer || "", leader: Number(input.leader), rounds: Number(input.rounds),
      routing: input.routing, rule: input.rule
    };
    if (d.options.length < 2 || d.options.length > 6) throw new Error("Provide 2 to 6 decision options.");
    if (d.roles.length < 2 || d.roles.length > 6) throw new Error("Use 2 to 6 roles.");
    if (new Set(d.options.map(s => s.toLowerCase())).size !== d.options.length) throw new Error("Give each decision option a distinct name.");
    if (new Set(d.roles.map(r => r.name.toLowerCase())).size !== d.roles.length) throw new Error("Give each role a distinct name.");
    if (d.answer && !d.options.includes(d.answer)) throw new Error("Choose an answer from the current options or leave it unscored.");
    if (!Number.isInteger(d.leader) || !d.roles[d.leader]) throw new Error("Choose one team member as leader.");
    if (![1, 2, 3].includes(d.rounds)) throw new Error("Choose one to three discussion rounds.");
    if (!["compare", "open", "routed"].includes(d.routing) || !["leader", "vote"].includes(d.rule)) throw new Error("Choose a supported route and decision rule.");
    return d;
  }

  function newId() {
    const suffix = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID() : Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
    return "discussion_" + suffix.replace(/-/g, "");
  }

  function compile(input, id = newId()) {
    const d = normalize(input);
    const ids = d.roles.map((r, i) => roleId(r.name, i));
    const lead = ids[d.leader], leadName = d.roles[d.leader].name;
    const conditions = {};
    const definitions = [
      ["open", "Open discussion", "Everyone receives every participant's recommendation at the end of each round."],
      ["routed", "Through the leader", "Members send recommendations to " + leadName + " only. The leader sends their own recommendation to everyone and can relay earlier evidence in later rounds."]
    ];
    for (const [route, title, description] of definitions) {
      if (d.routing === "compare" || d.routing === route) {
        conditions[route] = {title, description, settings: {route, instruction: description}};
      }
    }
    const roles = {}, privateInfo = {};
    for (const [i, r] of d.roles.entries()) {
      roles[ids[i]] = r.name + ". " + r.brief;
      privateInfo[ids[i]] = r.private;
    }
    const decisionRule = d.rule === "leader" ? leadName + " makes the final choice."
      : "The most frequent final ballot decides. In a tie, the leader's ballot wins if it is among the tied options. Any remaining tie follows the displayed option order.";
    const options = d.options;
    const protocol = [];
    const relays = [];
    // Initial preferences precede disclosure of the condition; each turn within a round is sealed until delivery.
    for (let round = 1; round <= d.rounds; round++) {
      for (const [i, actor] of ids.entries()) {
        const choice = options[i % options.length];
        const instruction = round === 1
          ? "Give your own starting recommendation and a short explanation based on the information available to you. Mention evidence that teammates will need."
          : "Read the preceding recommendations, respond to the evidence or objections, and give the option you currently favor. Explain what matters most to your choice.";
        protocol.push({id: "r" + round + "_write_" + actor, kind: "act", actor, to: [],
          inbox_order: relays.slice(), options, prompt: instruction,
          demo: choice, demo_text: round === 1
            ? "My opening recommendation is " + choice + ". " + (d.roles[i].private || "I have only the shared case materials.")
            : "I continue to recommend " + choice + " in this scripted example."});
      }
      if (round === 1) {
        protocol.push({id: "route", kind: "say", actor: "environment", to: ids.slice(), text: "$settings.instruction"});
        relays.push("route");
      }
      for (const actor of ids) {
        const others = ids.filter(v => v !== actor);
        const recipients = actor === lead ? others : {
          if: {"settings.route": "open"}, then: others, else: [lead]
        };
        const relay = "r" + round + "_share_" + actor;
        protocol.push({id: relay, kind: "say", actor, to: recipients, forward_from: "r" + round + "_write_" + actor});
        relays.push(relay);
      }
    }
    const ballots = [];
    for (const [i, actor] of ids.entries()) {
      if (d.rule === "leader" && actor !== lead) continue;
      const vote = "vote_" + actor;
      protocol.push({id: vote, kind: "act", actor, to: [], inbox_order: relays.slice(),
        prompt: (d.rule === "leader" ? "Sign the team's final choice." : "Cast your private final ballot.")
          + " Use the evidence that reached you and briefly explain the choice.",
        options, demo: options[i % options.length], demo_text: "This is a fixed demonstration ballot."});
      ballots.push("$answers." + vote);
    }
    const decision = d.rule === "leader" ? ballots[0] : {
      op: "plurality", items: ballots, tie: "$answers.vote_" + lead, options
    };
    const metrics = {group_choice: decision};
    if (d.answer) metrics.matched_answer_key = {op: "eq", left: decision, right: "$truth.expected"};
    return {
      id, title: d.title,
      description: d.rounds + (d.rounds === 1 ? " discussion round. " : " discussion rounds. ") + decisionRule,
      context: d.context, roles, conditions, protocol, metrics,
      cases: [{id: "case_1", title: "Case 1", brief: d.task + "\n\nTeam: " + d.roles.map(r => r.name).join(", ")
        + ". " + decisionRule, private: privateInfo, truth: d.answer ? {expected: d.answer} : {}}],
      study_builder: {version: 1, ...d}
    };
  }

  function node(tag, text, className) {
    const value = document.createElement(tag);
    if (text !== undefined) value.textContent = text;
    if (className) value.className = className;
    return value;
  }
  function input(type, value) {
    const el = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") el.type = type;
    if (value !== undefined) el.value = value;
    return el;
  }
  function selectChoice(value, label) {
    const opt = document.createElement("option"); opt.value = value; opt.textContent = label; return opt;
  }
  function field(label, control, hint) {
    const wrap = node("label", undefined, "builder-field");
    wrap.append(node("span", label), control);
    if (hint) wrap.append(node("small", hint));
    return wrap;
  }
  function choose(values) {
    const select = document.createElement("select");
    for (const pair of values) select.append(selectChoice(...pair));
    return select;
  }

  function mount(container, onCreate) {
    let state, packId, roleRows;
    function render(data, existingId) {
      state = JSON.parse(JSON.stringify(data)); packId = existingId || null; roleRows = [];
      const form = node("form", undefined, "discussion-builder-form");
      const heading = node("h2", "Design a discussion"); heading.id = "discussion-builder-title";
      const intro = node("p", "Adapt this careers-fair example or replace it with your own decision. Each role gets the shared brief and its own private evidence.", "builder-intro");
      const title = input("text", state.title); title.required = true; title.maxLength = 120;
      const context = input("textarea", state.context); context.required = true; context.rows = 3; context.maxLength = 8000;
      const task = input("textarea", state.task); task.required = true; task.rows = 2; task.maxLength = 8000;
      const options = input("textarea", state.options.join("\n")); options.required = true; options.rows = 3;
      const answer = choose([]), leader = choose([]);
      const rounds = choose([["1", "1 · Independent openings"], ["2", "2 · Openings and one response"], ["3", "3 · Openings and two responses"]]);
      const routing = choose([["compare", "Compare both routes"], ["open", "Open discussion only"], ["routed", "Through the leader only"]]);
      const rule = choose([["leader", "Leader decides"], ["vote", "Private vote · most votes wins"]]);
      rounds.value = state.rounds; routing.value = state.routing; rule.value = state.rule;
      const roleList = node("div", undefined, "builder-role-list");
      const add = node("button", "Add a role", "quiet"); add.type = "button";
      const footprint = node("p", undefined, "builder-note");
      const error = node("p", "", "builder-error"); error.setAttribute("role", "alert");
      const submit = node("button", "Use this study", "primary"); submit.type = "submit";
      const namesFromOptions = () => options.value.split(/\r?\n/).map(v => v.trim()).filter(Boolean);

      function updateAnswer(preferred) {
        const saved = preferred === undefined ? answer.value : preferred;
        answer.replaceChildren(selectChoice("", "No answer key"), ...namesFromOptions().map(v => selectChoice(v, v)));
        answer.value = namesFromOptions().includes(saved) ? saved : "";
      }
      function updateLeader() {
        const selected = Number(leader.value || 0);
        leader.replaceChildren(...roleRows.map((r, i) => selectChoice(String(i), r.name.value.trim() || "Role " + (i + 1))));
        leader.value = String(Math.min(selected, roleRows.length - 1));
      }
      function updateSummary() {
        const count = roleRows.length, n = Number(rounds.value);
        const ballots = rule.value === "leader" ? 1 : count;
        const terms = count * n + ballots;
        footprint.textContent = count + " roles × " + n + (n === 1 ? " speaking round" : " speaking rounds") +
          " + " + ballots + (ballots === 1 ? " final choice" : " private ballots") + " = " + terms +
          " model turns per condition. Scripted runs are free. Each round delivers messages after everyone has written." +
          (count === 2 && routing.value === "compare" ? " With two participants both routes reach the same person. Add a third role to compare communication patterns." : "");
        for (const row of roleRows) row.remove.disabled = count <= 2;
        add.disabled = count >= 6;
      }
      function addRole(role) {
        const card = node("fieldset", undefined, "builder-role");
        const legend = node("legend", "Participant"); card.append(legend);
        const name = input("text", role.name); name.required = true; name.maxLength = 64;
        const brief = input("textarea", role.brief); brief.required = true; brief.rows = 2; brief.maxLength = 4000;
        const secret = input("textarea", role.private); secret.rows = 2; secret.maxLength = 6000;
        const remove = node("button", "Remove role", "quiet builder-remove"); remove.type = "button";
        const row = {name, brief, secret, remove}; roleRows.push(row);
        card.append(field("Role name", name), field("Responsibilities", brief), field("Private information (optional)", secret), remove);
        roleList.append(card);
        const refreshRoleLabel = () => {
          legend.textContent = name.value.trim() || "Participant";
          remove.setAttribute("aria-label", "Remove " + (name.value.trim() || "participant"));
          updateLeader();
        };
        name.addEventListener("input", refreshRoleLabel);
        refreshRoleLabel();
        remove.addEventListener("click", () => {
          const previousLead = roleRows[Number(leader.value)];
          roleRows = roleRows.filter(r => r !== row); card.remove(); updateLeader();
          leader.value = String(Math.max(0, roleRows.indexOf(previousLead)));
          updateSummary(); add.focus();
        });
        return name;
      }
      options.addEventListener("input", () => updateAnswer());
      for (const s of [rounds, rule, routing]) s.addEventListener("change", updateSummary);
      add.addEventListener("click", () => {
        const focus = addRole({name: "", brief: "", private: ""}); updateSummary(); focus.focus();
      });
      for (const r of state.roles) addRole(r);
      leader.value = String(state.leader);
      updateAnswer(state.answer); updateSummary();
      const settings = node("div", undefined, "builder-grid");
      settings.append(field("Team leader", leader), field("Discussion rounds", rounds), field("Communication route", routing),
        field("Final decision", rule, "Tied votes follow the leader's ballot if it is tied for first, then the listed option order."));
      const scenario = node("section", undefined, "builder-section");
      scenario.append(node("h3", "The decision"), field("Study title", title), field("Shared organizational context", context),
        field("Decision task", task), field("Decision options", options, "One option on each line, up to six."),
        field("Scoring key (optional)", answer, "Only the researcher and scorer see the selected answer."));
      const team = node("section", undefined, "builder-section");
      team.append(node("h3", "The team"), node("p", "Each role sees its own private information. Other roles learn it only if someone shares it.", "builder-hint"), roleList, add);
      const procedure = node("section", undefined, "builder-section");
      procedure.append(node("h3", "The procedure"), settings, footprint);
      form.append(heading, intro, scenario, team, procedure, error, submit);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submit.disabled) return;
        error.textContent = ""; submit.disabled = true;
        try {
          const pack = compile({title: title.value, context: context.value, task: task.value, options: namesFromOptions(),
            answer: answer.value, roles: roleRows.map(r => ({name:r.name.value, brief:r.brief.value, private:r.secret.value})),
            leader: Number(leader.value), rounds: Number(rounds.value), routing: routing.value, rule: rule.value}, packId || newId());
          await onCreate(pack);
        } catch (err) {error.textContent = err.message || "Could not save the study."; error.scrollIntoView({block: "nearest"});}
        finally {submit.disabled = false;}
      });
      container.replaceChildren(form);
    }
    render(example());
    return {
      load(pack) {
        if (!pack || !pack.study_builder || pack.study_builder.version !== 1) throw new Error("Choose a study created with the discussion builder.");
        render(normalize(pack.study_builder), pack.id);
      },
      reset() {render(example());}
    };
  }

  const api = {mount, compile, example};
  if (typeof window !== "undefined") window.DiscussionBuilder = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
