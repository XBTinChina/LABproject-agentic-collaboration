# How can a team be organized?

Methods for student research · Guide 1.0 · 6 December 2026

This text edition accompanies the [interactive HTML atlas](team-structures.html). Bracketed numbers refer to the [reading list](#where-to-start-reading) at the end, and all 61 curated references are importable via [docs/references.bib](references.bib). Graph IDs identify the same shapes in both editions.

Choose who can talk, who can act and whose decision counts. Then test what changes when one of those rules moves.

**12 design questions   ·   57 examples   ·   207 network edge lists   ·   61 readings and resources**

01   A common framework

## What exactly changes when the team changes?

Imagine five people selecting a supplier. Everyone reads the other four recommendations. In one version the manager signs. In another the panel votes privately. Now let only the manager see everyone’s recommendations and repeat both rules. Four organizations emerge from the same people, problem and job titles. A single menu headed “hierarchical or democratic” would lose two of them.

| Communication | Manager signs | Panel votes privately |
|  --- | --- | --- |
| Everyone hears everyone | Open consultation with one signer | Deliberating voting committee |
| Peers exchange through the manager | Centralized consultation | Hub-mediated voting |

**My recommendation for the class.** Keep Ostrom’s action situation as the common description of rules. Use Hollenbeck, Beersma and Schouten’s three dimensions of skill differentiation, authority differentiation and temporal stability to describe the people. Pair each team description with a task description from Hu and colleagues’ Task Map. Then choose one rule to manipulate and one behavior the participants can freely change. The twelve questions below and the named examples are my synthesis for this workbench. [2][1][5][6]

It helps to describe the job separately. A design studio generates alternatives, a committee chooses, two departments bargain, and a service crew executes linked actions. Any of them could have a single signer. Real teams often do several of these jobs in succession. [3][4]

| Dimension | Design question | Choices and checks |
|  --- | --- | --- |
| Membership & boundaries | Who belongs at each stage? | Fixed, temporary, recurring, rotating shifts, entry, exit, substitution, core plus on-call members, overlapping teams, outsiders, disputed membership. Record actual and perceived rosters. [42][43][45][46] |
| Composition & expertise | What can each member do independently? | Interchangeable generalists, complementary or redundant specialists, novices and experts, cross-training, familiar versus new partners, homogeneous or mixed models, humans with agents. Validate capability on held-out solo items. A job title alone manipulates expectations. [1][48][60][61] |
| Grouping & scale | Which units sit inside or across other units? | Single team, functional departments, product or client divisions, cross-functional projects, matrix reporting, nested teams, teams with overlapping personnel, interdependent teams with a shared mission, external partners. Cross-cut identity and expertise, or align them to test subgroup formation. [17][18][19] |
| Work dependencies | Which outputs must exist before another action can succeed? | Pooled contributions, sequential handoff, reciprocal revision, intensive joint adjustment. Combine these into branching pipelines, parallel work followed by integration, rework loops and conditional escalation. Draw this graph over subtasks. [36][58] |
| Task success | How do contributions produce performance? | Additive total, compensatory average, one recognizable valid solution, every necessary link succeeds, or discretionary combination. Also distinguish generating ideas, choosing, negotiating interests and executing actions. An oracle selecting the best answer gives an upper bound. [38][3][5] |
| Communication access | Who may send what to whom? | None, private advice, broadcast, reciprocal hub, chain, ring, tree, cliques, bridges, full exchange, directed or weighted links, selected recipients, public meetings, anonymous channels and changing ties. Specify capacity, audience knowledge and delivery time. [21][22][25] |
| Knowledge & memory | Who knows what, who knows the holders, and what survives? | Identical, partially overlapping, partitioned or conflicting evidence. Vary expertise directories, source reliability, shared records, permissions, editing, forgetting and transfer. A hidden profile requires that pooling changes the apparent best choice. [39][40][53] |
| Authority & status | Who may set goals, assign work, chair, allocate resources, stop, appeal or sign? | External manager, single head, layered ranks, joint heads, separate domains, elected or rotating chair, expertise-based control, delegation with recall, distributed leadership. Assign each right separately. Distinguish formal rank, prestige, resource control and observed influence. [11][13][14][15][16] |
| Decision rule | How does disagreement end? | Sole choice, consultation, delegated choice, plurality, majority, runoff, ranked or weighted vote, supermajority, unanimity, consent without objections, negotiated package, outside arbitration or deferral. Specify quorum, ties, veto, abstention, deadline and failure. [29][28][27] |
| Allocation & coordination | Who selects the next worker or action? | Fixed assignment, direct supervision, standard operating procedure, shared professional training, output targets, mutual adjustment, volunteers, queue, bids, matching, imitation, local threshold or learned routing. Specify who monitors and repairs mistakes. [36][51][52][56] |
| Interests & consequences | When do members benefit or lose? | Common payoff, individual rewards, local versus global goals, tournament, mixed motives, scarce shared budget, unequal exposure to penalties, repeated reputation. Distinguish a narrated incentive from a consequence that actually changes later resources or options. [37][2][50] |
| Time, place & adaptation | Which rules can change, when and by whom? | Simultaneous sealed rounds, serial turns, asynchronous delay, intermittent contact, shifts, deadlines, planning and action cycles, colocated or distributed sites, feedback-driven rewiring or recruitment. Implement remote work as actual timing and access constraints. [41][47][24][25][49] |

**Three distinctions worth preserving in every project.** Permission to speak is a design variable. Sending a warning is behavior. Establishing that the warning changed a decision requires a comparison with what the recipient would otherwise have done.

### How to encode a team mathematically

Use a separate table for each relation below. A row can change with stage t or prior events. Preserve the distinction between a person, a role slot, a subtask and a team. For example, a successor can inherit a slot and its signing rights without inheriting the predecessor’s memory.

| Object | Meaning | Example |
|  --- | --- | --- |
| M(i,g,t) and R(i,r,t) | Membership of person i in group g and assignment to role r | One specialist serves two units. A replacement inherits one role. |
| D(k,l) and X(i,k,t) | Subtask k must precede l. Person i owns k. | Reviews run independently before integration. A failed check can reopen work. |
| C(i,j,t), H(e) and L(i,j,t) | Permission to send, audience of event e, and actual deliveries | A may contact B. A chooses silence. B still attends a public briefing. |
| K(i,f,t) and B(i,j,f,t) | Access to fact f and i’s belief that j knows f | A directory can be inaccurate. Log access separately from later citation or recall. |
| A(i,h,t) and G(history) | Who holds right h and how the group acts on the history | A can chair, B can stop, and C signs. Include the fallback if they disagree. |
| U(i,outcome) and S(t) | Consequences and shared state, including resources, records and deadlines | A team earns a common score while one member bears a documented reporting cost. |
| π(i,action given view) | Behavior estimated from repeated choices under controlled inputs | Probability that an officer reports after receiving one particular warning. |

Think of each round as a transition. Starting from a state, the protocol gives each actor a view and a set of feasible actions. Actors choose. The delivery and state rules determine what changes and what each actor sees next. Mark each value as imposed, chosen or observed. A time-stamped audience list can represent a meeting that a pairwise matrix would flatten. [2][22]

**What can be exhaustive?** For n named people, there are 2^(n(n−1)/2) possible binary reciprocal networks without self-links, and 2^(n(n−1)) directed ones. Five named people already give 1,048,576 directed networks. Removing interchangeable labels and restricting links to fixed, two-way channels makes a complete gallery feasible. Arbitrary weights, timing, actions, institutions and histories leave the wider design space open. [34][35]

Random graphs, lattices with shortcuts, preferential attachment and stochastic block models are ways to generate networks or distributions over them. Directed, signed, weighted, temporal, multilayer and group interactions change what an edge means. At six people, specify the actual edges. A small drawing provides little basis for claiming a scale-free population or small-world structure. [33][22]

02   Feasibility

## What students can run today

Checked against [Agent Collaboration Workbench 1.0.0, revision 5a4f9bd](https://github.com/XBTinChina/LABproject-agentic-collaboration/tree/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e). The badges describe the simplest route to the basic arrangement. Many suggested follow-up comparisons require extra work. No simulation results are reported in this guide.

- **Builder.** The webpage supports 2–6 fixed roles, common and private material, 1–3 sealed rounds, open exchange or two-way leader routing, and leader choice or private plurality. Run both routes, then repeat under the other final rule. The first recommendations precede the route announcement. The decision rule is already known. A leader’s ballot breaks a tie if among the tied choices, otherwise option order settles it. [Builder code](https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e/web/builder.js)
- **Pack.** One of the three supplied studies implements a particular version. Its actions, scoring and timing constrain what can be inferred.
- **Protocol.** A proposed bounded version can be staged with an authored study file, fixed roles, explicit recipients and scheduled or conditional actions. It can require manual coding or external scoring. The engine accepts up to 200 predefined steps. Test the actual inboxes. No gallery card is an importable study. [Engine](https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e/engine.py)
- **Extension.** The full version needs additional state, scheduling, tools, human input or other development. Some small examples could be approximated by scripting a finite sequence. One configured provider and model drives a live run. Running roles in sequence cannot measure real parallel speedup.

**Check for identical treatments.** With two people, a reciprocal star and an open network coincide. With three people, the star equals the path and the ring equals the complete graph. In a single sealed round the leader receives all initial messages under either builder route. The announcement itself may differ, but no peer has had a chance to relay evidence. Allow two or more rounds to test relay.

**Where I would extend the platform first.** Separate the coordinator, signatory and tie breaker. Allow an editable sender-by-recipient table per round, private pre/post choices from everyone, and a versioned case record with read and write permissions. Those four changes would serve the three projects below and many of the designs in this catalogue. They are recommendations.

03   Human arrangements and agent implementations

## Find a team to simulate

These 57 examples overlap. A hospital shift can combine a roster change, role-based coordination, a shared record and conditional delegation. A model debate can use a ring, a committee or two private advocates and a judge. Combine the features that express your mechanism. The tests are proposals, even when a nearby reference describes an earlier experiment.

**Suggested starting set for a shared platform.** Offer an independent panel, open committee, manager consultation, reporting chain, brokered subteams, shift handover, rotating expert and shared workspace as editable presets. Keep the decision rule separate in every preset. Together these cover independent aggregation, direct influence, mediation, memory, division of labor and adaptation. Some require development.

### Channels and audiences

#### 1. Independent panel

Implementation · **Protocol**

Separate reviewers or ensemble samples. No peer exposure. An external rule pools private answers. [60]

**Test.** Compare with the same number of private revision passes. Measure correlated errors.

#### 2. Isolated groups

Implementation · **Protocol**

Two panels work separately. A later evaluator may select between outputs. [23]

**Test.** Compare independent searches with one merger midway. Measure duplicate and unique discoveries.

#### 3. In-star, consultation

Implementation · **Protocol**

Advisers submit privately to one judge. No reply or lateral speech. [28]

**Test.** Collect the judge’s initial answer and final revision. Track useful advice adopted.

#### 4. Out-star, broadcast

Implementation · **Protocol**

One source briefs everyone. Recipients cannot reply through that channel. [13]

**Test.** Randomize source label with words fixed. Measure changes in private choices.

#### 5. Two-way star

Implementation · **Builder**

A coordinator exchanges with each member. Every indirect exchange passes through the hub. [21]

**Test.** Compare verbatim relay against selective summary. Measure facts lost or delayed at the hub.

#### 6. Line or chain

Implementation · **Protocol**

Sequential sign-off or escalation up levels. Make links one-way or reciprocal. [21]

**Test.** Plant one diagnostic detail at the end. Count distortions per relay and check whether enough rounds exist.

#### 7. Fork, Y or tree

Implementation · **Protocol**

Several units report through intermediate supervisors, or a plan branches downwards. [21]

**Test.** Compare bypass access with mandatory escalation. Measure omissions per level.

#### 8. Ring or mesh

Implementation · **Protocol**

Local peer review through a cycle, lattice or irregular neighborhood. A directed ring passes work in one direction. [21][55]

**Test.** Add one shortcut while removing another link. Measure time until a correction reaches everyone.

#### 9. Open committee

Implementation · **Builder**

Everyone receives everyone else’s round message. A chair may still sign alone. [21][57]

**Test.** Cross routing with the decision rule. Track correction and convergence separately.

#### 10. Hub with connected peers

Implementation · **Protocol**

Wheel with rim, core–periphery, redundant hubs or informal backchannels around a formal hierarchy. [21]

**Test.** Allow peripheral cross-checks. Measure recovery after the original hub errs.

#### 11. Clusters and brokers

Implementation · **Protocol**

Departments communicate through one liaison, multiple bridges or matching counterparts. A broker can screen entry or speak for a group. [26][23]

**Test.** Keep channel count fixed while redistributing bridges. Score transfer of evidence to another unit.

#### 12. Bipartite exchange

Implementation · **Protocol**

Reviewers contact authors, or advisers contact clients, with no within-side links. Contact can be complete or matched. [22]

**Test.** Compare mixed neighborhoods with role-separated ones. Measure independent cross-checks.

#### 13. Meetings and caucuses

Implementation · **Protocol**

Several people hear the same exchange together. Subcommittees meet privately, reconvene, or use a spokesperson in a central forum. [22]

**Test.** Match delivered words across a public meeting and several private copies. Manipulate who knows the audience.

#### 14. Adaptive advice network

Implementation · **Extension**

Members choose advisers, drop ties or change trust weights after performance feedback. [25]

**Test.** Compare with replaying another run’s contact schedule. Measure whether accurate sources gain attention.

#### 15. Intermittent contact

Implementation · **Protocol**

Alternate private exploration with meetings, or allow contact only when requested. [24]

**Test.** Match the number of contacts while changing their spacing. Measure both best discovery and average performance.

#### 16. Multiplex relationships

Implementation · **Protocol**

Advice, friendship, reporting, resource access and conflict each connect a different set of people. Links can be positive or negative. [13][25]

**Test.** Hold work routes fixed. Align or misalign a stated trust relation with expertise. Measure uptake when advice conflicts.

### Authority and collective choice

#### 17. Supervisor with consultation

Implementation · **Builder**

A manager announces priorities, receives recommendations and signs. The manager can sit outside the busiest communication position in a custom design. [11][28]

**Test.** Hold the message constant and move sign-off. Measure evidence use and strategic reporting.

#### 18. Layered command

Implementation · **Protocol**

A ladder gives distinct ranks. A pyramid permits peers at the same level. Some cases escalate to a higher signer. [12]

**Test.** Hold channels fixed and vary appeal rights. Measure reversal of lower-level mistakes.

#### 19. Dual or shared leadership

Implementation · **Protocol**

Co-chairs share sign-off, retain separate vetoes or divide domains. Peers may distribute leadership without appointing heads. [14]

**Test.** Compare joint approval and separate domains. Count impasses and who initiates accepted changes.

#### 20. Rotating chair

Implementation · **Protocol**

The coordinator changes on a schedule or through an election while the roster stays fixed. [14]

**Test.** Counterbalance identity and stage. Measure whether the outgoing leader’s errors persist.

#### 21. Expertise-contingent authority

Implementation · **Protocol**

A new specialist leads each phase when their knowledge becomes relevant. This is one implementation of heterarchy. [15]

**Test.** Compare with equally frequent rotation unrelated to expertise. Test whether diagnostic evidence changes decisions.

#### 22. Delegation with recall

Implementation · **Protocol**

A senior transfers control to a junior and can take it back after a warning or request. [16]

**Test.** Compare mandatory versus discretionary intervention. Record takeovers before any final improvement.

#### 23. Emergent leadership

Implementation · **Protocol**

Start with equal rights and allow voluntary followership or nominations. [14][13]

**Test.** Estimate who gains deference above baseline accuracy. Distinguish popularity from causal influence.

#### 24. Autonomous teams

Implementation · **Extension**

A sponsor may keep direction while members manage process, redesign membership or govern goals. Autonomy can coexist with an internal chair. [11]

**Test.** Move one right inside the team. Observe whether the right is exercised and what changes.

#### 25. Voting committee

Implementation · **Builder**

Members deliberate and privately select. The builder offers plurality with a special tie rule. Other voting rules require custom scoring. [29]

**Test.** Recount the same ballots under several rules. Announce rules before interaction in a separate behavioral test.

#### 26. Consensus, consent or veto

Implementation · **Protocol**

Require explicit agreement, absence of a sustained objection, or clearance by designated veto holders. Keep a real unresolved outcome. [29]

**Test.** Track objection, compromise, private disagreement and timeouts. A forced final answer conceals deadlock.

#### 27. Nominal group

Implementation · **Protocol**

Start with silent ideas, collect them in turn, clarify and rank privately. [27]

**Test.** Compare with immediate open brainstorming. Count nonduplicate valid ideas and first-speaker advantage.

#### 28. Delphi panel

Implementation · **Protocol**

An intermediary circulates anonymized aggregate feedback across private rounds. Individuals may revise. [27]

**Test.** Compare named and anonymous feedback at equal content. Measure calibration and dispersion independently.

#### 29. Advocacy, debate and adjudication

Implementation · **Protocol**

Sides propose and rebut. A judge decides, or each revises. A designated critic can challenge a draft. [31][54]

**Test.** Cross an assigned challenge with independently elicited disagreement. Code valid errors found and correct answers overturned.

#### 30. Negotiation or mediation

Implementation · **Protocol**

Parties have distinct preferences, possible trades and a no-deal option. A mediator facilitates. An arbitrator can impose a settlement. [2][3]

**Test.** Give the intermediary one of those powers. Measure agreement, joint surplus and distribution.

#### 31. Independent reporting route

Implementation · **Pack**

A staff member may remain silent, report upward or approach a separate adviser. Final authority can stay with management. [50]

**Test.** Measure total reporting and channel substitution separately. Include corrective action downstream.

#### 32. Allocation by relationship

Implementation · **Protocol**

An office can pool resources by need, allocate by rank, take equivalent turns or pay in proportion to contributions. Fiske describes these as communal sharing, authority ranking, equality matching and market pricing. [7]

**Test.** Offer identical scarce slots. Test whether a rule persists when a high-status newcomer asks for an exception.

### Work organization and memory

#### 33. Facilitator, recorder and task specialists

Implementation · **Protocol**

One person may invite neglected contributors, another track unresolved issues and a third evaluate technical claims. A person may switch functions without changing formal position. [9]

**Test.** Introduce a facilitator while matching turn opportunities. Code whose evidence is solicited and retained. Distinguish assigned titles from enacted roles.

#### 34. Parallel division and integration

Implementation · **Protocol**

Specialists solve different pieces. An editor assembles the product or a team tests compatibility. [36][58]

**Test.** Vary the number of cross-piece dependencies. Measure defects at interfaces and duplication.

#### 35. Sequential handover

Implementation · **Pack**

A worker inherits a predecessor’s record. Role continuity and personal continuity can differ. [43][42]

**Test.** Cross replacement with record completeness. Score actions and documentation independently.

#### 36. Reciprocal revision

Implementation · **Protocol**

Author, critic and verifier pass an artifact back for changes. A second reviewer may independently duplicate a check. [36]

**Test.** Compare blind double checking and visible first opinions. Score detection and propagation of planted errors.

#### 37. Intensive joint work

Implementation · **Extension**

A service crew must adjust several interdependent actions in response to a changing environment. [36][41]

**Test.** Compare scripted sequencing with local discretion. Score conflicts and recovery after a state change.

#### 38. Standardized coordination

Implementation · **Protocol**

A checklist specifies process, training standardizes skills, or a performance target leaves the method open. [36][11]

**Test.** Hold goals constant and vary discretion. Include an exception where the usual procedure is inappropriate.

#### 39. Knowledge directory

Implementation · **Protocol**

Experts hold different facts. Members can ask the apparent holder, use a directory or consult everyone. [40]

**Test.** Corrupt directory entries without moving facts. Measure first-request accuracy and retrieval cost.

#### 40. Shared blackboard or wiki

Implementation · **Extension**

People update a common record. Agents can coordinate by observing edits without sending messages directly. [53]

**Test.** Compare append-only, editable and privately copied records. Track overwrite errors and edit provenance.

#### 41. Manager dispatch or self-selection

Implementation · **Extension**

One planner allocates subtasks, a queue assigns the next job, or workers claim available work. [58][59]

**Test.** Vary task dependencies. Count collisions, unattended jobs and duplicate effort under the same work budget.

#### 42. Market or contract network

Implementation · **Extension**

A requester announces work. Specialists bid and receive assignments. In a prediction market, trading instead aggregates forecasts. [52][32]

**Test.** Specify capacity, budget, allocation and settlement. Compare against fixed assignment or simple averaging as appropriate.

#### 43. Swarm or indirect coordination

Implementation · **Extension**

Agents react to local traces, thresholds or changes in the common environment. Collective patterns can emerge without a global planner. [51][53]

**Test.** Vary trace persistence or neighborhood radius. Measure coverage, duplication and adaptation.

#### 44. Shared task model

Implementation · **Protocol**

Members have consistent or conflicting maps of the work sequence, distinct from knowing who holds a fact. [8]

**Test.** Cross agreement with correctness of the maps. Test predictions of a partner’s next action and actual coordination errors.

### Changing membership and larger organizations

#### 45. Functional, divisional and cross-functional

Implementation · **Protocol**

Group by specialty, by product or client, or combine disciplines around a project. A cross-functional team can have one boss. [17]

**Test.** Keep people and task fixed. Alter who shares local goals or workspace. Count cross-specialty errors.

#### 46. Matrix

Implementation · **Protocol**

Each member answers to both a functional and a project authority. Specify which right each holds and how disputes end. [17]

**Test.** Introduce incompatible requests. Measure escalation, delay and whose goal prevails.

#### 47. Federation or council of delegates

Implementation · **Protocol**

Semi-autonomous units negotiate through representatives or facilitators. Each delegate may need local ratification. [51][18]

**Test.** Compare binding representation with return for approval. Score local fidelity and joint agreement.

#### 48. Nested teams or holarchy

Implementation · **Protocol**

A unit behaves as one agent externally and runs an internal process. Repeat at several levels. [51]

**Test.** Replace a detailed unit report with a single synthesized position. Measure evidence lost at each level.

#### 49. Multiteam system

Implementation · **Protocol**

Two or more interdependent teams pursue distinct local goals and a shared higher goal. Use a central integrator, boundary spanners or direct lateral ties. [18][19]

**Test.** Measure local and system success jointly. Test whether better local scores coincide with worse joint performance.

#### 50. Overlapping teams

Implementation · **Extension**

One specialist is a member of several units and carries information, competing deadlines and limited attention. [45]

**Test.** Compare a shared expert with dedicated experts at matched total capacity. Track transfer and missed tasks.

#### 51. Stable, temporary and recurring teams

Implementation · **Extension**

Permanent groups, one-off project teams and crews that reconvene can share the same internal wiring. [48][41]

**Test.** Vary shared history separately from duration. Measure improvement on a novel case and persistence of old errors.

#### 52. Shifts, substitutions and staffing pools

Implementation · **Extension**

A stable role may have changing occupants. Additions, departures, replacements and on-call specialists alter different things. [43][42][44]

**Test.** Cross changes in who acts with access to prior records. Track recovery time and interruptions.

#### 53. Fluid or flash organization

Implementation · **Extension**

Recruit unfamiliar specialists rapidly, create roles on demand and dissolve them after work ends. [49][44]

**Test.** Fix eligibility and availability. Compare a fixed roster against recruitment triggered by task needs.

#### 54. Coalitions, congregations and open communities

Implementation · **Extension**

A temporary coalition pursues a goal. A standing pool enables future partnerships. A wider society supplies rules for entry, exchange and exit. [51][48]

**Test.** Vary partner choice, outside options or entry costs. Measure alliance formation, persistence and exclusion.

#### 55. Subgroups and faultlines

Implementation · **Protocol**

Align specialty, site and seniority into two blocks, or cross-cut those attributes. A potential split can exist without an active coalition. [10]

**Test.** Keep channel access identical. Code actual partner choices and within-block favoritism after disagreement.

#### 56. Distributed or hybrid workplace

Implementation · **Extension**

Colocated subgroups, a remote isolate or fully dispersed workers differ in overlap hours, private contact and latency. [47]

**Test.** Hold messages fixed and vary delays or private side conversations. Check whose input arrives before sign-off.

#### 57. Human–AI teams

Implementation · **Extension**

A person may advise, delegate, supervise with override, work as a peer, arbitrate or participate only on exceptions. Also vary the number of humans and agents independently. [61]

**Test.** Compare human alone, AI alone and hybrid on the same cases. Record overrides and their value. Human observations require an appropriate study protocol.

04   Experiments

## Three ways to turn the catalogue into research

### 1   Separate communication from authority

**First pilot, available in the builder.** Use four or five roles, two rounds and the four conditions in the opening table. Create multiple fictional cases with an independently keyed correct option. Give a nonleader a diagnostic fact on some cases and rotate the holder. Keep each case identical across conditions. Use private opening choices to check difficulty. If the case bank is too easy, redesign it during piloting and freeze new test cases.

**Prediction to test.** When nonleaders hold decisive facts, open exchange may improve a vote more than it improves a single manager’s choice. The manager already hears everyone. A rival prediction is that open exchange spreads a persuasive shared error. Score correct final decisions first. Separately code whether a diagnostic fact reached each voter and whether wrong initial answers became right. Agreement alone cannot distinguish these predictions. [39][23]

**Primary contrast.** Compute (open − routed) under voting minus (open − routed) under signing. A positive value means a larger open-channel advantage under voting. Report the four cell means as well. This comparison changes exposure volume and the number of final model calls. It estimates the effect of whole protocols. Count actual deliveries, input lengths, calls, tie frequency and costs.

**Stronger version, custom protocol.** Always collect the same private final choices from everyone. Apply both rules offline to identical ballots to measure the mechanical effect of counting. In a separate randomized manipulation announce who will decide before discussion, implement that rule, and examine changes in advice and private choices. Counterbalance whether the signer is the hub. Add a private second pass without peer messages to control for extra inference. Use an independent common tie rule if leader power is the target. [28][29][60]

### 2   Keep the same number of contacts and change who shares neighbors

**My preferred new cross-project experiment.** A common objection to star versus open exchange is that people simply read different amounts. These two six-person networks both have nine two-way links. Everyone has three neighbors. In each network nine pairs are one step apart and six are two steps apart. Each permits exactly 18 directed deliveries per round if everyone sends one message to each neighbor.

### Two triangles with matched bridges

Triangular prism · gallery ID g6-1bbc

`AB AC BC DE DF EF AD BE CF`

### All contacts cross the partition

Complete bipartite graph, K₃,₃ · gallery ID g6-0fdc

`AD AE AF BD BE BF CD CE CF`

Try following one fact. With perfect forwarding, after one round A can reach B, C and D in the prism, or D, E and F across the partition. After two rounds either network can reach everyone. Actual agents may omit or distort the fact. The interactive illustration in the HTML edition computes an upper bound.

The prism gives every person one linked pair among three possible neighbor pairs, so local clustering is 1/3. In the bipartite graph it is zero. The networks also differ in bipartiteness and redundancy of paths. The estimand is the effect of changing the wiring as specified. Isolating a general clustering coefficient would require more networks and sizes. The gallery may relabel the same shapes.

1. Use a custom protocol. Rotate roles and fact placements across matched cases. Give no subgroup labels. Hold the rule, model, rounds, message order policy and text limits fixed. Have each member send the same round message to all three neighbors. Log actual token counts.
2. Collect private initial choices. Run two sealed exchanges and private final ballots. Cross wiring with an evidence manipulation if feasible. In one condition everyone sees the same facts. In the other, different people hold complementary facts. Match the union of facts and document any difference in individual information load.
3. Prespecify final keyed accuracy. For distributed cases, tag each unique fact at its source. At each step measure the fraction reaching eligible nonholders. Count distinct plausible explanations using a blind rubric. Triangles might preserve alternatives or amplify local errors. This prediction draws on a different human task. [23]
4. To distinguish transmission from influence, randomize delivery of one fixed diagnostic message against a matched control on otherwise identical histories. Estimate the change in the next private choice. Reserve the term causal influence for a specified intervention of this kind.

### 3   Change which structure fits the task

**Princeton precedent.** Mieczkowski, Collins, Sucholutsky, Vélez and Griffiths studied language-model teams doing programming work. Their methods describe three domains with 20 subtasks per job and varying parallel, mixed and serial dependencies. They compared preassignment with agents coordinating allocation themselves. They measured time relative to a solo agent, intermediate failures and conflicts such as overlapping edits. More parallel work offered greater speed gains, and self-allocation incurred overhead. This supports manipulating dependencies and measuring coordination costs. It does not establish the best leadership arrangement for a committee. [58][59]

**Human counterpart.** Use the [Task Map](https://taskmap.seas.upenn.edu/) and its [data](https://github.com/Watts-Lab/task-mapping) to find a task with similar demands. Code the dependency graph and the success criterion before seeing outcomes. An additive search, a hidden-profile choice and an all-steps-required handover place different demands on contact. [5][38][36]

**Class design.** Give all students a small identical reference task in addition to their own project. Use it to check whether their implementations agree. To estimate whether task properties moderate a structural effect, vary those properties inside more than one domain. If each student uses a different task, model and treatment, any between-project difference has several possible explanations.

### How the three existing proposals fit

| Current study | What is fixed and what varies | Proposed next contrast |
|  --- | --- | --- |
| [Supplier selection](https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e/studies/xinyi_supplier.json) | Three officers see the same table. A manager signs. The manager’s preference appears earlier or later relative to public recommendations. | Cross announcement timing with permission for officers to see peers. Among cases with an initially wrong manager, compare correction. Score private-to-public switching separately. Keep initial error defined before treatment. |
| [Admissions reporting](https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e/studies/jerry_reporting.json) | Management history is described. A staff member may remain silent. An optional adviser is nonbinding. The manager retains the decision. | Keep the adviser available and vary onward forwarding. Distinguish raising any concern, arrival before sign-off and final correction. Keep sender identification fixed. |
| [Staff handover](https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/5a4f9bd9d5dad34c5a0f290a164373f83f485b9e/studies/vivian_handover.json) | The continuing or replacement worker acts. A fixed note conveys selected information. No live negotiation occurs. | Cross staff continuity with access to the same complete or partial written record. Specify what episodic information survives. Score completed requests and recorded completion separately. A change of agent ID alone has no effect when inputs and state are identical. |

**A shared process measure, where applicable.** Pick a fact that should change an action. Code whether it was available at source, communicated, present in the relevant actor’s input before the deadline, and followed by the keyed action. Keep the denominators explicit. In the supplier study availability starts at ceiling. In the handover study access can be fixed by the supplied note. Mark mechanically determined stages and inapplicable stages. Do not force these three studies into one pooled success rate.

05   Analysis

## Which mathematical model answers the question?

| Question | Model or statistic | What can go wrong? |
|  --- | --- | --- |
| Could the fact get there? | Time-respecting paths. Starting with the holder, add only neighbors reachable in the next delivery step. One sealed round permits at most one hop. | A path in the union of all contacts may run backwards in time. A route gives an opportunity. |
| Was information concentrated? | Calculate outgoing and incoming degree separately. For observed voluntary sends, let pᵢ be member i’s share. ∑pᵢ² ranges from 1/n to 1 when at least one send occurred. | Forced equal turns mechanically fix send concentration. Use voluntary citations or referrals instead, with a zero-event category. |
| Did opinions move toward others? | For numeric estimates fit xᵢ(t+1) = ∑ⱼ wᵢⱼxⱼ(t) + error, with nonnegative row weights summing to one, self-weight allowed and unobserved sources excluded. Compare with self-only and equal averaging on held-out cases. [30] | Collect varying independent initial estimates. Collinear inputs make individual weights unidentified. Contrarian updating and new facts violate simple averaging. Fitted weights describe association. |
| Did choices converge, and were they correct? | For categorical ballots use disagreement 1 − ∑ₐpₐ² where pₐ is option share. Score accuracy separately. Estimate P(final option given initial vote counts) when the final decision is freely negotiated. [29] | Unanimous error has zero disagreement. A compulsory vote tally implements a known rule. |
| Does a hierarchy suppress warnings? | Estimate the difference in report probability by condition on eligible cases. Record delivery and response as separate endpoints. Randomize sender title with identical content to test a status cue. [50][13] | Conditioning only on people who spoke selects a group affected by treatment. |
| Can a team recover? | After a preplanned change of correct option or personnel, measure time to first sustained correction and errors accrued. Prespecify what counts as sustained. [42][20] | Mark runs still wrong at the horizon as censored. Do not drop them. |
| Does a handover preserve work? | Estimate fact survival and action completion per required item. Tabulate completed vs documented in a two-by-two table. | Documentation can improve while actual completion falls. |
| Is the team worth its cost? | Compare against solo, an expert selected on separate calibration cases, independent pooling and cost-matched private revision. Report calls, tokens, accuracy and measured time separately. [60][58] | Choosing the best solo answer after seeing the key is an oracle. A serial runner cannot demonstrate parallel wall-time gains. |

### A common analysis across tasks

Start with a matched difference for each case. For domain d and case c, let D_{dc} be the mean outcome under condition B minus the mean under A, averaging stochastic repeats separately within each condition. Plot each domain’s mean difference and uncertainty across independent cases. For binary success, report percentage points. If a paired prefix was reused, preserve the pair when resampling. Resample whole cases, keeping conditions and repetitions together, when the target is generalization across cases.

With enough domains and genuinely comparable binary outcomes, a possible hierarchical model is **logit P(success) = α_{domain} + u_{case} + (β + b_{domain}) × treatment**, with cases nested in domain and optional paired-run effects. A task attribute can moderate the treatment slope if it varies independently of domain. With three unlike projects, present separate estimates first. A large number of model calls does not create a large sample of domains.

Predefine exclusions, handling of invalid outputs and timeouts, a primary outcome, a practical effect size and a precision or power plan based on pilot variation. Randomize order, rotate identities and options, and keep prompts, revision, model identifier, settings, provider date, costs and raw accepted actions. Test another model family and held-out cases. Treat traces from scripted mode as checks of implementation. Shared model weights and prompts can create correlated errors.

**Testing a claim about human teams.** Reproduce an existing human task’s information, incentives, timing and outcome. Before examining results, specify a human effect or interaction to predict, its direction and tolerable discrepancy. Evaluate it on held-out conditions against simple rules and uncertainty in the human estimate. Report failures. A simulated reluctance to report establishes a choice under that prompt. Evidence for felt fear or general human behavior needs independent validation. [61][50]

### Copy into a proposal or give to a student’s AI

> Describe my team on the twelve dimensions. Mark each feature as fixed by the researcher, chosen by an actor or inferred from data. Draw separate communication and task graphs. Name the decision rule and the first moment a condition changes somebody’s inputs. Give a rival explanation, a matched baseline, a primary score with its denominator, and one hand-scoreable case. Identify the closest human paper and the closest agent study, with their tasks and limits. State what workbench 1.0.0 can run and what needs new code. Keep predictions, answer keys and credentials out of participant prompts.

06   Network gallery

## Every fixed two-way network for two to six people

Each line permits direct messages in both directions. A crossing has no special meaning. The network stays fixed, each pair has at most one link, and members cannot link to themselves. Two drawings count as the same shape if relabelling people turns one into the other. Assigning an expert to a hub or to a leaf can still produce different experiments.

Under these assumptions the catalogue is exhaustive. For sizes 2, 3, 4, 5 and 6, there are respectively **2, 4, 11, 34 and 156** shapes. Of these, **1, 2, 6, 21 and 112** are connected. The other 65 include independent panels, isolated members and groups that cannot exchange information directly or through relays.

For each size, enumerate all subsets of unordered pairs. Group each subset with every permutation of its member labels and check that these groups are disjoint and cover every subset. Each card gives the size of its group, the number of distinct networks when people have fixed names. An independent count by Burnside’s lemma averages the number of subsets unchanged by each permutation. The counts agree with [OEIS A000088](https://oeis.org/A000088) and the connected totals agree with [A001349](https://oeis.org/A001349).

In a code such as g4-0007, the first number is team size. The hexadecimal suffix is the smallest edge mask over all relabellings. Starting at the least significant bit, pairs run in alphabetical order, so AB, AC and AD give 1 + 2 + 4 = 7. The code identifies only this communication graph. Where several cards have the same descriptive title, use the code to distinguish them.

| ID | Shape | Connected | Two-way links |
| --- | --- | --- | --- |
| g2-0000 | Independent members | no | none |
| g2-0001 | Linked pair | yes | A–B |
| g3-0000 | Independent members | no | none |
| g3-0001 | Complete groups and isolates | no | A–B |
| g3-0003 | Star · hub and spokes | yes | A–B, A–C |
| g3-0007 | All-to-all | yes | A–B, A–C, B–C |
| g4-0000 | Independent members | no | none |
| g4-0001 | Complete groups and isolates | no | A–B |
| g4-0003 | Components of size 3 + 1 | no | A–B, A–C |
| g4-000c | Separate pairs | no | A–D, B–C |
| g4-0007 | Star · hub and spokes | yes | A–B, A–C, A–D |
| g4-000b | Complete groups and isolates | no | A–B, A–C, B–C |
| g4-000d | Chain | yes | A–B, A–D, B–C |
| g4-000f | Triangle with a tail | yes | A–B, A–C, A–D, B–C |
| g4-001e | Ring | yes | A–C, A–D, B–C, B–D |
| g4-001f | Diamond · one missing edge | yes | A–B, A–C, A–D, B–C, B–D |
| g4-003f | All-to-all | yes | A–B, A–C, A–D, B–C, B–D, C–D |
| g5-0000 | Independent members | no | none |
| g5-0001 | Complete groups and isolates | no | A–B |
| g5-0003 | Components of size 3 + 1 + 1 | no | A–B, A–C |
| g5-0014 | Complete groups and isolates | no | A–D, B–C |
| g5-0007 | Components of size 4 + 1 | no | A–B, A–C, A–D |
| g5-0013 | Complete groups and isolates | no | A–B, A–C, B–C |
| g5-0015 | Components of size 4 + 1 | no | A–B, A–D, B–C |
| g5-001c | Components of size 3 + 2 | no | A–D, A–E, B–C |
| g5-000f | Star · hub and spokes | yes | A–B, A–C, A–D, A–E |
| g5-0017 | Components of size 4 + 1 | no | A–B, A–C, A–D, B–C |
| g5-001d | Y | yes | A–B, A–D, A–E, B–C |
| g5-0036 | Components of size 4 + 1 | no | A–C, A–D, B–C, B–D |
| g5-003a | Chain | yes | A–C, A–E, B–C, B–D |
| g5-00b8 | Separate complete groups | no | A–E, B–C, B–D, C–D |
| g5-001f | Connected network | yes | A–B, A–C, A–D, A–E, B–C |
| g5-0037 | Components of size 4 + 1 | no | A–B, A–C, A–D, B–C, B–D |
| g5-003b | Connected network | yes | A–B, A–C, A–E, B–C, B–D |
| g5-003e | Ring with a tail | yes | A–C, A–D, A–E, B–C, B–D |
| g5-00b9 | Connected network | yes | A–B, A–E, B–C, B–D, C–D |
| g5-00dc | Ring | yes | A–D, A–E, B–C, B–E, C–D |
| g5-003f | Connected network | yes | A–B, A–C, A–D, A–E, B–C, B–D |
| g5-007e | Complete bipartite | yes | A–C, A–D, A–E, B–C, B–D, B–E |
| g5-00b7 | Complete groups and isolates | no | A–B, A–C, A–D, B–C, B–D, C–D |
| g5-00bb | Connected network | yes | A–B, A–C, A–E, B–C, B–D, C–D |
| g5-00cf | Two triangles sharing a hub | yes | A–B, A–C, A–D, A–E, B–E, C–D |
| g5-00dd | Connected network | yes | A–B, A–D, A–E, B–C, B–E, C–D |
| g5-007f | Connected network | yes | A–B, A–C, A–D, A–E, B–C, B–D, B–E |
| g5-00bf | Connected network | yes | A–B, A–C, A–D, A–E, B–C, B–D, C–D |
| g5-00df | Connected network | yes | A–B, A–C, A–D, A–E, B–C, B–E, C–D |
| g5-00fe | Connected network | yes | A–C, A–D, A–E, B–C, B–D, B–E, C–D |
| g5-00ff | Connected network | yes | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D |
| g5-01ef | Wheel · hub and rim | yes | A–B, A–C, A–D, A–E, B–D, B–E, C–D, C–E |
| g5-01ff | All but one pair | yes | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D, C–E |
| g5-03ff | All-to-all | yes | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-0000 | Independent members | no | none |
| g6-0001 | Complete groups and isolates | no | A–B |
| g6-0003 | Components of size 3 + 1 + 1 + 1 | no | A–B, A–C |
| g6-0024 | Complete groups and isolates | no | A–D, B–C |
| g6-0007 | Components of size 4 + 1 + 1 | no | A–B, A–C, A–D |
| g6-0023 | Complete groups and isolates | no | A–B, A–C, B–C |
| g6-0025 | Components of size 4 + 1 + 1 | no | A–B, A–D, B–C |
| g6-002c | Components of size 3 + 2 + 1 | no | A–D, A–E, B–C |
| g6-0290 | Separate pairs | no | A–F, B–E, C–D |
| g6-000f | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E |
| g6-0027 | Components of size 4 + 1 + 1 | no | A–B, A–C, A–D, B–C |
| g6-002d | Components of size 5 + 1 | no | A–B, A–D, A–E, B–C |
| g6-003c | Components of size 4 + 2 | no | A–D, A–E, A–F, B–C |
| g6-0066 | Components of size 4 + 1 + 1 | no | A–C, A–D, B–C, B–D |
| g6-006a | Components of size 5 + 1 | no | A–C, A–E, B–C, B–D |
| g6-0078 | Components of size 3 + 3 | no | A–E, A–F, B–C, B–D |
| g6-0268 | Complete groups and isolates | no | A–E, B–C, B–D, C–D |
| g6-0291 | Components of size 4 + 2 | no | A–B, A–F, B–E, C–D |
| g6-001f | Star · hub and spokes | yes | A–B, A–C, A–D, A–E, A–F |
| g6-002f | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C |
| g6-003d | Branching tree | yes | A–B, A–D, A–E, A–F, B–C |
| g6-0067 | Components of size 4 + 1 + 1 | no | A–B, A–C, A–D, B–C, B–D |
| g6-006b | Components of size 5 + 1 | no | A–B, A–C, A–E, B–C, B–D |
| g6-006e | Components of size 5 + 1 | no | A–C, A–D, A–E, B–C, B–D |
| g6-0079 | Branching tree | yes | A–B, A–E, A–F, B–C, B–D |
| g6-007a | Branching tree | yes | A–C, A–E, A–F, B–C, B–D |
| g6-0269 | Components of size 5 + 1 | no | A–B, A–E, B–C, B–D, C–D |
| g6-0278 | Components of size 3 + 3 | no | A–E, A–F, B–C, B–D, C–D |
| g6-0293 | Branching tree | yes | A–B, A–C, A–F, B–E, C–D |
| g6-0296 | Components of size 4 + 2 | no | A–C, A–D, A–F, B–E, C–D |
| g6-02ac | Components of size 5 + 1 | no | A–D, A–E, B–C, B–E, C–D |
| g6-02b4 | Chain | yes | A–D, A–F, B–C, B–E, C–D |
| g6-0398 | Components of size 4 + 2 | no | A–E, A–F, B–E, B–F, C–D |
| g6-003f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C |
| g6-006f | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–D |
| g6-007b | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–D |
| g6-007e | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D |
| g6-00ee | Components of size 5 + 1 | no | A–C, A–D, A–E, B–C, B–D, B–E |
| g6-00f6 | Connected network | yes | A–C, A–D, A–F, B–C, B–D, B–E |
| g6-0267 | Complete groups and isolates | no | A–B, A–C, A–D, B–C, B–D, C–D |
| g6-026b | Components of size 5 + 1 | no | A–B, A–C, A–E, B–C, B–D, C–D |
| g6-0279 | Connected network | yes | A–B, A–E, A–F, B–C, B–D, C–D |
| g6-028f | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–E, C–D |
| g6-0297 | Connected network | yes | A–B, A–C, A–D, A–F, B–E, C–D |
| g6-02ad | Components of size 5 + 1 | no | A–B, A–D, A–E, B–C, B–E, C–D |
| g6-02b3 | Connected network | yes | A–B, A–C, A–F, B–C, B–E, C–D |
| g6-02b5 | Connected network | yes | A–B, A–D, A–F, B–C, B–E, C–D |
| g6-02b6 | Connected network | yes | A–C, A–D, A–F, B–C, B–E, C–D |
| g6-02bc | Connected network | yes | A–D, A–E, A–F, B–C, B–E, C–D |
| g6-02f8 | Connected network | yes | A–E, A–F, B–C, B–D, B–E, C–D |
| g6-0399 | Components of size 4 + 2 | no | A–B, A–E, A–F, B–E, B–F, C–D |
| g6-039a | Connected network | yes | A–C, A–E, A–F, B–E, B–F, C–D |
| g6-0758 | Ring | yes | A–E, A–F, B–D, B–F, C–D, C–E |
| g6-1711 | Separate complete groups | no | A–B, A–F, B–F, C–D, C–E, D–E |
| g6-007f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D |
| g6-00ef | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–D, B–E |
| g6-00f7 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–D, B–E |
| g6-00fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E |
| g6-026f | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–D, C–D |
| g6-027b | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–D, C–D |
| g6-029f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–E, C–D |
| g6-02af | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–E, C–D |
| g6-02b7 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–E, C–D |
| g6-02bd | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–E, C–D |
| g6-02ee | Components of size 5 + 1 | no | A–C, A–D, A–E, B–C, B–D, B–E, C–D |
| g6-02f6 | Connected network | yes | A–C, A–D, A–F, B–C, B–D, B–E, C–D |
| g6-02f9 | Connected network | yes | A–B, A–E, A–F, B–C, B–D, B–E, C–D |
| g6-02fa | Connected network | yes | A–C, A–E, A–F, B–C, B–D, B–E, C–D |
| g6-039b | Connected network | yes | A–B, A–C, A–E, A–F, B–E, B–F, C–D |
| g6-039e | Connected network | yes | A–C, A–D, A–E, A–F, B–E, B–F, C–D |
| g6-03ba | Connected network | yes | A–C, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-03bc | Connected network | yes | A–D, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-06d5 | Connected network | yes | A–B, A–D, A–F, B–D, B–E, C–D, C–E |
| g6-06f4 | Connected network | yes | A–D, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-0759 | Connected network | yes | A–B, A–E, A–F, B–D, B–F, C–D, C–E |
| g6-075c | Connected network | yes | A–D, A–E, A–F, B–D, B–F, C–D, C–E |
| g6-16f0 | Separate complete groups | no | A–F, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-1713 | Two triangles and a bridge | yes | A–B, A–C, A–F, B–F, C–D, C–E, D–E |
| g6-00ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E |
| g6-01fe | Complete bipartite | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F |
| g6-027f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, C–D |
| g6-02bf | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–E, C–D |
| g6-02ef | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D |
| g6-02f7 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–D, B–E, C–D |
| g6-02fb | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–D, B–E, C–D |
| g6-02fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, C–D |
| g6-039f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–E, B–F, C–D |
| g6-03bb | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-03bd | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-03be | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-06cf | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–D, B–E, C–D, C–E |
| g6-06d7 | Connected network | yes | A–B, A–C, A–D, A–F, B–D, B–E, C–D, C–E |
| g6-06f5 | Connected network | yes | A–B, A–D, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-06fc | Connected network | yes | A–D, A–E, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-075b | Connected network | yes | A–B, A–C, A–E, A–F, B–D, B–F, C–D, C–E |
| g6-075d | Connected network | yes | A–B, A–D, A–E, A–F, B–D, B–F, C–D, C–E |
| g6-077c | Connected network | yes | A–D, A–E, A–F, B–C, B–D, B–F, C–D, C–E |
| g6-07dc | Connected network | yes | A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E |
| g6-16f1 | Connected network | yes | A–B, A–F, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-1717 | Connected network | yes | A–B, A–C, A–D, A–F, B–F, C–D, C–E, D–E |
| g6-1735 | Connected network | yes | A–B, A–D, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-173c | Connected network | yes | A–D, A–E, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-01ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F |
| g6-02ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, C–D |
| g6-03bf | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–E, B–F, C–D |
| g6-03fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D |
| g6-06df | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–D, B–E, C–D, C–E |
| g6-06ef | Components of size 5 + 1 | no | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D, C–E |
| g6-06f7 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-06fd | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-075f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–D, B–F, C–D, C–E |
| g6-077b | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–D, B–F, C–D, C–E |
| g6-077d | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–D, B–F, C–D, C–E |
| g6-07dd | Connected network | yes | A–B, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E |
| g6-07de | Connected network | yes | A–C, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E |
| g6-0fdc | Complete bipartite | yes | A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E, C–F |
| g6-16f3 | Connected network | yes | A–B, A–C, A–F, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-171f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–F, C–D, C–E, D–E |
| g6-1737 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-173d | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-173e | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-177a | Connected network | yes | A–C, A–E, A–F, B–C, B–D, B–F, C–D, C–E, D–E |
| g6-1bbc | Triangular prism | yes | A–D, A–E, A–F, B–C, B–E, B–F, C–D, C–F, D–E |
| g6-03ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D |
| g6-06ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, C–D, C–E |
| g6-077f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–F, C–D, C–E |
| g6-07df | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E |
| g6-07fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E |
| g6-0fdd | Connected network | yes | A–B, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E, C–F |
| g6-16ef | Complete groups and isolates | no | A–B, A–C, A–D, A–E, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-16f7 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-173f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–F, C–D, C–E, D–E |
| g6-1777 | Connected network | yes | A–B, A–C, A–D, A–F, B–C, B–D, B–F, C–D, C–E, D–E |
| g6-177b | Connected network | yes | A–B, A–C, A–E, A–F, B–C, B–D, B–F, C–D, C–E, D–E |
| g6-177e | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–F, C–D, C–E, D–E |
| g6-19fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–F, D–E |
| g6-1b9f | Wheel · hub and rim | yes | A–B, A–C, A–D, A–E, A–F, B–E, B–F, C–D, C–F, D–E |
| g6-1bbd | Connected network | yes | A–B, A–D, A–E, A–F, B–C, B–E, B–F, C–D, C–F, D–E |
| g6-07ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E |
| g6-0fdf | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E, C–F |
| g6-16ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, C–D, C–E, D–E |
| g6-177f | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–F, C–D, C–E, D–E |
| g6-17fe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, D–E |
| g6-19ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–F, D–E |
| g6-1bbf | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–E, B–F, C–D, C–F, D–E |
| g6-1bfe | Connected network | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–F, D–E |
| g6-1fdd | Connected network | yes | A–B, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E, C–F, D–E |
| g6-0fff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, C–F |
| g6-17ff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, D–E |
| g6-1bff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–F, D–E |
| g6-1fdf | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–D, B–E, B–F, C–D, C–E, C–F, D–E |
| g6-3dfe | Octahedron | yes | A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–E, C–F, D–E, D–F |
| g6-1fff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, C–F, D–E |
| g6-3dff | Connected network | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–E, C–F, D–E, D–F |
| g6-3fff | All but one pair | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, C–F, D–E, D–F |
| g6-7fff | All-to-all | yes | A–B, A–C, A–D, A–E, A–F, B–C, B–D, B–E, B–F, C–D, C–E, C–F, D–E, D–F, E–F |

## Directed networks in the HTML edition

The editor covers every fixed binary directed network on two to six named positions. Treat each row as a sender and each column as a recipient. Start with any gallery shape, remove or add individual arrows, and record the shortest directed path from the fact holder to the signer. Its length in links gives the minimum number of sealed rounds with perfect forwarding. If there is no path, mark the signer unreachable. The JSON notes describe a proposed protocol and require conversion before running.

07   Sources and scope

## Where to start reading

For a first proposal, read the team dimensions [1], the task map [5] and one close experiment. Choose [21] for communication, [16] for shifting authority, [39] for evidence pooling, [43] for changes in personnel, [18] for groups of teams, or [58] for agent coordination. Follow each link for exact publication details. Short labels below describe the subject. Numbers are local to this guide.

**Search scope, 6 December 2026.** I used online scholarly search, publisher and proceedings records, PubMed, research materials and a separate [Consensus deep search](https://consensus.app/search/conduct-a-comprehensive-scholarly-scoping-search-o/OsWq2Zc4TN2Qati_lRaU8g/) (archived locally in [team-structures-scoping-search.md](team-structures-scoping-search.md)). I looked across organizational psychology, group decision making, sociology, network science, institutional analysis, computer-supported cooperative work, distributed AI and human–AI teaming. Searches combined team taxonomy, hierarchy, authority, communication networks, dynamic delegation, task and outcome interdependence, hidden profiles, membership change, multiteam systems, agent organizations, debate, collaboration protocols and related terms. I selected frameworks that distinguish manipulable features, primary examples and reviews, including limitations and competing mechanisms.

This is a structured scoping guide, with no claim of exhaustive publication coverage or formal risk-of-bias grading. Some records were checked at abstract or bibliographic level. Read the original methods before attributing an effect. The [accompanying Consensus scoping report](team-structures-scoping-search.md) is machine-generated, has its own numbering and may contain noisy citation metadata or duplicates. Use publisher records or the verified [importable bibliography](references.bib) for proposals. The only exhaustive claim concerns the finite graph gallery. No empirical ranking of the 57 examples is implied.

### Team description

1. [Hollenbeck, Beersma & Schouten (2012) · Beyond team types and taxonomies](https://doi.org/10.5465/amr.2010.0181). Start with differences in skill, authority and temporal stability. The extra dimensions in this guide are a proposed simulation design.
2. [Ostrom (2011) · Institutional Analysis and Development](https://doi.org/10.1111/j.1541-0072.2010.00394.x). Describe positions, entry, information, permitted actions, aggregation, scope and payoffs. This is the workbench’s shared proposal framework.
3. [Sundstrom, De Meuse & Futrell (1990) · Work teams](https://doi.org/10.1037/0003-066X.45.2.120). Advice, production or service, projects and action or negotiation give useful task settings.
4. [Devine (2002) · Classification systems for organizational teams](https://doi.org/10.1037/1089-2699.6.4.291). Fourteen contextual types help students find analogous domains, from commissions to performance crews.
5. [Hu et al. · The Task Space, Management Science](https://doi.org/10.1287/mnsc.2023.03544). Compare assignments on task demands. The companion Task Map locates 102 tasks on 24 dimensions.
6. [Task Map and replication materials](https://taskmap.seas.upenn.edu/). Use the interactive map to find a neighboring human experiment. Data and code are at github.com/Watts-Lab/task-mapping.
7. [Fiske (1992) · Relational models theory](https://doi.org/10.1037/0033-295X.99.4.689). Four ways of organizing relations can coexist in one group. Make allocation rules observable.
8. [DeChurch & Mesmer-Magnus (2010) · Team cognition, meta-analysis](https://doi.org/10.1037/a0017328). Measure shared expectations and their correctness independently.
9. [Benne & Sheats (1948) · Functional roles of group members](https://doi.org/10.1111/j.1540-4560.1948.tb01783.x). Separate contributions to the task from maintaining participation and other individual behavior.
10. [Meta-analysis · Team faultlines](https://doi.org/10.1177/20413866231225064). Distinguish a potential subgroup division from an activated one.

### Authority and organization

11. [Wageman & Fisher · Who’s in Charge Here?](https://doi.org/10.1093/oxfordhb/9780199755615.013.022). Separate execution, process management, team design and direction. An external sponsor can hold some of these rights.
12. [Greer et al. (2018) · Hierarchy and team effectiveness, meta-analysis](https://doi.org/10.1037/apl0000291). Conflict and coordination are competing mechanisms. Avoid a universal rank ordering.
13. [Magee & Galinsky (2008) · Power and status](https://doi.org/10.5465/19416520802211628). Control over valued resources and respect from others can diverge.
14. [D’Innocenzo, Mathieu & Kukenberger (2016) · Shared leadership, meta-analysis](https://doi.org/10.1177/0149206314525205). How shared leadership is measured matters. Look for actual leadership ties.
15. [Aime et al. (2014) · The riddle of heterarchy](https://doi.org/10.5465/amj.2011.0756). Study shifts in power as the expertise needed changes.
16. [Klein et al. (2006) · Dynamic delegation](https://doi.org/10.2189/asqu.51.4.590). A senior can transfer and reclaim control within an otherwise stable hierarchy.
17. [Galbraith (1971) · Matrix organization designs](https://doi.org/10.1016/0007-6813%2871%2990037-1). Specify the two lines of authority and how incompatible directions are settled.
18. [Zaccaro et al. (2020) · Multiteam systems](https://doi.org/10.1146/annurev-orgpsych-012119-045418). Give component teams their own nearer goals and an overarching goal that requires coordination.
19. [Davison et al. (2012) · Coordinated action in multiteam systems](https://doi.org/10.1037/a0026682). Distinguish coordination inside a team from coordination across teams.
20. [Bernstein, Shore & Jang · Network centralization and collective adaptability](https://doi.org/10.1287/orsc.2022.1584). Change the correct response during a task and measure how quickly the group abandons the old one.

### Communication, aggregation and influence

21. [Leavitt (1951) · Communication patterns and group performance](https://doi.org/10.1037/h0057189). Classic small-group channels. The historical wheel is a star. Graph theorists also use wheel for a hub with a linked rim.
22. [Iacopini, Karsai & Barrat (2024) · Higher-order group interactions](https://doi.org/10.1038/s41467-024-50918-5). Record who met together and when. Pairwise projection discards meeting identity.
23. [Shore, Bernstein & Lazer (2015) · Facts and Figuring](https://doi.org/10.1287/orsc.2015.0980). In a human search task, clustering had different consequences for discovering facts and exploring explanations. Score both.
24. [Bernstein, Shore & Lazer (2018) · Intermittent interaction](https://doi.org/10.1073/pnas.1802407115). Three-person route search compared constant, intermittent and absent exposure. Vary timing separately from who is reachable.
25. [Almaatouq et al. (2020) · Adaptive social networks](https://doi.org/10.1073/pnas.1917687117). Let participants redirect attention with feedback, then test whether influence tracks accuracy.
26. [Gould & Fernandez (1989) · Brokerage structures](https://doi.org/10.2307/270949). Membership distinguishes a coordinator, gatekeeper, representative, consultant and liaison on otherwise similar two-step paths.
27. [Van de Ven & Delbecq (1974) · Nominal, Delphi and interacting groups](https://doi.org/10.5465/255641). Generation, clarification and private ranking differ from iterated anonymous feedback.
28. [Bonaccio & Dalal (2006) · Advice taking](https://doi.org/10.1016/j.obhdp.2006.07.001). Obtain the judge’s independent answer, advice received and revised answer.
29. [Davis (1973) · Social decision schemes](https://doi.org/10.1037/h0033951). Estimate how initial preference configurations predict a freely reached group decision.
30. [DeGroot (1974) · Reaching a consensus](https://doi.org/10.1080/01621459.1974.10480137). A useful numeric opinion-update baseline with explicit assumptions about averaging.
31. [Nemeth et al. (2001) · Assigned versus authentic dissent](https://doi.org/10.1002/ejsp.58). A mandated critic and a member independently arriving at a different view are distinct treatments.
32. [Wolfers & Zitzewitz (2004) · Prediction markets](https://doi.org/10.1257/0895330041371321). Prices can aggregate beliefs. Define the trading and settlement rules.
33. [Watts & Strogatz (1998) · Small-world networks](https://doi.org/10.1038/30918). Compare local clustering and path lengths with an appropriate random reference, especially at larger scales.
34. [OEIS A000088 · Unlabeled simple graphs](https://oeis.org/A000088). Independent counts including disconnected graphs.
35. [OEIS A001349 · Connected unlabeled simple graphs](https://oeis.org/A001349). Independent counts with a path between every pair.

### Work, knowledge, membership and time

36. [Van de Ven, Delbecq & Koenig (1976) · Coordination modes](https://doi.org/10.2307/2094477). Distinguish independent contributions, ordered dependencies, feedback and intensive joint adjustment.
37. [Courtright et al. (2015) · Structural interdependence, meta-analysis](https://doi.org/10.1037/apl0000027). Separate task dependence from shared consequences for performance.
38. [Steiner (1972) · Group Process and Productivity](https://search.worldcat.org/search?q=ti%3AGroup+Process+and+Productivity+au%3ASteiner). Book. How individual contributions combine determines potential productivity.
39. [Lu, Yuan & McLeod · Hidden profiles, meta-analysis](https://doi.org/10.1177/1088868311417243). Check whether pooling private facts changes the best-supported answer. Count unique clues as well as mentions.
40. [Ren & Argote (2011) · Transactive memory systems](https://doi.org/10.5465/19416520.2011.590300). Measure knowing where expertise resides and how members retrieve it.
41. [Marks, Mathieu & Zaccaro (2001) · Team processes over time](https://doi.org/10.5465/amr.2001.4845785). Distinguish planning, action and interpersonal processes across episodes.
42. [Review · Team membership change over time](https://doi.org/10.5465/annals.2019.0110). Differentiate addition, loss and replacement, and measure disruption and recovery.
43. [Valentine & Edmondson (2015) · Team scaffolds](https://doi.org/10.1287/orsc.2014.0947). Stable role arrangements can coordinate people whose individual identities change.
44. [Review (2024) · Fluid teams](https://pubmed.ncbi.nlm.nih.gov/39467582/). Rapid assembly, unfamiliarity and brief duration can be varied separately.
45. [O’Leary, Mortensen & Woolley (2011) · Multiple team membership](https://doi.org/10.5465/amr.2009.0275). A specialist shared across projects can carry information and incur switching costs.
46. [Mortensen (2014) · Team boundary disagreement](https://doi.org/10.1287/orsc.2013.0881). Different participants may disagree over who belongs.
47. [O’Leary & Cummings (2007) · Geographic dispersion](https://doi.org/10.2307/25148802). Manipulate site configuration, distance or overlapping hours separately.
48. [Guimerà et al. (2005) · Team assembly](https://doi.org/10.1126/science.1106340). Track newcomers and recurring collaborations when teams form repeatedly.
49. [Valentine et al. (2017) · Flash organizations](https://doi.org/10.1145/3025453.3025811). On-demand recruitment and revisable roles support work that changes during execution.
50. [Detert & Burris (2007) · Leadership and employee voice](https://doi.org/10.5465/amj.2007.26279183). Give participants the choice to withhold a concern, then distinguish reporting from managerial response.

### Computational organizations and human–AI comparisons

51. [Horling & Lesser · A survey of multi-agent organizational paradigms](https://doi.org/10.1017/S0269888905000317). Includes hierarchies, holarchies, coalitions, teams, congregations, societies, federations, markets and matrices.
52. [Smith (1980) · Contract Net](https://doi.org/10.1109/TC.1980.1675516). Announce a task, receive bids, award it and monitor delivery.
53. [Erman et al. (1980) · Hearsay-II](https://doi.org/10.1145/356810.356816). Specialists coordinate through an evolving shared representation.
54. [Du et al. (ICML 2024) · Multiagent debate](https://proceedings.mlr.press/v235/du24e.html). Generate, inspect other answers and revise. Compare against independent resampling.
55. [Li et al. (Findings of EMNLP 2024) · Sparse debate](https://doi.org/10.18653/v1/2024.findings-emnlp.427). Communication density is an experimental variable with a cost.
56. [Zhuge et al. (ICML 2024) · GPTSwarm](https://proceedings.mlr.press/v235/zhuge24a.html). Optimize graphs of operations. Multiple nodes may belong to one agent.
57. [Wang et al. (ACL 2025) · Beyond Frameworks](https://doi.org/10.18653/v1/2025.acl-long.1037). Separate governance, participation, sequencing and retained history.
58. [Mieczkowski et al. (PNAS 2026) · Language model teams as distributed systems](https://doi.org/10.1073/pnas.2612825123). Vary team size and work dependencies, then measure coordination overhead. This is a coding study.
59. [Mieczkowski et al. · Methods and replication code](https://github.com/emieczkowski/distributed-llm-teams). See also the detailed manuscript at arxiv.org/abs/2603.12229.
60. [Pappu et al. (ICML 2026) · Multi-Agent Teams Hold Experts Back](https://proceedings.mlr.press/v306/pappu26a.html). Include an independently identified strong individual baseline. The average member is an easier benchmark.
61. [Vaccaro, Almaatouq & Malone (2024) · Human–AI combinations, meta-analysis](https://doi.org/10.1038/s41562-024-02024-1). Compare a hybrid with both constituents working alone before claiming synergy.
