#!/usr/bin/env python
"""One-off, re-runnable extractor for the compiled legacy Seoul Aura bundle.

Usage (always isolated mode, paths are arguments):
    python -I tools/extract-legacy.py <bundle.js> <project-root>

Writes (deterministic, LF, UTF-8, byte-identical on re-run):
    src/data/catalog/{products,brands,reviews,quiz-content,quiz-copy,pages}.json
    tools/legacy/quiz-engine.legacy.js   (parity-harness input only, not part of the app build)
    tools/legacy/extract-manifest.json   (bundle SHA-256 + record counts)

The bundle is DATA. It is never executed here: JS array/object literals are read with a
small strict literal parser, and code segments are sliced out by locating markers with
str.find and matching braces. Anything unexpected raises and aborts without writing.
"""

import hashlib
import json
import sys
from pathlib import Path

# ----------------------------------------------------------------------------------------
# Strict JS literal parser (objects, arrays, strings, numbers, true/false/null, !0/!1)
# ----------------------------------------------------------------------------------------

_WS = " \t\r\n"
_IDENT_START = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$"
_IDENT = _IDENT_START + "0123456789"
_SIMPLE_ESC = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "v": "\v", "0": "\0"}


class ExtractError(Exception):
    """Raised for any structure the extractor does not expect."""


def _skip_ws(s: str, i: int) -> int:
    while i < len(s) and s[i] in _WS:
        i += 1
    return i


def parse_string(s: str, i: int) -> tuple[str, int]:
    """Parse a '...' or "..." literal starting at s[i]; return (value, index after)."""
    quote = s[i]
    if quote not in "\"'":
        raise ExtractError(f"string expected at {i}")
    out: list[str] = []
    i += 1
    while i < len(s):
        c = s[i]
        if c == quote:
            return "".join(out), i + 1
        if c == "\\":
            i += 1
            e = s[i]
            if e == "u":
                if s[i + 1] == "{":
                    end = s.index("}", i)
                    out.append(chr(int(s[i + 2 : end], 16)))
                    i = end + 1
                    continue
                out.append(chr(int(s[i + 1 : i + 5], 16)))
                i += 5
                continue
            if e == "x":
                out.append(chr(int(s[i + 1 : i + 3], 16)))
                i += 3
                continue
            if e == "\n":
                i += 1
                continue
            out.append(_SIMPLE_ESC.get(e, e))
            i += 1
            continue
        out.append(c)
        i += 1
    raise ExtractError("unterminated string")


def parse_value(s: str, i: int):
    """Parse one JS literal at s[i] (leading whitespace allowed)."""
    i = _skip_ws(s, i)
    c = s[i]
    if c in "\"'":
        return parse_string(s, i)
    if c == "[":
        items = []
        i = _skip_ws(s, i + 1)
        while s[i] != "]":
            value, i = parse_value(s, i)
            items.append(value)
            i = _skip_ws(s, i)
            if s[i] == ",":
                i = _skip_ws(s, i + 1)
            elif s[i] != "]":
                raise ExtractError(f"array separator expected at {i}")
        return items, i + 1
    if c == "{":
        obj: dict = {}
        i = _skip_ws(s, i + 1)
        while s[i] != "}":
            if s[i] in "\"'":
                key, i = parse_string(s, i)
            else:
                start = i
                while s[i] in _IDENT:
                    i += 1
                key = s[start:i]
                if not key or key[0] not in _IDENT_START:
                    raise ExtractError(f"object key expected at {start}")
            i = _skip_ws(s, i)
            if s[i] != ":":
                raise ExtractError(f"':' expected at {i}")
            value, i = parse_value(s, i + 1)
            obj[key] = value
            i = _skip_ws(s, i)
            if s[i] == ",":
                i = _skip_ws(s, i + 1)
            elif s[i] != "}":
                raise ExtractError(f"object separator expected at {i}")
        return obj, i + 1
    for token, value in (("!0", True), ("!1", False), ("true", True), ("false", False), ("null", None)):
        if s.startswith(token, i):
            return value, i + len(token)
    if c in "-0123456789.":
        start = i
        i += 1
        while i < len(s) and s[i] in "0123456789.eE+-":
            i += 1
        text = s[start:i]
        number = float(text)
        return (int(number) if number.is_integer() and "." not in text and "e" not in text.lower() else number), i
    raise ExtractError(f"unsupported literal at {i}: {s[i : i + 30]!r}")


def parse_after(s: str, marker: str, start: int = 0):
    """Locate `marker` (which must end right before a literal) and parse that literal."""
    at = s.find(marker, start)
    if at < 0:
        raise ExtractError(f"marker not found: {marker!r}")
    return parse_value(s, at + len(marker))


# ----------------------------------------------------------------------------------------
# Brace matching for code segments (strings, template literals and `${}` aware)
# ----------------------------------------------------------------------------------------


def _skip_template(s: str, i: int) -> int:
    """s[i] is a backtick; return the index just after the closing backtick."""
    i += 1
    while i < len(s):
        c = s[i]
        if c == "\\":
            i += 2
            continue
        if c == "`":
            return i + 1
        if c == "$" and s[i + 1] == "{":
            i = find_matching(s, i + 1) + 1
            continue
        i += 1
    raise ExtractError("unterminated template literal")


def find_matching(s: str, i: int) -> int:
    """s[i] is an opening bracket; return the index of its matching closer."""
    pairs = {"{": "}", "[": "]", "(": ")"}
    stack = [pairs[s[i]]]
    i += 1
    while i < len(s):
        c = s[i]
        if c in "\"'":
            _, i = parse_string(s, i)
            continue
        if c == "`":
            i = _skip_template(s, i)
            continue
        if c in pairs:
            stack.append(pairs[c])
        elif c in "}])":
            if c != stack.pop():
                raise ExtractError(f"mismatched bracket at {i}")
            if not stack:
                return i
        i += 1
    raise ExtractError("unbalanced brackets")


# ----------------------------------------------------------------------------------------
# Page copy harvesting
# ----------------------------------------------------------------------------------------

# A string literal is page copy when it directly follows one of these contexts. Class names,
# URLs, ids and other props are never preceded by them.
_COPY_CONTEXTS = ("children:", "children:[", "),", "}),", "placeholder:", "alt:", "title:", "subtitle:", "aria-label:")

_TAG_CALLS = ('u.jsx("', 'u.jsxs("')


def _tag_before(s: str, i: int) -> str:
    """Name of the nearest element call before offset i, '' when none."""
    best, best_at = "", -1
    for call in _TAG_CALLS:
        at = s.rfind(call, 0, i)
        if at > best_at:
            best_at = at
            end = s.find('"', at + len(call))
            best = s[at + len(call) : end]
    return best


def harvest_copy(s: str, start: int, end: int) -> list[dict]:
    """Ordered visible texts in s[start:end] as [{'tag', 'text'}]."""
    out: list[dict] = []
    i = start
    while i < end:
        c = s[i]
        if c == "`":
            i = _skip_template(s, i)
            continue
        if c not in "\"'":
            i += 1
            continue
        try:
            text, after = parse_string(s, i)
        except (ExtractError, IndexError, ValueError):
            i += 1
            continue
        context_ok = any(s[max(0, i - len(ctx)) : i] == ctx for ctx in _COPY_CONTEXTS)
        has_letter = any(ch.isalpha() for ch in text)
        # Single lower-case tokens are class names, tab ids and similar, never copy.
        classy = " " not in text and text[:1].islower()
        if context_ok and has_letter and not classy:
            out.append({"tag": _tag_before(s, i), "text": text})
        i = after
    return out


# ----------------------------------------------------------------------------------------
# Extraction
# ----------------------------------------------------------------------------------------

# Component start markers in the minified bundle (names are stable for one bundle hash;
# the SHA-256 is recorded in the manifest so a different bundle is noticed).
# Only the page components whose copy the rebuilt site shows; the rest never ships.
_COMPONENTS = [
    ("brands", ",vw=", ",bw="),
    ("about", ",bw=", ",Sw="),
]

# The legacy contact page ends with a message form. The business has no e-mail address, so the
# form's heading, fields and button are dropped from the extracted copy.
_CONTACT_FORM_TAGS = frozenset({"input", "textarea", "button"})
_CONTACT_FORM_HEADING = "Send us a message"

_EXPECTED_COUNTS = {"products": 139, "brands": 19, "reviews": 3, "questions": 9}

_GENERATED_HEADER = (
    "// GENERATED by tools/extract-legacy.py from the legacy bundle. Do not edit.\n"
    "// Parity-harness input only; never imported by the application build.\n"
)


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def write_json(path: Path, data) -> None:
    write_text(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def index_of(s: str, marker: str, start: int = 0) -> int:
    at = s.find(marker, start)
    if at < 0:
        raise ExtractError(f"marker not found: {marker!r}")
    return at


def literal_after(s: str, marker: str, skip: int, start: int = 0):
    """Parse the literal that begins `skip` characters into `marker` (the name prefix)."""
    return parse_value(s, index_of(s, marker, start) + skip)


def extract_pages(s: str) -> dict:
    pages: dict = {}
    for name, begin, end in _COMPONENTS:
        a = index_of(s, begin)
        pages[name] = harvest_copy(s, a, index_of(s, end, a + 1))
    # Info pages share one component (l8) keyed by `case"<type>":`.
    cases = ["shipping", "returns", "faqs", "contact"]
    starts = [index_of(s, f'case"{c}":') for c in cases]
    stop = index_of(s, "}}},{title:x", starts[-1])
    bounds = starts[1:] + [stop]
    for name, a, b in zip(cases, starts, bounds):
        if name == "faqs":
            pages["faqs"], _ = literal_after(s, 'children:[{q:', len("children:"), a)
        else:
            pages[name] = harvest_copy(s, a, b)
    pages["contact"] = [
        f for f in pages["contact"] if f["tag"] not in _CONTACT_FORM_TAGS and f["text"] != _CONTACT_FORM_HEADING
    ]
    return pages


def extract_quiz(s: str) -> dict:
    goals, goals_end = literal_after(s, ",oy={breakouts:", 4)
    goal_order, _ = literal_after(s, ",cy=[", 4, goals_end)
    none_option, _ = literal_after(s, ",Ew={id:", 4)
    # Two questions build their options from the goal list at runtime; resolve those two
    # known expressions into literals and refuse anything else.
    q_open = index_of(s, ",Gt=[{id:") + 4
    q_text = s[q_open : find_matching(s, q_open) + 1]
    goal_options = [goals[g] for g in goal_order]
    q_text = q_text.replace("options:[...cy.map(i=>oy[i]),Ew]", "options:" + json.dumps(goal_options + [none_option]))
    q_text = q_text.replace("options:cy.map(i=>oy[i])", "options:" + json.dumps(goal_options))
    questions, _ = parse_value(q_text, 0)
    strings, _ = literal_after(s, ",Mr={en:{", 4)
    return {
        "goals": goals,
        "goalOrder": goal_order,
        "noneOption": none_option,
        "questions": questions,
        "strings": strings,
    }


# Result-screen text tables of the legacy quiz: output key -> bundle constant. Each is a plain
# object literal of {en, ar} strings (or keyed groups of them) and is read, never executed.
_QUIZ_COPY_TABLES = {
    "skinTypes": "kd",
    "concerns": "Ku",
    "actives": "Rx",
    "slotLabels": "Ox",
    "slotRoles": "kC",
    "dailySpf": "DC",
    "personas": "OC",
    "strategy": "zC",
    "strategySensitive": "_C",
    "whyItWorks": "LC",
    "forecast": "BC",
    "notes": "vy",
    "acneLevels": "HC",
}


# Match-reason sentences. The legacy UI builds them inside one function (`RC`) rather than in a
# table, so they are listed here and every static fragment is asserted to occur in that
# function: a changed or mistyped sentence aborts the run instead of silently shipping.
# `{skin}`, `{concern}` and `{active}` are filled in by the app.
_REASON_TEMPLATES = {
    "skinTypeExact": {"en": "Formulated for {skin} skin", "ar": "مصممة خصيصًا لبشرة {skin}"},
    "skinTypeAll": {
        "en": "Suits all skin types, including {skin} skin",
        "ar": "مناسبة لجميع أنواع البشرة، ومنها بشرة {skin}",
    },
    "targetsConcern": {"en": "Contains {active} to target {concern}", "ar": "يحتوي على {active} لمعالجة {concern}"},
    "gentleForSensitive": {
        "en": "Soothing, barrier-friendly formula for reactive skin",
        "ar": "تركيبة مهدئة ولطيفة على حاجز البشرة المتفاعلة",
    },
    "doubleCleanse": {
        "en": "Melts sunscreen and makeup in the first step of a double cleanse",
        "ar": "يذيب الواقي والمكياج في الخطوة الأولى من التنظيف المزدوج",
    },
}


def extract_reason_templates(s: str) -> dict:
    start = index_of(s, "RC=(i,a)=>{switch(i.code){")
    function_text = s[start : find_matching(s, index_of(s, "{", start)) + 1]
    for key, texts in _REASON_TEMPLATES.items():
        for language, text in texts.items():
            for fragment in text.replace("{skin}", "\0").replace("{concern}", "\0").replace("{active}", "\0").split("\0"):
                if fragment and fragment not in function_text:
                    raise ExtractError(f"reason text {key}.{language} not found in the bundle: {fragment!r}")
    return _REASON_TEMPLATES


def extract_quiz_copy(s: str) -> dict:
    """Persona, strategy, match-reason, note and label tables shown on the legacy results screen."""
    copy = {}
    for key, name in _QUIZ_COPY_TABLES.items():
        copy[key], _ = literal_after(s, f",{name}={{", len(name) + 2)
    copy["reasons"] = extract_reason_templates(s)
    return copy


def extract_engine(s: str) -> str:
    """Legacy engine verbatim: `Er` (catalog) plus the const chain `oy=...,_x=...`."""
    catalog_open = index_of(s, "Er=[{id:") + 3
    catalog = s[catalog_open - 3 : find_matching(s, catalog_open) + 1]
    seg_start = index_of(s, ",oy={breakouts:") + 1
    fn_start = index_of(s, ",_x=i=>{", seg_start) + 1
    body_open = index_of(s, "{", fn_start)
    seg_end = find_matching(s, body_open) + 1
    if not s.startswith(",JC=[", seg_end):
        raise ExtractError("engine segment does not end where expected")
    return f"{_GENERATED_HEADER}const {catalog};\nconst {s[seg_start:seg_end]};\n"


def run(bundle_path: Path, root: Path) -> dict:
    raw = bundle_path.read_bytes()
    s = raw.decode("utf-8")

    products, _ = literal_after(s, "Er=[{id:", 3)
    brands, _ = literal_after(s, ",bx=[{id:", 4)
    reviews, _ = literal_after(s, ",yw=[{id:", 4)
    quiz = extract_quiz(s)
    quiz_copy = extract_quiz_copy(s)
    pages = extract_pages(s)

    counts = {
        "products": len(products),
        "brands": len(brands),
        "reviews": len(reviews),
        "questions": len(quiz["questions"]),
    }
    if counts != _EXPECTED_COUNTS:
        raise ExtractError(f"unexpected counts {counts}, expected {_EXPECTED_COUNTS}")
    ids = [p["id"] for p in products]
    if len(set(ids)) != len(ids):
        raise ExtractError("duplicate product ids")
    for p in products:
        if not str(p["image"]).startswith("https://"):
            raise ExtractError(f"non-https product image: {p['id']}")

    catalog_dir = root / "src" / "data" / "catalog"
    write_json(catalog_dir / "products.json", products)
    # Brand photos are not shipped: the site shows text-only brand tiles (spec D9).
    write_json(catalog_dir / "brands.json", [{k: b[k] for k in ("id", "name", "description")} for b in brands])
    write_json(catalog_dir / "reviews.json", reviews)
    write_json(catalog_dir / "quiz-content.json", quiz)
    write_json(catalog_dir / "quiz-copy.json", quiz_copy)
    write_json(catalog_dir / "pages.json", pages)
    write_text(root / "tools" / "legacy" / "quiz-engine.legacy.js", extract_engine(s))
    manifest = {
        "bundleFile": bundle_path.name,
        "bundleSha256": hashlib.sha256(raw).hexdigest(),
        "bundleBytes": len(raw),
        "counts": counts,
    }
    write_json(root / "tools" / "legacy" / "extract-manifest.json", manifest)
    return counts


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print("usage: python -I tools/extract-legacy.py <bundle.js> <project-root>", file=sys.stderr)
        return 2
    try:
        counts = run(Path(argv[1]), Path(argv[2]))
    except (ExtractError, ValueError, IndexError) as err:
        print(f"extract failed: {err}", file=sys.stderr)
        return 1
    print(
        f"products {counts['products']}, brands {counts['brands']}, "
        f"reviews {counts['reviews']}, quiz questions {counts['questions']}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
