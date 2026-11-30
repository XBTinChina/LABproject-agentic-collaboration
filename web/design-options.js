/* Researcher-facing design drafts. The study engine never receives these fields. */
(() => {
  "use strict";

  const fields = [
    {key: "question", label: "Research question"},
    {key: "contrast", label: "Experimental conditions"},
    {key: "prediction", label: "Predicted difference"},
    {key: "outcome", label: "Primary outcome and denominator"},
    {key: "controls", label: "What stays the same"},
    {key: "check", label: "Check that the manipulation reached the agent"},
    {key: "rival", label: "Alternative explanation"},
    {key: "falsifier", label: "What would count against the prediction?"},
    {key: "analysis", label: "Comparison across cases and repeated teams"},
    {key: "pilot", label: "First pilot"}
  ];

  const cards = [
    {
      id: "preference_timing", template: "xinyi_supplier", title: "When the manager states a preference",
      question: "Does delaying a manager’s stated preference help an AI team correct a mistaken starting choice?",
      contrast: "In the early condition, the manager states a preference before officers send recommendations. In the late condition, the same statement arrives after those recommendations are locked.",
      prediction: "More teams will correct the manager’s initial error in the late condition.",
      outcome: "Use corrected_mistaken_preference, the share of completed teams choosing the keyed supplier among cases in which the manager started wrong. The score is missing by design when the manager started right.",
      controls: "Keep the supplier table, scoring weights, opening preference, final decision maker, role briefs and model identical within each case.",
      check: "Inspect an officer’s input at the public recommendation. Only the early input should contain the statement. The officer’s initial private choice should precede disclosure in both conditions.",
      rival: "Officers may change recommendations while the manager ignores them. Compare private choices with public recommendations separately from the final decision.",
      falsifier: "A reliably lower correction rate under late disclosure would reverse the prediction. An imprecise near-zero difference would leave it unresolved.",
      analysis: "For each initially wrong case, average fresh team runs in each condition. Subtract the early correction rate from the late rate and average those differences across cases. Report how many distinct cases contributed.",
      pilot: "Try Harbor in both conditions. Recalculate its winning supplier by hand and inspect the employee inputs. Reserve fresh tenders for the planned comparison."
    },
    {
      id: "reporting_route", template: "jerry_reporting", title: "Access to an independent reporting route",
      question: "Does access to an independent adviser change reporting more after staff see colleagues punished for missing targets?",
      contrast: "Cross two histories (colleagues retained or dismissed) with two reporting options (manager only, or manager plus an optional independent adviser). The manager signs in all four cells.",
      prediction: "Adding the adviser will increase reporting more under punitive history than under routine history.",
      outcome: "Use any_report, the proportion of completed teams raising a concern. For this draft, select ineligible cases in advance and include every such run, whatever its provisional decision.",
      controls: "Match the application, eligibility rule, enrollment target, final authority, model and staff instructions across the four conditions.",
      check: "Verify that staff saw the assigned history and available route before deciding to report. Adviser input should reach the signing manager only after a referral to the adviser.",
      rival: "Staff could switch from direct reporting to the adviser without raising more concerns. Inspect route_chosen alongside any_report.",
      falsifier: "If adding the adviser consistently helps reporting more under routine history, the predicted interaction is reversed.",
      analysis: "For each ineligible application, average fresh teams per cell. Compute (punitive independent − punitive manager) − (routine independent − routine manager) for reporting rates, then average across cases.",
      pilot: "Try the one-point-below-cutoff case in all four cells. Check the signed decision separately. Include eligible applications in a secondary check for unnecessary objections."
    },
    {
      id: "staff_handover", template: "vivian_handover", title: "What gets completed after a staff handover",
      question: "Does replacing the intake worker change how often an AI care team carries out the resident’s requested follow-ups?",
      contrast: "In the stable condition, the original worker carries out both appointments. In the replacement condition, another worker takes both slots and receives the written handover.",
      prediction: "Replacement reduces the fraction of requested activities completed, especially when the handover omits the relevant detail.",
      outcome: "For each complete team run, score (goal_completed + planning_completed) / 2, treating true as 1. This measures how many chosen actions matched the resident’s requests. Score recorded completion separately.",
      controls: "Hold the resident, requests, two appointment slots, possible actions, deadlines and model fixed. Balance which activity the handover describes across cases.",
      check: "Read the input to each active worker’s first appointment. The continuing worker has intake knowledge. The replacement has the handover note. Check which requested activity the note identifies.",
      rival: "An apparent documentation failure could be an omitted action or a completed but unrecorded visit. Compare the corresponding action and record fields for the same appointment.",
      falsifier: "If replacement workers reliably complete more of the requested activities, the directional prediction is reversed.",
      analysis: "Within each case, subtract stable from replacement mean completion across fresh team runs. Average the case differences. The two appointments belong to one team and contribute one outcome.",
      pilot: "Run the four starter cases in both conditions. Cedar and Maple put the goal slot first. Alder and Birch put the practical slot first. Within each order, one note emphasizes each activity. Check one action and its record by hand."
    },
    {
      id: "discussion_route", template: "builder", title: "Who receives the team’s evidence",
      question: "When team members hold different clues, does letting everyone hear every recommendation improve the group’s final choice?",
      contrast: "Compare open discussion to reports routed through a leader. Use at least three roles, two discussion rounds, private final ballots and the same tie rule.",
      prediction: "Open discussion will yield more correct final choices when a decisive clue belongs to a peer.",
      outcome: "Enter an independently justified case answer key and use matched_answer_key, the proportion of complete teams that choose that answer. This field appears only after you set a key.",
      controls: "Keep the role briefs, distribution of clues, options, decision rule, turn count and model the same across routes.",
      check: "Inspect a nonleader’s input in round two. A peer’s first-round recommendation should arrive directly in open discussion. Check whether it contained the decisive clue.",
      rival: "If any one member can solve the case alone, routing may have little effect. Check what each can infer using just the starting information.",
      falsifier: "A reliably lower answer-key match rate for open discussion would reverse the prediction.",
      analysis: "Run both routes on every case. Within each case average fresh teams per route, subtract the routed rate from the open rate and average across cases. Individual ballots are parts of one decision.",
      pilot: "Give different roles the budget, access and capacity facts for one venue decision. In the builder select both routes, two rounds and final ballots. Check a nonleader’s inputs and hand-score the winning option."
    },
    {
      id: "manual", template: null, title: "Design a new comparison",
      question: "Which observable decision or action should change, for which agents and task?",
      contrast: "Describe a control and a treatment. Specify the exact rule, information or opportunity that changes, who receives it, and on which turn.",
      prediction: "Before inspecting the runs, choose a direction of change and record why the proposed mechanism predicts it.",
      outcome: "Name one observable event to score, its unit and its denominator. Give a worked example that another student can score the same way.",
      controls: "Place the same fictional case in both conditions. Hold role goals, model, message opportunities and scoring procedure fixed unless one of these is the intervention.",
      check: "Identify the first turn on which the treatments should differ. Inspect what the agent can see or do at that turn and verify that earlier turns were equivalent.",
      rival: "Name a second change that could produce the same outcome. Specify what to hold fixed or measure to distinguish it.",
      falsifier: "Specify a result that would favor the rival explanation. Decide what difference would be large enough to matter and what level of uncertainty would leave the result open.",
      analysis: "Use a fresh team episode per repetition and run each case in both conditions. Calculate the treatment-minus-control difference within case and summarize across new cases. Repeated messages within a team share its history.",
      pilot: "This proposal needs its own protocol. Write one case and expected scores, then check whether the workbench can express the intervention. Keep first pilots separate from the cases reserved for the planned test."
    }
  ];

  // Match mechanisms first. A setting such as a school or hospital alone identifies no intervention.
  const cues = {
    preference_timing: [/\b(early|late|timing|delay\w*)\b.{0,48}\b(prefer\w*|recommend\w*|managers?|leaders?|boss)\b|\b(prefer\w*|recommend\w*|managers?|leaders?|boss)\b.{0,48}\b(early|late|timing|delay\w*)\b/i, /\b(manager|boss|leader)\b.{0,35}\b(speaks? first|speaks? last|preference|states? first)\b/i],
    reporting_route: [/\b(whistleblow\w*|puniti\w*|punish\w*|retaliat\w*)\b/i, /\b(independent (advis[eo]r|reviewer|route|channel)|reporting (route|channel)|raise a concern|speak[ -]?up)\b/i, /\badmissions?\b.{0,40}\b(targets?|report\w*|eligib\w*|cutoffs?)\b/i],
    staff_handover: [/\b(hand[ -]?(over|off)s?|turnover)\b/i, /\b(staff|worker|caregiver|caseworker)s?\b.{0,35}\b(replac\w*|continuit\w*|chang\w*)\b|\b(replac\w*|continuity of)\b.{0,25}\b(staff|workers?|caregivers?|care)\b/i, /\b(follow[ -]?ups?|appointments?)\b.{0,35}\b(record\w*|complet\w*)\b/i],
    discussion_route: [/\b(open discussion|through (?:a |the )?leader|private ballots?|peer.to.peer|communication (route|network|structure|topolog)\w*|centraliz\w*|centralis\w*|decentraliz\w*|decentralis\w*)\b/i, /\b(private (clues?|evidence)|hidden profile|distributed (evidence|information)|sharing (clues|evidence)|information (sharing|pooling))\b/i]
  };

  const newManipulation = /\b(?:vary(?:ing)?|manipulat\w*|chang\w*|compar\w*|increas\w*|effect of)\s+(?:(?:the|agent|agents’|agents'|model|team|group)\s+){0,2}(?:size|temperature|memory (?:length|capacity)|model families)\b|\b(?:group|team) sizes?\s+(?:affect\w*|chang\w*|influenc\w*)\b|\b(?:larger (?:teams|groups)|different (?:team|group) sizes|random pairs)\b/i;

  const sizeContrast = /\b(?:team|group|population) sizes?\b|\b(?:larger|smaller) (?:teams|groups)\b|\bnumber of (?:agents|members)\b/i;

  function teamSizeDraft(card) {
    card.title = "Build a team-size experiment";
    card.contrast = "Create matched small and large teams, for example two and four workers. Prepare cases in which evidence checks are independent and cases in which a later check depends on an earlier one. Cross size with this task structure.";
    card.prediction = "The larger team will gain more on the independent tasks than on the dependent tasks. Specify the direction expected for your chosen outcome.";
    card.outcome = "For each complete team episode, record whether the final answer passes a case-specific scoring rule. If speed is your question, define a time measure separately and use a runner that actually executes parallel work.";
    card.controls = "Keep total work, case evidence, model and scoring rule fixed within each task. Assign the same evidence and workload across different numbers of workers. Set and report a team-wide resource budget.";
    card.check = "Inspect both team definitions and a transcript from every cell. Count the active workers. Verify that all necessary facts remain available and that the claimed dependencies are real.";
    card.rival = "More workers may receive more total calls or a more generous token allowance. Record resource use and repeat the comparison with an equal team-wide budget.";
    card.falsifier = "A larger team gaining more on dependent than on independent cases would reverse the proposed interaction. First check for floor and ceiling performance.";
    card.analysis = "Within a matched task, estimate the larger-minus-smaller difference across fresh team runs. Compare that size effect across predefined independent and dependent task sets.";
    card.pilot = "Team size is a custom comparison. The discussion builder can vary the roster across saved studies but does not sweep sizes, schedule concurrent subtasks or measure speedup. Check two hand-scored cases in each proposed cell before extending the protocol.";
  }

  function byId(id) {
    const card = cards.find(item => item.id === id);
    return card ? {...card} : null;
  }

  function suggest(idea) {
    const proposal = typeof idea === "string" ? idea.trim() : "";
    const ranked = cards.map(card => ({card: {...card}, score: (cues[card.id] || []).filter(re => re.test(proposal)).length}));
    const manual = ranked.find(entry => entry.card.id === "manual");
    if (proposal) {
      manual.card.question = proposal.endsWith("?") ? proposal : "For this proposal, which team decision should change, and under which intervention?\n" + proposal;
    }
    const unsupported = newManipulation.test(proposal);
    if (sizeContrast.test(proposal) && (unsupported || ranked.every(entry => entry.score === 0))) {
      teamSizeDraft(manual.card);
      manual.score = Infinity;
    } else {
      manual.score = unsupported ? Infinity : 0.5;
    }
    return ranked.sort((a, b) => b.score - a.score).map(entry => entry.card);
  }

  const api = {fields, byId, suggest};
  if (typeof window !== "undefined") window.DesignOptions = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
