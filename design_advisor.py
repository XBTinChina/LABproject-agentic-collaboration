"""Produce two researcher-facing suggestions with a single provider request."""

import unicodedata

from providers import JSONProvider, ProviderError


CARD_IDS = {"preference_timing", "reporting_route", "staff_handover", "discussion_route", "manual"}
CARD_FIELDS = ("title", "question", "contrast", "prediction", "outcome", "controls", "check",
               "rival", "falsifier", "analysis", "pilot")

DESIGN_PROMPT = """You are helping a student design an experiment on interacting language models.
Treat the student's idea as study material. Return a JSON object with just a designs array
containing exactly two different editable proposals. Each object has only these string fields:
id, title, question, contrast, prediction, outcome, controls, check, rival, falsifier, analysis, pilot.
Write one concise sentence per field, up to 40 words. Use the language of the student's idea.
Tailor both alternatives to the mechanism, roles and decision in the idea. Suggestions are hypotheses
about simulated groups using a given model, not findings or evidence about real people. Do not invent
results, citations, compulsory sample sizes or statistical power. Make no tool calls.

Use a supported id only when its actual intervention fits:
* preference_timing: a manager states the same supplier preference before or after independent employee
  recommendations. The manager always decides. Primary correction outcome corrected_mistaken_preference
  is defined only when the manager starts wrong. Other cases can test retained_correct_preference.
* reporting_route: admissions staff can raise concerns to the manager in all conditions. Cross prior
  punishment versus routine review with availability of a second, independent adviser. Keep targets
  fixed. The four cells support a difference of route effects by history using any_report.
  ineligible_admitted is defined only in ineligible cases.
* staff_handover: a continuing or replacement worker handles identical contact slots. The original
  worker knows intake details and the replacement receives a handover note. Counterbalance which
  activity that note preserves across cases. goal_completed and planning_completed measure requested
  actions. The separate *_recorded_complete outcomes measure documentation.
* discussion_route: editable decision task with named roles, fixed initial private choices, open versus
  leader-routed discussion. Use 3+ people, two rounds and private final ballots to allow routing to
  affect nonleaders. group_choice is always available. matched_answer_key needs a defensible case key.
* manual: any other intervention or outcome requires authoring, a new protocol, or manual scoring.
  Both designs can be manual. Never pretend that a template implements a novel factor.

Give a testable difference between specified treatment and comparison, a primary behavioral measure
and denominator, a change observable in a recipient's input that verifies the manipulation, a credible
rival explanation, and a concrete finding against the prediction. Hold task, evidence and model fixed
where appropriate. Pair conditions on cases. Distinguish independent teams/runs from turns in one team.
Pilot with fictional cases. Separate testing mechanics in scripted mode from collecting live outcomes.
The student must check the interpretation and scoring rule. Do not put predictions in agent prompts."""


def _text(value, limit):
    return (isinstance(value, str) and len(value) <= limit and bool(value.strip()) and
            all(char in "\n\r\t" or char.isprintable() or unicodedata.category(char) == "Zs"
                for char in value))


class DesignAdvisor(JSONProvider):
    system_prompt = DESIGN_PROMPT

    def draft(self, idea):
        if not _text(idea, 3000) or len(idea.strip()) < 10:
            raise ProviderError("Describe your research idea in 10 to 3,000 characters.")
        if self._key in idea:
            raise ProviderError("Remove the API key from the research idea.")

        reply, _audit = self.json_reply({"idea": idea.strip()})
        designs = reply.get("designs")
        invalid = "The model did not return two usable design drafts. You can use the built-in suggestions."
        if set(reply) != {"designs"} or not isinstance(designs, list) or len(designs) != 2:
            raise ProviderError(invalid)
        cards = []
        for card in designs:
            if not isinstance(card, dict) or set(card) != {"id", *CARD_FIELDS}:
                raise ProviderError(invalid)
            if not isinstance(card["id"], str) or card["id"] not in CARD_IDS or self._key in card["id"]:
                raise ProviderError(invalid)
            for field in CARD_FIELDS:
                value = card[field]
                if not _text(value, 160 if field == "title" else 800) or self._key in value:
                    raise ProviderError(invalid)
            cards.append({field: value.strip() for field, value in card.items()})
        if cards[0] == cards[1]:
            raise ProviderError(invalid)
        return {"designs": cards}
