"use strict";

window.ExperimentPlanner = {
  mount({catalog, workbenchVersion, workbenchCommit, getConnection, getModelName, openSettings, askModel, getExampleTitle, openStarter, download}) {
    const el = id => document.getElementById(id);
    const dialog = el("planner-dialog");
    const idea = el("plan-idea");
    const choice = el("plan-choice");
    const status = el("plan-status");
    const drafts = [];
    let pending = false;

    function message(text, error = false) {
      status.textContent = text;
      status.classList.toggle("error", error);
    }
    function refresh() {
      const ready = idea.value.trim().length >= 10;
      const connected = Boolean(getConnection());
      el("plan-suggest").disabled = pending || !ready;
      el("plan-live").disabled = pending || !connected || !ready;
      const name = getModelName();
      el("plan-provider-hint").textContent = connected
        ? "Ask my model sends your idea to " + name + " in one billable request."
        : "For model-written suggestions, configure a live model and key first. Each request sends your idea to that provider and can incur a charge.";
    }
    function selectedDraft() {
      return drafts[choice.selectedIndex];
    }
    function showDraft() {
      const draft = selectedDraft();
      if (!draft) return;
      const fields = el("plan-fields");
      fields.replaceChildren();
      for (const {key, label} of catalog.fields) {
        const row = document.createElement("div");
        const name = document.createElement("label");
        const input = document.createElement("textarea");
        input.id = "plan-" + key;
        name.htmlFor = input.id;
        name.textContent = label;
        input.rows = 3;
        input.value = draft.card[key];
        input.addEventListener("input", () => { draft.card[key] = input.value; });
        row.append(name, input);
        fields.append(row);
      }
      el("plan-source").textContent = "Draft from " + draft.source + " for “" + draft.idea + "”";
      const template = draft.template;
      const exampleTitle = template && template !== "builder" ? getExampleTitle(template) : "";
      const use = el("plan-use");
      use.hidden = !template;
      use.disabled = Boolean(template && template !== "builder" && !exampleTitle);
      use.textContent = template === "builder" ? "Open discussion builder" : "Open a copy of the example";
      el("plan-starter").textContent = exampleTitle
        ? "Start from “" + exampleTitle + "”. The copy contains the original example cases. Adapt the materials, check the conditions and scoring, then pilot your design."
        : template === "builder"
          ? "Use the discussion builder to enter your case, roles and evidence. Choose the two communication routes and check who can see each deciding fact."
          : template
            ? "The example for this design could not be loaded. You can still edit and download your plan."
            : "This design needs a new protocol before you can run it. Download the plan and identify the changes with your supervisor.";
      el("plan-output").hidden = false;
    }
    function addDrafts(cards, proposal, source) {
      const first = drafts.length;
      for (const card of cards) {
        const known = catalog.byId(card.id);
        if (!known || !card.title || !catalog.fields.every(f => typeof card[f.key] === "string")) {
          throw new Error("The design response was incomplete. You can still use Suggest designs.");
        }
      }
      if (!cards.length) throw new Error("No designs were returned. Try a more specific idea.");
      for (const card of cards) {
        const draft = {card: {...card}, template: catalog.byId(card.id).template, idea: proposal, source};
        const option = document.createElement("option");
        option.value = String(drafts.length);
        option.textContent = card.title + " · " + source;
        choice.append(option);
        drafts.push(draft);
      }
      choice.selectedIndex = first;
      showDraft();
    }
    async function suggest(useModel) {
      if (pending) return;
      const proposal = idea.value.trim();
      if (proposal.length < 10 || proposal.length > 3000) {
        message("Enter a research idea of 10 to 3,000 characters.", true);
        idea.focus();
        return;
      }
      const connection = useModel ? getConnection() : null;
      if (useModel && !connection) return;
      const source = useModel ? getModelName() : "built-in templates";
      if (!useModel) {
        const previous = drafts.findIndex(draft => draft.idea === proposal && draft.source === source);
        if (previous >= 0) {
          choice.selectedIndex = previous;
          showDraft();
          message("Showing the drafts you already created for this idea.");
          choice.focus();
          return;
        }
      }
      pending = true;
      refresh();
      message(useModel ? "Requesting design drafts from " + source + "…" : "");
      try {
        const cards = useModel ? (await askModel(proposal, connection)).designs : catalog.suggest(proposal);
        if (!Array.isArray(cards)) throw new Error("No design drafts were returned.");
        addDrafts(cards, proposal, source);
        message(cards.length + " design drafts added. Choose one and edit its predictions and scoring before your pilot.");
        if (dialog.open) choice.focus();
      } catch (error) {
        message(error.message || "The design request could not be completed.", true);
      } finally {
        pending = false;
        refresh();
      }
    }
    el("plan-suggest").addEventListener("click", () => suggest(false));
    el("plan-live").addEventListener("click", () => suggest(true));
    idea.addEventListener("input", refresh);
    choice.addEventListener("change", showDraft);
    el("plan-close").addEventListener("click", () => dialog.close());
    el("plan-connection").addEventListener("click", () => {
      dialog.close();
      openSettings();
    });
    el("plan-use").addEventListener("click", () => {
      const draft = selectedDraft();
      if (!draft?.template) return;
      dialog.close();
      openStarter(draft.template);
    });
    el("plan-download").addEventListener("click", () => {
      const draft = selectedDraft();
      if (!draft) return;
      const {card} = draft;
      const starter = draft.template === "builder" ? "Discussion builder"
        : getExampleTitle(draft.template) || "Custom protocol required";
      const sections = [
        "# " + card.title,
        "## Workbench version\n\n" + (workbenchVersion || "Unavailable"),
        ...(workbenchCommit ? ["## Workbench commit\n\n" + workbenchCommit] : []),
        "## Research idea\n\n" + draft.idea,
        "## Draft source\n\n" + draft.source + "\n\n## Starting protocol\n\n" + starter,
        ...catalog.fields.map(({key, label}) => "## " + label + "\n\n" + (card[key].trim() || "(To complete)")),
      ];
      download(sections.join("\n\n") + "\n", card.id + "-experiment-plan.md", "text/markdown;charset=utf-8");
    });
    refresh();
    return {
      open() {
        refresh();
        dialog.showModal();
      },
      refresh
    };
  }
};
