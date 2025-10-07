from __future__ import annotations

from typing import List

INTENT_COMPARE = "COMPARE"


def _format_currency(amount: int | float | None) -> str:
    if amount is None:
        return "N/A"
    try:
        return f"${int(amount)}"
    except (TypeError, ValueError):
        return str(amount)


def _build_bullets(matches: List[dict]) -> List[str]:
    bullets = []
    for match in matches:
        fields = match.get("key_fields", {})
        bullet = (
            f"- {match['card_name']}: annual fee {_format_currency(fields.get('annual_fee'))}, "
            f"intro APR {fields.get('intro_apr', 'N/A')}, bonus {fields.get('intro_bonus', 'N/A')}, "
            f"rewards {fields.get('rewards', 'N/A')}."
        )
        bullets.append(bullet)
    return bullets


def _build_summary(intent: str, query: str, matches: List[dict]) -> List[str]:
    if not matches:
        return [
            f"I couldn't find a clear match for \"{query}\".",
            "Try refining the request or checking back after updating the knowledge base.",
        ]

    if intent == INTENT_COMPARE and len(matches) >= 2:
        first, second = matches[0], matches[1]
        summary = [
            f"You asked to compare {first['card_name']} and {second['card_name']}.",
            f"{first['card_name']} leans toward {first['key_fields'].get('rewards', '').lower() or 'broad rewards'}, while {second['card_name']} highlights {second['key_fields'].get('rewards', '').lower() or 'different perks'}.",
        ]
        if first["key_fields"].get("annual_fee") != second["key_fields"].get("annual_fee"):
            summary.append(
                f"Annual fees: {_format_currency(first['key_fields'].get('annual_fee'))} for {first['card_name']} vs {_format_currency(second['key_fields'].get('annual_fee'))} for {second['card_name']}."
            )
        summary.append("See the comparison table below for a quick side-by-side view.")
        return summary[:4]

    top = matches[0]
    second = matches[1] if len(matches) > 1 else None
    summary = [
        f"Top match: {top['card_name']} covers {top['key_fields'].get('rewards', '').lower() or 'solid everyday rewards'} with an annual fee of {_format_currency(top['key_fields'].get('annual_fee'))}.",
    ]
    if second:
        summary.append(
            f"Also worth a look: {second['card_name']} for {second['key_fields'].get('rewards', '').lower() or 'complementary benefits'}."
        )
    summary.append("Card terms change, so confirm details with the issuer before applying.")
    return summary[:4]


def compose_answer(intent: str, query: str, matches: List[dict]) -> str:
    summary_lines = _build_summary(intent, query, matches)
    bullets = _build_bullets(matches[:3])

    parts: List[str] = []
    parts.extend(summary_lines)

    if intent == INTENT_COMPARE and len(matches) >= 2:
        parts.append("")
        parts.append("[[COMPARE_TABLE]]")

    if bullets:
        parts.append("")
        parts.extend(bullets)

    sources_line = (
        "Sources: "
        + "; ".join(f"{match['card_name']} ({match['id']})" for match in matches)
        if matches
        else "Sources: None available"
    )
    parts.append("")
    parts.append(sources_line)
    parts.append("Disclaimer: Dummy data for demo; verify with issuer.")

    return "\n".join(parts)
