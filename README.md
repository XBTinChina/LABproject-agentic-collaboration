# Agent Collaboration Workbench

Run a team of AI agents through an organizational decision. Give each role a brief, choose who can talk to whom, and inspect what each person knew when they acted. The same workbench supports a supplier decision, an admissions review, a staff handover, or a study you design yourself.

## Start your proposal here

| What you need | Where to go |
| --- | --- |
| Turn an idea about group behavior into an experiment | [Framework and study design](docs/proposal-guide.md) · [Copy the proposal template](docs/proposal-template.md) |
| Browse team structures, mathematical definitions and all 207 networks | [Team structures guide](docs/team-structures.md) · [Interactive HTML atlas](docs/team-structures.html) (also at `/team-structures.html`) · [Consensus scoping search](docs/team-structures-scoping-search.md) |
| Design team structures & debate rounds (standalone 5-step wizard) | [Team Structure Studio](web/studio.html) (open directly in a browser or at `/studio.html`) → exports a runnable `.json` study for `app.py` or `run.py` |
| Find relevant fields, papers, methods and datasets | [Shared research guide](docs/research-guide.md) · [Readings by student project](docs/research-tracks.md) · [Import references into Zotero](docs/references.bib) |
| Give your AI the project context | [Instructions for AI assistants](AGENTS.md) |
| Try one case and check its score | [Worked pilot](docs/experiment-guide.md) |
| Identify the version or see how the platform developed | [Current code version](VERSION) · [Changelog](CHANGELOG.md) · [How to cite and reproduce a run](docs/versions.md) |

**Prompt to paste into your AI assistant**

> Read AGENTS.md in this repository, then follow its links for my topic. My idea is [one sentence]. Identify one organizational rule to vary, one choice an agent can genuinely make, and one group outcome I can score. Find the closest existing study and two relevant papers. Tell me what I can run today and what I would need to add. Cite the file paths and the papers' DOIs.

Use an AI assistant with access to the repository, or attach the linked files and the matching study JSON. Browse the [fixed 1.0.0 snapshot](https://github.com/XBTinChina/LABproject-agentic-collaboration/tree/8c8cad0a4bd0866c92e7d07e70fb0e547f84e4d4) or the [history of VERSION](https://github.com/XBTinChina/LABproject-agentic-collaboration/commits/main/VERSION). For ongoing work, use the version shown in your own copy.

## Open your workbench

**[Open in GitHub Codespaces](https://codespaces.new/XBTinChina/LABproject-agentic-collaboration)**. Sign into a GitHub account with access to this repository and choose **Create codespace** or resume your existing one. The study page starts on port **8765**. If it does not open automatically, select **Ports → 8765 → Open in Browser**. Keep the port’s visibility **Private**. Each student runs their own copy. Stop your Codespace when finished to release its compute resources. [GitHub port guide](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace)

**On your computer**, download the repository with **Code → Download ZIP** and extract it. In the folder containing `app.py`, run `python3 app.py` (Windows: `py app.py`). The page opens in your browser. If needed, open [localhost:8765](http://127.0.0.1:8765/). The application uses Python’s standard library. Press Ctrl+C in the terminal to stop it.

If the Codespace starts without the workbench, run `bash .devcontainer/start-workbench.sh` in its terminal and reopen port 8765.

## Turn a proposal into an experiment

Choose **Plan an experiment** and describe a decision, the people involved and what might change how they act. For example, “Does announcing the manager’s preferred supplier early make employees less likely to correct a bad choice?” Compare suggested designs, then edit the prediction, primary outcome, rival explanation and what evidence would count against your prediction. Download the plan to discuss with your supervisor.

Built-in suggestions work without an API key. For alternatives tailored by your model, configure **Live model** and use the planner’s model-draft button. Each request sends your idea to that provider and can incur a charge. Opening a suggested example gives you a new copy to adapt. Research predictions stay in the plan, separate from the role instructions agents see. The [student experiment guide](docs/experiment-guide.md) walks through a complete pilot and shows how to analyze each of the three proposals.

## Make your first comparison

Choose the **supplier** study, select one case and both timing conditions, then click **Run scripted demo**. You can do this without an API key. Inspect an employee’s recommendation in both runs. The employee sees the manager’s opening preference in the early condition. In the late condition the recommendation is already locked when the preference arrives. The manager decides in both.

| Example | Setting you can compare | Outcome to examine |
| --- | --- | --- |
| Supplier selection | Boss states a preference early or late | Was an initially mistaken preference corrected? |
| Admissions review | Prior punishment and access to an independent reviewer | Did staff raise a concern? Did the manager admit an ineligible applicant? |
| Staff handover | The original worker continues or another worker takes over | Which follow-ups happened on time, and which did staff record as complete? |

Scripted choices illustrate the rules. To observe how a model responds to your edits, choose **Live model** under **Run the agents**.

## Design your own team structure and debate

Open the standalone **[Team Structure Studio](web/studio.html)** (directly in any browser without running Python, or via **Team Studio** in the workbench header at `/studio.html`), or click **Create a study** inside the workbench:

1. **Select structure:** Compare up to 4 experimental conditions. Pick from 12 canonical presets (*Open Committee*, *Hub-and-Spoke*, *Private Consultation*, *Layered Hierarchy*, *Sequential Chain*, *Peer Ring*, *Silos + Bridge*, *Independent Panel*, *Leader-First Anchoring*, *Devil's Advocate / Red-Team*, *Adversarial Debate + Judge*, *Delphi Anonymous*) or paste any of the **207 Atlas network codes** (`g2-0000`–`g6-7fff`) from [docs/team-structures.html](docs/team-structures.html).
2. **Focus & graph:** Click nodes or edit the directed link matrix (`Row → Column`), vary which roles are active in each condition (2–6 roles), and check shortest paths and hop reachability.
3. **Rounds & rules:** Compose 1–5 parameterized rounds (*Opening*, *Discussion*, *Coordinator framing*, *Critique*, *Rebuttal*, *Private belief check*, *Solo reflection*) with simultaneous vs. sequential delivery and optional **anonymous relay**. Separate coordinator, signatory/judge, tie-breaker, veto holders, and decision rule (*Signatory*, *Judge*, *Plurality*, *Strict Majority*, *Unanimity*, *Proposal + Veto*).
4. **Scenario & evidence:** Enter the shared context, decision options, researcher-only answer key, and per-role private evidence.
5. **Review & export:** Inspect automated methodological checks and click **Download study JSON** (plus an optional Markdown protocol summary). Import that `.json` file into the browser workbench (`app.py`) or run it directly with the CLI harness (`run.py`).

To build a case bank, open **Case options and scoring**, duplicate a case, and give the copy a title. Edit the evidence shown to participants and the separate scoring key. Check two outcomes by hand before collecting model responses. To run multiple cases and repetitions together, open **Batch run: cases & repetitions** under **Run the agents** (or use `python3 run.py --study <file>.json --all-conditions --all-cases --repetitions 3 --csv scores.csv`).

## Run with your own model

1. Select **Live model**, a provider, and a model your API account can use. Enter your API key in the masked field. The connection controls show which details the provider needs.
2. For **Kimi**, choose the region where the key was issued. For **Azure OpenAI**, enter your Azure resource name and the deployment name assigned by your administrator. For **DeepSeek**, **OpenAI**, or **Gemini**, choose the corresponding API and enter its model identifier. An OpenAI API key and API billing are managed separately from a ChatGPT subscription. [OpenAI billing guide](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)
3. Start with one case. Review the call estimate before starting. Every participant turn in a live run can use billable provider tokens. The study context, relevant case materials and each actor’s permitted messages travel to the selected provider. The page shows call progress. Cancelling stops subsequent calls after the current one returns.
4. Open **Agent dialogue** to inspect individual turns, inputs and messages. Check the result table for case scores. A failed or incomplete episode needs investigation before it can enter an analysis. Record the provider and model with the results.

The key goes through the workbench server running on your own computer or in your personal Codespace. The app uses it for the live request and keeps it out of study files and run exports. Use fictional materials for your first run.

## Save and share

Choose **Download study** to keep your editable design. A teammate can choose **Import study** and rerun it with their own key. Use **Scores CSV** for analysis and **Full run JSON** for the transcript, scores and actor views. Results include the researcher’s full view, which can contain facts that were private to individual agents. Download edits before refreshing the page.

To check the engine locally, run `python3 -m unittest discover -s tests`. The command-line runner is available through `python3 run.py --help`.
