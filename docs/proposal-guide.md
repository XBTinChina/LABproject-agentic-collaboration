# Design a study of a group

Start with a question about something a group does. “Does a supervisor’s early endorsement make staff abandon their own recommendations?” gives you an observable change. “Make four agents play a procurement team” gives you a cast. Use this guide to turn the former into a proposal. Copy the [proposal template](proposal-template.md) into your own project.

## 1. Describe the action situation

Elinor Ostrom’s Institutional Analysis and Development framework gives the class a common way to specify different organizations. Fill in one row for each role before writing the dialogue or agent prompts. Then describe how the roles’ actions jointly produce an outcome. [Ostrom, 2011](https://doi.org/10.1111/j.1541-0072.2010.00394.x) · For a wider catalogue of 12 separable structural dimensions, 57 organizational forms, and all 207 fixed two-way networks for 2–6 people, see the [team structures guide](team-structures.md) and its [interactive HTML atlas](team-structures.html).

| Design question | What to enter |
| --- | --- |
| Who participates, and in which position? | The roles, how a role is assigned, and who can replace whom. |
| What can each role know when it acts? | Shared facts, private facts, messages already delivered, and information retained across a handover. |
| What can each role do? | Real alternatives at each decisive turn, who receives the action, and how actions affect later choices. |
| Who controls the group outcome? | Who recommends, who can challenge, and who signs or performs the final action. |
| What is at stake? | The possible outcomes and any stated costs, benefits or sanctions. Mark which consequences actually occur in the simulation and which appear only in the brief. |

Mark each element **set by the researcher** or **chosen by an agent**. If a manager receives every recommendation because the program always sends it there, that pattern verifies the communication rule. To measure influence, vary the manager’s intervention and observe what others subsequently choose.

## 2. Turn one rule into a test

The examples below are candidate hypotheses. The linked study definitions give the implemented roles, conditions, actions and score keys.

| Study | Researcher sets | Agents choose | Predicted process, primary outcome and rival |
| --- | --- | --- | --- |
| [Supplier selection](../studies/xinyi_supplier.json) | All officers see the same ratings. The manager’s fixed preference arrives before or after the public recommendations. The manager always signs. | Each officer recommends privately and then publicly. The manager makes the final choice. | Early disclosure might draw initially dissenting officers toward the manager. Among initially mistaken manager cases, score how often the signed choice is corrected. A manager could compute the best supplier independently, allowing public recommendations to shift while final accuracy stays high. |
| [Admissions reporting](../studies/jerry_reporting.json) | All four conditions use the same difficult target. Cross the **described** punishment history with availability of an independent adviser. The manager retains final authority. | The officer can stay silent or report via an available route. A referred adviser can give advice. The manager signs. | The independent route might encourage voice especially under punitive history. On ineligible files, compare the route’s effect on the proportion raising **any** report under each history. If reports merely switch recipients, the route chosen can change while the overall reporting rate stays flat. |
| [Continuity of care](../studies/vivian_handover.json) | The intake worker continues or a replacement takes over. The replacement receives a prewritten note. The same two follow-ups are due. Across cases, note focus and appointment order are crossed. | The active worker chooses what to do in each slot and later what to record. | Losing a detail during handover might reduce fulfillment of the requested action. Compare the fraction of the two requests carried out by the deadline. An apparent loss seen only in records could instead reflect a change in documentation. This setup studies work after a specified handover. A question about how workers *write* a handover needs an additional agent choice. |

Name the first turn at which the conditions should differ for an actor, then name the later action your explanation predicts. Read the exact actor input in **Agent dialogue** to check the first. Use the actual decision or a prespecified coding rule to check the second.

## 3. Write the argument for the proposal

Use one source for the framework, one close empirical study for the mechanism, and a methods source where the design or analysis needs one. For each, record its population, task, result and relevance. Explain what remains open in your simulation. For instance, human studies of employee voice can justify studying the opportunity to speak. Whether an API-driven admissions team responds to the additional route is a prediction to test. Choose sources from the [research guide](research-guide.md) and the [readings by proposal topic](research-tracks.md).

Choose one directional primary comparison and give its denominator. Write one observation that would favor a rival account. In the supplier example, the packaged “changed recommendation” fields count changes in *any* direction. To measure movement toward the manager, compare each officer’s private choice, public choice and the manager’s initial preference. Define this rule before reading the main transcripts.

## 4. Pilot, freeze and analyze

1. **Check feasibility.** Identify a matching study definition or use **Create a study** for an open versus leader-routed discussion. List any additional choices, routing rules or scoring code your design needs. A draft from **Plan an experiment** is a proposal for you to inspect.
2. **Pilot the mechanics.** Hand-score one fictional case. Run the scripted demo and check the actors’ inputs, available actions and exported scores. Run a small live pilot to check variability, ceiling effects and cost. Keep its cases and results separate from the main comparison if they informed revisions. [Worked pilot](experiment-guide.md)
3. **Specify the observations.** The webpage runs one case per submission. With two conditions selected, it reuses the identical initial events up to their first divergence. With all four admissions conditions selected, it runs separate episodes on the same case. Keep the two-condition pair or the four-cell case set together in the analysis. The unit of a signed decision is the team episode. Messages and votes within that episode are linked observations.
4. **Freeze the design.** Save the study JSON, workbench version, revision of your own case materials, model ID, and scoring plan. State how many distinct held-out cases and fresh live repetitions per case you plan, how these were chosen, and how you will handle incomplete runs. Show attrition by condition.
5. **Estimate the contrast.** Average repeated episodes within each case and condition. Compute the specified difference within case, then summarize those case differences and their uncertainty. For the admissions interaction, compute *independent route minus manager-only* under each history and subtract the routine difference from the punitive difference. Conditional rates such as correction among files an officer challenged describe a selected subset. They need an additional intervention to establish a causal effect of challenging.

Across the class, share the vocabulary for roles, opportunities, actions and outcomes. Compare effects across projects when the intervention, outcome and denominator mean the same thing. A result from the chosen model and case bank supports a claim about those artificial groups. Human data would be needed to test whether that explanation extends to human organizations.
