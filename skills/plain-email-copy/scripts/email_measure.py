#!/usr/bin/env python3
"""email_measure.py: count what makes an email easy or hard to read.

Usage:
  python3 email_measure.py <file-or-folder> [...]            table of every email
  python3 email_measure.py <files> --json out.json            also save every number
  python3 email_measure.py <files> --check targets.json       PASS / FAIL against targets
  python3 email_measure.py --selftest                         prove the counter works

Options:
  --sender NAME   the sender's first name, so a subject that opens "NAME here" fails
  --reader NAME   the reader's first name as it appears in test drafts; a merge tag
                  such as {first name} or {{first_name}} is always read as the reader

One email per .txt file. Optional header, then a line with only ---:
  SUBJECT: ...
  PREHEADER: ...
  FROM: ...
  (any 4th line, for example SENT: or TRIGGER:)
  ---
  Body paragraphs, separated by one blank line.
  [[LINK: anchor words]]   a link (the words stay in the sentence)
  [[BUTTON: text]]         a button
  [[IMAGE: what it shows]] an image (left out of the reading numbers)
  **bold**  __underline__  _italic_   counted as emphasis, then removed
A file with no header is read as body only.

Reading grade is the Flesch-Kincaid grade. Syllables come from a rule-based
counter (no dictionary, standard library only), so treat a grade as +/- 1. The same counter
runs on every email, so a DIFFERENCE between two emails is more reliable than
either number alone. Run --selftest to see the counter's accuracy.
"""
import json
import re
import statistics
import sys
from pathlib import Path

# ---------------------------------------------------------------- syllables

SYL_EXCEPT = {
    "create": 2, "created": 3, "creates": 2, "creating": 3, "creator": 3, "creators": 3,
    "idea": 3, "ideas": 3, "area": 3, "areas": 3, "real": 1, "really": 2,
    "every": 2, "everything": 3, "everybody": 4, "anyone": 3, "anything": 3, "anyway": 3,
    "business": 2, "businesses": 3, "actually": 4, "usually": 4, "finally": 3,
    "quiet": 2, "science": 2, "experience": 4, "experiences": 5, "video": 3, "videos": 3,
    "radio": 3, "via": 2, "awesome": 2, "people": 2, "being": 2,
    "naturally": 4, "genuinely": 4, "obviously": 4, "serious": 3, "seriously": 4,
    "previous": 3, "various": 3, "curious": 3, "easier": 3, "easiest": 3, "theory": 3,
    "react": 2, "reopen": 3, "reinstall": 3, "poem": 2, "lion": 2, "diet": 2,
    "fuel": 2, "cruel": 2, "science": 2, "client": 2, "clients": 2, "quiet": 2,
    "username": 3, "homepage": 2, "lifetime": 2, "timeline": 2, "someone": 2,
    "whatever": 3, "however": 3, "forever": 3, "interested": 3, "interesting": 3,
    "evening": 2, "different": 3, "family": 3, "camera": 3, "general": 3, "several": 3,
    "favorite": 3, "chocolate": 2, "average": 3, "temperature": 4, "comfortable": 4,
    "vegetable": 4, "restaurant": 3, "basically": 4, "literally": 4, "especially": 4,
}
SILENT_E_MORPHEME = re.compile(r"(?<=[^aeiouy])e(?=(?:ly|ful|fully|less|ment|ments|ness|thing|things|times|where|body|line|lines|way|ways)$)")


def syllables(token: str) -> int:
    raw = token.lower()
    if re.search(r"\d", raw) and not re.search(r"[a-z]{3,}", raw):
        digits = re.sub(r"\D", "", raw)
        return 1 if len(digits) <= 2 else 2
    w = re.sub(r"[^a-z]", "", raw)
    if not w:
        return 0
    if w in SYL_EXCEPT:
        return SYL_EXCEPT[w]
    if len(w) <= 3:
        return 1
    ing_after_vowel = bool(re.search(r"[aeiouy]ing$", w))
    w = SILENT_E_MORPHEME.sub("", w)
    # silent endings: -e, -es, -ed (keep -le / -les after a consonant, keep -ted / -ded)
    if re.search(r"[^aeiouy]le$", w) and not re.search(r"[aeiouy]le$", w):
        pass  # simple, people, table: the -le is a syllable
    elif re.search(r"[^aeiouy]les$", w) and not re.search(r"[aeiouy]les$", w):
        pass  # tables, bubbles
    elif w.endswith("es") and len(w) > 4 and w[-3] not in "aeiouysxzcgh":
        w = w[:-2]  # makes, times, sites
    elif w.endswith("ed") and len(w) > 4 and w[-3] not in "aeiouytd":
        w = w[:-2]  # watched, helped, signed
    elif w.endswith("e") and not w.endswith(("ee", "ye", "ie", "oe")) and len(w) > 3:
        w = w[:-1]  # make, time, while
    if w.startswith("y"):
        w = w[1:]
    groups = re.findall(r"[aeiouy]+", w)
    n = len(groups)
    if ing_after_vowel:
        n += 1  # doing, going, seeing, saying
    return max(1, n)


# ---------------------------------------------------------------- parsing

LINK = re.compile(r"\[\[LINK:\s*(.*?)\]\]", re.S)
BUTTON = re.compile(r"\[\[BUTTON:\s*(.*?)\]\]", re.S)
IMAGE = re.compile(r"\[\[IMAGE:\s*(.*?)\]\]", re.S)
EMPH = re.compile(r"\*\*(.+?)\*\*|__(.+?)__|(?<![A-Za-z0-9_])_(?!_)(.+?)(?<!_)_(?![A-Za-z0-9_])", re.S)
WORD = re.compile(r"[A-Za-z0-9$]+(?:[.'’,\-][A-Za-z0-9]+)*%?")
ABBREV = ["P.P.S.", "P.S.", "e.g.", "i.e.", "etc.", "Mr.", "Mrs.", "Ms.", "Dr.", "St.", "vs.", "U.S.", "a.m.", "p.m.", "No."]
SENT_SPLIT = re.compile(r"(?<=[.!?…])[\"'”’)\]]*\s+(?=[\"'“‘(\[]*[A-Z0-9>$])")
YOU = {"you", "your", "you're", "yours", "yourself", "yourselves", "you'll", "you've", "you'd", "you’re", "you’ll", "you’ve", "you’d", "y'all"}
WE = {"we", "our", "us", "we're", "we've", "we'll", "we'd", "ours", "ourselves", "we’re", "we’ve", "we’ll", "we’d"}
ME = {"i", "my", "me", "i'm", "i've", "i'll", "i'd", "mine", "myself", "i’m", "i’ve", "i’ll", "i’d"}
CONTRACTION = re.compile(r"(?i)\b\w+(?:n['’]t|['’]re|['’]ve|['’]ll|['’]m|['’]d)\b|\b(?:it|that|here|there|what|who|he|she|let|where|how)['’]s\b")
EMOJI = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF]")


def parse(path: Path) -> dict:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    head = {}
    body = text
    if text.lstrip().upper().startswith("SUBJECT:"):
        lines = text.strip("\n").split("\n")
        for i, line in enumerate(lines):
            if line.strip() == "---":
                body = "\n".join(lines[i + 1:])
                break
            if ":" in line:
                k, v = line.split(":", 1)
                head[k.strip().upper()] = v.strip()
    return {"file": path.name, "head": head, "body": body.strip()}


def split_sentences(block: str) -> list:
    protected = block
    for i, ab in enumerate(ABBREV):
        protected = protected.replace(ab, f"\x00{i}\x00")
    protected = re.sub(r"(\d)\.(\d)", lambda m: m.group(1) + "\x01" + m.group(2), protected)
    parts = [p for p in SENT_SPLIT.split(protected) if p.strip()]
    out = []
    for p in parts:
        for i, ab in enumerate(ABBREV):
            p = p.replace(f"\x00{i}\x00", ab)
        out.append(p.replace("\x01", ".").strip())
    return out


# Set from --sender / --reader. With no --sender, any subject that opens "<Name> here",
# "<Name> from" or "From <Name>" counts as opening with the sender.
SENDER = None
READER = None
MERGE_TAG = re.compile(r"(?i)\{\{?\s*first[ _]?name\s*\}?\}")


def sender_first(subject: str) -> bool:
    if SENDER:
        n = re.escape(SENDER)
        return bool(re.match(rf"(?i)\s*({n}\s+here|{n}\s+from|from\s+{n})\b", subject))
    return bool(re.match(r"\s*([A-Z][a-z]+\s+here\b|[A-Z][a-z]+\s+from\s|[Ff]rom\s+[A-Z][a-z]+\b)", subject))


def reader_named(subject: str) -> bool:
    if MERGE_TAG.search(subject):
        return True
    if READER:
        n = re.escape(READER)
        return bool(re.search(rf"\b{n}\b", subject)) and not sender_first(subject)
    return False


BARE_URL = re.compile(r"(?<!\[\[LINK: )(?<![\w/])(https?://[^\s<>\]\)]+)")
URLISH = re.compile(r"^(https?://|www\.)\S+$")


def measure(email: dict) -> dict:
    body = email["body"]
    # A bare web address is a link the reader sees as text. Count it as a link, keep it out
    # of the words: one long URL otherwise reads as a 30-word sentence.
    # any other marker, such as [[DIVIDER]], carries no words
    body = re.sub(r"\[\[(?!LINK:|BUTTON:|IMAGE:|btn:)[A-Z][A-Z _-]*(?::[^\]]*)?\]\]", "", body)
    # sendFounderEmail's own button markup: [[btn:Label|https://...]]
    body = re.sub(r"\[\[btn:([^|\]]+)\|[^\]]+\]\]", lambda m: f"[[BUTTON: {m.group(1).strip()}]]", body)
    body = BARE_URL.sub(lambda m: f"[[LINK: {m.group(1).rstrip('.,;:')}]]", body)
    blocks = [b.strip() for b in re.split(r"\n\s*\n", body) if b.strip()]
    links = [m.strip() for m in LINK.findall(body)]
    buttons = [m.strip() for m in BUTTON.findall(body)]
    images = IMAGE.findall(body)
    emphasis = sum(1 for _ in EMPH.finditer(body))

    prose_sentences = []   # lists of words
    para_sentence_counts = []
    para_word_counts = []
    short_lines = 0
    all_text = []
    for b in blocks:
        b_clean = IMAGE.sub("", b)
        only_button = BUTTON.sub("", b_clean).strip() == "" and BUTTON.search(b_clean) is not None
        if only_button or not b_clean.strip():
            continue
        b_clean = BUTTON.sub(lambda m: m.group(1), b_clean)
        b_clean = LINK.sub(lambda m: "" if URLISH.match(m.group(1).strip()) else m.group(1), b_clean)
        b_clean = EMPH.sub(lambda m: next(g for g in m.groups() if g is not None), b_clean)
        lines = [ln.strip() for ln in b_clean.split("\n") if ln.strip()]
        sentences = []
        if all(ln.startswith(("- ", "* ", "• ")) for ln in lines):
            sentences = [x for ln in lines for x in split_sentences(ln[2:].strip())]  # a long bullet can hold several sentences
        else:
            sentences = split_sentences(" ".join(lines))
        words_in_block = WORD.findall(" ".join(sentences))
        if len(words_in_block) <= 3 and not re.search(r"[.!?]$", " ".join(sentences).strip()):
            short_lines += 1  # sign-off, name, label
            all_text.append(" ".join(sentences))
            continue
        para_sentence_counts.append(len(sentences))
        para_word_counts.append(len(words_in_block))
        for s in sentences:
            ws = WORD.findall(s)
            if ws:
                prose_sentences.append((s, ws))
        all_text.append(" ".join(sentences))

    words = [w for _, ws in prose_sentences for w in ws]
    nw = len(words)
    ns = len(prose_sentences)
    sl = [len(ws) for _, ws in prose_sentences]
    syl = [syllables(w) for w in words]
    nsyl = sum(syl)
    long_words = sum(1 for s in syl if s >= 3)
    lower = [w.lower().replace("’", "'") for w in words]
    you = sum(1 for w in lower if w in YOU)
    we = sum(1 for w in lower if w in WE)
    me = sum(1 for w in lower if w in ME)
    prose = " ".join(s for s, _ in prose_sentences)
    # Reading grade misses jargon made of short words (DNS, CRM, API). Count it on its own.
    acronyms = [w for w in words if re.fullmatch(r"[A-Z]{2,6}s?", w) and w not in ("OK", "TV")]
    brands = [w for w in words if re.fullmatch(r"[a-z]*[A-Z][a-z]+[A-Z][A-Za-z]*|i[A-Z][A-Za-z]+", w)]
    questions = sum(1 for s, _ in prose_sentences if s.rstrip("\"'”’)").endswith("?"))
    contractions = len(CONTRACTION.findall(prose))
    em = body.count("—") + body.count("&mdash;") + body.count("\\u2014")
    # anti-ai-slop-copy: a one-name sign-off like "— Sam" is correct typography, not prose
    em -= len(re.findall(r"(?m)^\s*(?:—|&mdash;)\s*\S+(?:\s+\S+){0,2}\s*$", body))
    spaced_hyphen = prose.count(" - ")
    ellipsis = prose.count("…") + prose.count("...")
    bangs = prose.count("!")
    head = email["head"]
    subject = head.get("SUBJECT", "")
    pre = head.get("PREHEADER", "")
    wps = nw / ns if ns else 0
    spw = nsyl / nw if nw else 0
    fk = 0.39 * wps + 11.8 * spw - 15.59 if ns else 0
    fre = 206.835 - 1.015 * wps - 84.6 * spw if ns else 0
    fog = 0.4 * (wps + 100 * long_words / nw) if nw else 0

    def norm_anchor(a):
        a = re.sub(r"(?i)\b(right now|now|today|here)\b", "", a)
        a = re.sub(r"[^a-z0-9 ]", "", a.lower())
        return re.sub(r"\s+", " ", a).strip()

    anchors = links + buttons
    distinct_actions = sorted({norm_anchor(a) for a in anchors if norm_anchor(a)})
    return {
        "file": email["file"],
        "subject": subject,
        "subject_chars": len(subject),
        "subject_words": len(WORD.findall(subject)),
        "subject_is_question": subject.strip().endswith("?"),
        "subject_has_reader_name": reader_named(subject),
        "subject_starts_with_sender": sender_first(subject),
        "subject_emoji": len(EMOJI.findall(subject)),
        "subject_em_dash": subject.count("—"),
        "preheader": pre,
        "preheader_chars": 0 if pre.lower() in ("", "none") else len(pre),
        "words": nw,
        "sentences": ns,
        "paragraphs": len(para_sentence_counts),
        "short_lines": short_lines,
        "words_per_sentence": round(wps, 1),
        "median_sentence": statistics.median(sl) if sl else 0,
        "longest_sentence": max(sl) if sl else 0,
        "pct_sentences_over_20": round(100 * sum(1 for x in sl if x > 20) / ns, 1) if ns else 0,
        "sentences_per_paragraph": round(statistics.mean(para_sentence_counts), 2) if para_sentence_counts else 0,
        "max_sentences_in_paragraph": max(para_sentence_counts) if para_sentence_counts else 0,
        "words_per_paragraph": round(statistics.mean(para_word_counts), 1) if para_word_counts else 0,
        "max_words_in_paragraph": max(para_word_counts) if para_word_counts else 0,
        "syllables_per_word": round(spw, 3),
        "pct_long_words": round(100 * long_words / nw, 1) if nw else 0,
        "fk_grade": round(fk, 1),
        "reading_ease": round(fre, 1),
        "fog": round(fog, 1),
        "you_per_100": round(100 * you / nw, 1) if nw else 0,
        "we_per_100": round(100 * we / nw, 1) if nw else 0,
        "i_per_100": round(100 * me / nw, 1) if nw else 0,
        "you_to_us_ratio": round(you / (we + me), 2) if (we + me) else None,
        "questions": questions,
        "acronyms_per_100": round(100 * len(acronyms) / nw, 1) if nw else 0,
        "acronyms": sorted(set(acronyms)),
        "brand_words_per_100": round(100 * len(brands) / nw, 1) if nw else 0,
        "contractions_per_100": round(100 * contractions / nw, 1) if nw else 0,
        "links": len(links),
        "buttons": len(buttons),
        "images": len(images),
        "distinct_actions": len(distinct_actions),
        "action_anchors": anchors,
        "emphasis_spans": emphasis,
        "em_dash": em,
        "em_dash_per_500": round(em / (nw / 500), 2) if nw else 0,
        "spaced_hyphen": spaced_hyphen,
        "ellipsis": ellipsis,
        "exclamations": bangs,
        "has_ps": bool(re.search(r"\bP\.S\.", body)),
    }


# ---------------------------------------------------------------- output

COLS = [
    ("file", 28), ("words", 5), ("fk_grade", 5), ("words_per_sentence", 5), ("longest_sentence", 4),
    ("sentences_per_paragraph", 5), ("max_sentences_in_paragraph", 4), ("pct_long_words", 5),
    ("you_to_us_ratio", 5), ("questions", 3), ("acronyms_per_100", 5), ("distinct_actions", 3), ("links", 3), ("em_dash_per_500", 5),
]
SHORT = {
    "file": "email", "words": "words", "fk_grade": "grade", "words_per_sentence": "w/sen",
    "longest_sentence": "max", "sentences_per_paragraph": "s/par", "max_sentences_in_paragraph": "maxP",
    "pct_long_words": "long%", "you_to_us_ratio": "you:we", "questions": "?", "distinct_actions": "act",
    "links": "lnk", "em_dash_per_500": "dash", "acronyms_per_100": "acro",
}


def table(rows):
    head = " ".join(SHORT[k].rjust(w) if k != "file" else SHORT[k].ljust(w) for k, w in COLS)
    print(head)
    for r in rows:
        cells = []
        for k, w in COLS:
            v = r.get(k)
            v = "-" if v is None else v
            cells.append(str(v)[:w].ljust(w) if k == "file" else str(v).rjust(w))
        print(" ".join(cells))


def check(rows, targets):
    failures = 0
    for r in rows:
        print(f"\n{r['file']}")
        for key, rule in targets.items():
            if key.startswith("_"):
                continue
            v = r.get(key)
            if v is None:
                print(f"  ?    {key}: no value")
                continue
            ok = True
            if "max" in rule and v > rule["max"]:
                ok = False
            if "min" in rule and v < rule["min"]:
                ok = False
            if "equals" in rule and v != rule["equals"]:
                ok = False
            bound = ", ".join(f"{k} {rule[k]}" for k in ("min", "max", "equals") if k in rule)
            mark = "PASS" if ok else "FAIL"
            failures += 0 if ok else 1
            why = f"  ({rule['why']})" if not ok and rule.get("why") else ""
            print(f"  {mark} {key} = {v}  [{bound}]{why}")
    return failures


# ---------------------------------------------------------------- self test

LABELED = {
    # word: syllables (CMU-style counts)
    "the": 1, "cat": 1, "training": 2, "watch": 1, "watched": 1, "started": 2, "needed": 2,
    "people": 2, "simple": 2, "table": 2, "tables": 2, "make": 1, "makes": 1, "time": 1,
    "times": 1, "sometimes": 2, "something": 2, "someone": 2, "while": 1, "sales": 1,
    "doing": 2, "going": 2, "being": 2, "seeing": 2, "saying": 2, "using": 2, "making": 2,
    "funnel": 2, "funnels": 2, "software": 2, "platform": 2, "business": 2, "frustrated": 3,
    "everything": 3, "beautiful": 3, "automate": 3, "automation": 4, "account": 2,
    "overwhelmed": 3, "overwhelming": 4, "confused": 2, "excited": 3, "nervous": 2,
    "honest": 2, "success": 2, "succeed": 2, "secret": 2, "speed": 1, "minutes": 2,
    "minute": 2, "hours": 1, "hour": 1, "roadmap": 2, "confidence": 3, "experience": 4,
    "message": 2, "messages": 3, "clickfunnels": 3,
    "phone": 1, "number": 2, "setup": 2, "connected": 3,
    "domain": 2, "professional": 4, "leads": 1, "email": 2, "emails": 2, "completely": 3,
    "lovely": 2, "management": 3, "careful": 2, "yesterday": 3, "your": 1, "you're": 1,
    "really": 2, "idea": 3, "create": 2, "awesome": 2, "video": 3, "anyone": 3, "every": 2,
    "quick": 1, "start": 1, "follow": 2, "along": 2, "instructions": 3, "understand": 3,
    "technology": 4, "action": 2, "redirect": 3, "member": 2, "officially": 4,
    "welcome": 2, "generated": 4, "billion": 2, "impact": 2, "ripple": 2, "effect": 2,
    "probably": 3, "little": 2, "pattern": 2, "thousands": 2, "promise": 2, "coach": 1,
    "available": 4, "whatever": 3, "deal": 1, "help": 1, "button": 2, "inside": 2,
}


# Held-out words: never used to tune the counter or its exception list. This is the
# honest accuracy number. LABELED above overlaps the exception list, so it overstates.
HELD_OUT = {
    "check": 1, "chance": 1, "already": 3, "ahead": 2, "pushy": 2, "founder": 2, "built": 1,
    "ground": 1, "learned": 1, "running": 2, "clicking": 2, "around": 2, "frustrating": 3,
    "eventually": 5, "giving": 2, "savvy": 2, "computers": 3, "complicated": 4,
    "specifically": 5, "experts": 2, "believe": 2, "coaches": 2, "authors": 2, "local": 2,
    "owners": 2, "course": 1, "code": 1, "hosting": 2, "servers": 2, "backend": 2,
    "navigate": 3, "getting": 2, "connect": 2, "looks": 1, "receive": 2, "editor": 3,
    "clear": 1, "options": 2, "figure": 2, "stuck": 1, "altogether": 4, "busy": 2,
    "comes": 1, "matters": 2, "working": 2, "bringing": 2, "clicks": 1, "year": 1,
    "directly": 3, "stopping": 2, "remember": 3, "overwhelm": 3, "confusion": 3, "path": 1,
    "fear": 1, "marketing": 3, "users": 2, "ones": 1, "finish": 2, "tomorrow": 3,
    "moment": 2, "publish": 2, "realize": 3, "feeling": 2, "keeps": 1, "notes": 1,
    "pause": 1, "rewind": 2, "sections": 2, "sense": 1, "soon": 1, "device": 2,
    "campaign": 2, "contacts": 2, "integration": 4, "conversation": 4, "subscription": 3,
    "trial": 2, "dial": 2, "iphone": 2, "lines": 1, "carrier": 3, "verify": 3,
    "settings": 2, "workspace": 2, "replied": 2, "reply": 2, "replies": 2,
}


def selftest() -> int:
    right = sum(1 for w, n in LABELED.items() if syllables(w) == n)
    print(f"syllable counter, tuning list: {right}/{len(LABELED)} exact (overlaps the exception list, so this overstates)")
    h_right = sum(1 for w, n in HELD_OUT.items() if syllables(w) == n)
    h_within = sum(1 for w, n in HELD_OUT.items() if abs(syllables(w) - n) <= 1)
    print(f"syllable counter, held-out list: {h_right}/{len(HELD_OUT)} exact ({100*h_right/len(HELD_OUT):.0f}%), {h_within}/{len(HELD_OUT)} within one")
    for w, n in HELD_OUT.items():
        if syllables(w) != n:
            print(f"  miss: {w} expected {n} got {syllables(w)}")
    # arithmetic control: "The cat sat on the mat." = 6 words, 1 sentence, 6 syllables
    m = measure({"file": "control", "head": {}, "body": "The cat sat on the mat."})
    expected = round(0.39 * 6 + 11.8 * 1 - 15.59, 1)
    ok_math = m["fk_grade"] == expected and m["words"] == 6 and m["sentences"] == 1
    print(f"grade arithmetic control: got {m['fk_grade']}, expected {expected}: {'OK' if ok_math else 'WRONG'}")
    # sentence split control
    sample = 'P.S. If you get stuck, reply. Watch it at 1.5x speed. "I\'ll do it later." But later never comes… and then what? Done!'
    got = split_sentences(sample)
    ok_split = len(got) == 5
    print(f"sentence split control: {len(got)} sentences (expected 5): {'OK' if ok_split else 'WRONG'}")
    for s in got:
        print(f"  | {s}")
    return 0 if (ok_math and ok_split and h_right / len(HELD_OUT) >= 0.85) else 1


def main(argv):
    global SENDER, READER
    if not argv or "-h" in argv or "--help" in argv:
        print(__doc__)
        return 0 if argv else 2
    if "--selftest" in argv:
        return selftest()
    paths, out_json, targets = [], None, None
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--sender":
            SENDER = argv[i + 1]; i += 2; continue
        if a == "--reader":
            READER = argv[i + 1]; i += 2; continue
        if a == "--json":
            out_json = argv[i + 1]; i += 2; continue
        if a == "--check":
            targets = json.loads(Path(argv[i + 1]).read_text()); i += 2; continue
        p = Path(a)
        paths += sorted(p.glob("*.txt")) if p.is_dir() else [p]
        i += 1
    rows = [measure(parse(p)) for p in paths]
    table(rows)
    if out_json:
        Path(out_json).write_text(json.dumps(rows, indent=2, ensure_ascii=False))
    if targets:
        return 1 if check(rows, targets) else 0
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
