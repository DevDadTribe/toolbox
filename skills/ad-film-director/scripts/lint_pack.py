#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright 2026 DevTribe Labs
"""Refuse a weak or unsafe ad shot pack before anyone pays for a clip.

Reads one shot pack JSON (format in references/shot-pack.md) and prints a FAIL line for every
rule it breaks, plus notes. Exit 0 = PASS, 1 = at least one fail, 2 = bad input.

Prices are never built in: they change. Pass the current price of one 8 s clip with
--price-native and --price-silent (in credits, cents or any unit you like) to get a cost line,
and --cap to fail a pack whose clips (takes included) cost more than your cap.
"""
import argparse
import json
import re
import sys

CAMERA = r'\b(wide|medium|close-up|close up|tracking|dolly|crane|handheld|low angle|high angle|pov|orbit|pan|aerial|two-shot|35mm|50mm|85mm|lens)\b'
LOOK = r'\b(light|lit|golden hour|backlight|neon|sunlight|shadow|cinematic|commercial|film|grain|colour|color)\b'
AGE = r'\b(young|teen|teenager|gen z|\d{1,2}[- ]year[- ]old|in (his|her|their) (early |mid |late )?(teens|twenties))\b'
# Real brands and film names a video model will try to copy. Extend with ad.banned_words.
BRANDS = r'\b(ferrari|lamborghini|porsche|tesla|matrix|old spice|nike|adidas|apple logo|red bull|gopro|disney|marvel|star wars|coca-cola|pepsi)\b'
MONEY = r'(\$\s?\d|\b\d+\s?(dollars|bucks)\b|\b(earn|income|revenue|profit)\b.*\b(guarantee|per month|a month|a day)\b|\bmake \$)'
HOLD = r'\b(pause|pauses|holds|hold|beat of silence|stares|freezes|deadpan|reacts|reaction|double take|glances)\b'
MOOD = r'\b(happy|sad|angry|scared|excited|nervous|anxious)\b'
BACKWARD = r'\b(rid(es|ing)|driv(es|ing)|walk(s|ing))\s+backwards?\b'


def words(s):
    return len(re.findall(r"[A-Za-z0-9']+", s or ''))


def hard_names(text, brand):
    """Words a voice model may say wrong: the brand, and any word with a capital inside it."""
    found = set(re.findall(r"\b[A-Za-z]*[a-z][A-Z][A-Za-z]*\b", text))
    if brand and brand.lower() in text.lower():
        found.add(brand)
    return found


def word_list_rx(items):
    items = [re.escape(x.strip()) for x in items or [] if str(x).strip()]
    return r'\b(' + '|'.join(items) + r')\b' if items else None


def lint(pack, cap=None, price_native=None, price_silent=None):
    fails, notes = [], []
    F = fails.append
    ad, shots = pack.get('ad', {}), pack.get('shots', [])
    for k in ('name', 'brand', 'format', 'length_s', 'formula', 'concept', 'claim', 'cta'):
        if not ad.get(k):
            F(f'ad.{k} is missing')
    if ad.get('concept') and words(ad['concept']) > 30:
        F('ad.concept is over 30 words: it must be one sentence a friend can retell')
    music = ad.get('music') or {}
    if music.get('plan') not in ('custom', 'picked', 'none'):
        F('ad.music.plan must be custom, picked or none (never a stock bed nobody chose)')
    if music.get('plan') == 'custom' and words(music.get('brief')) < 8:
        F('ad.music.brief needs tempo, feel and where the hit lands')
    vo = ad.get('vo') or []
    vo_words = sum(words(line.get('text')) for line in vo)
    if ad.get('length_s') and vo_words > ad['length_s'] * 2.6:
        F(f'narrator has {vo_words} words for {ad["length_s"]} s (limit {int(ad["length_s"] * 2.6)})')
    say_as = (ad.get('narrator') or {}).get('say_as') or {}
    spoken = ' '.join([line.get('text', '') for line in vo] + [s.get('dialogue', '') for s in shots])
    for name in sorted(hard_names(spoken, ad.get('brand'))):
        if name not in say_as:
            F(f'spoken text has "{name}" but narrator.say_as has no sound-it-out entry')
    rivals = word_list_rx(ad.get('competitors'))
    extra = word_list_rx(ad.get('banned_words'))
    if not shots:
        F('no shots')
        return fails, notes
    if shots[0].get('purpose') != 'hook':
        F('shot 1 must have purpose "hook"')
    elif shots[0].get('use_s', 99) > 3:
        F('the hook is on screen over 3 s')
    if shots[-1].get('purpose') != 'button':
        F('the last shot must have purpose "button"')
    if not any(s.get('purpose') in ('claim', 'product') for s in shots):
        F('no claim or product shot')
    if ad.get('formula') in ('chain', 'montage') and len(shots) < 5:
        F('a chain or montage needs 5 or more shots')
    speaking = [s for s in shots if words(s.get('dialogue'))]
    if len(speaking) * 3 > len(shots):
        F(f'{len(speaking)} of {len(shots)} shots speak on camera (limit one third): move lines to the narrator')
    used = sum(s.get('use_s', 0) for s in shots)
    if ad.get('length_s') and abs(used - ad['length_s']) > 3:
        F(f'shots add up to {used:.1f} s but the ad is {ad["length_s"]} s')
    total, priced = 0, price_native is not None or price_silent is not None
    for s in shots:
        i, p = s.get('id', '?'), s.get('prompt', '')
        beats = s.get('beats') or []
        text = ' '.join([p, s.get('dialogue', '')] + [' '.join(str(v) for v in b.values()) for b in beats])
        if len(p) < 300:
            F(f'{i}: prompt is {len(p)} characters; a stand-alone prompt needs 300+')
        if not re.search(CAMERA, p, re.I):
            F(f'{i}: no camera or lens term')
        if not re.search(LOOK, p, re.I):
            F(f'{i}: no light or style term')
        if 'ambient' not in p.lower():
            F(f'{i}: no "Ambient:" line')
        if re.search(r'\bmusic\b', re.sub(r'no music', '', p, flags=re.I), re.I):
            F(f'{i}: the prompt asks for music; video models mix it loud and it cannot be removed')
        neg = (s.get('negative') or '').lower()
        for need in ('subtitles', 'on-screen text', 'music'):
            if need not in neg:
                F(f'{i}: negative is missing "{need}"')
        checks = [('an age word', AGE), ('a brand or film name', BRANDS), ('a price or income claim', MONEY)]
        if rivals:
            checks.append(('a competitor name', rivals))
        if extra:
            checks.append(('a banned word', extra))
        for label, rx in checks:
            m = re.search(rx, text, re.I)
            if m:
                F(f'{i}: has {label}: "{m.group(0)}"')
        seen = ' '.join([p] + [str(b.get('emotion', '')) + ' ' + str(b.get('action', '')) for b in beats])
        m = re.search(MOOD, seen, re.I)
        if m:
            F(f'{i}: names a mood ("{m.group(0)}"); write what the face or body does instead')
        if re.search(BACKWARD, seen, re.I) and not re.search(r'\bstunt\b', seen, re.I):
            F(f'{i}: backward travel with no "stunt": the model turns the rider around; '
              'write "looks over the shoulder, keeps moving forward"')
        if not 2 <= len(beats) <= 4:
            F(f'{i}: needs 2 to 4 timed beats, has {len(beats)}')
        for b in beats:
            if not re.match(r'^\d\d:\d\d-\d\d:\d\d$', b.get('t', '')):
                F(f'{i}: beat time "{b.get("t")}" is not 00:00-00:03 form')
            if words(b.get('action')) < 5:
                F(f'{i}: beat {b.get("t")} has no real action')
            if words(b.get('audio')) < 2:
                F(f'{i}: beat {b.get("t")} has no sound')
            if s.get('type') == 'performance' and words(b.get('emotion')) < 1:
                F(f'{i}: performance beat {b.get("t")} has no face or body cue')
        if s.get('type') == 'performance' and not re.search(HOLD, text, re.I):
            F(f'{i}: performance shot has no held pause or reaction beat')
        limit = 8 if s.get('type') == 'spectacle' else 18
        dw = words(s.get('dialogue'))
        if dw > limit:
            F(f'{i}: {dw} spoken words (limit {limit})')
        if s.get('use_s', 0) > s.get('gen_s', 8):
            F(f'{i}: use_s is longer than the clip')
        if s.get('type') == 'spectacle' and s.get('use_s', 0) > 4:
            notes.append(f'{i}: a spectacle shot on screen over 4 s usually drags')
        if s.get('sound') not in ('silent', 'native'):
            F(f'{i}: sound must be "silent" or "native"')
        if s.get('reuse_clip'):
            continue
        if s.get('takes', 1) < 2:
            notes.append(f'{i}: one take only; plan 2')
        if priced:
            price = price_native if s.get('sound') == 'native' else price_silent
            if price is None:
                F(f'{i}: no price given for a {s.get("sound")} clip')
            else:
                total += price * (s.get('gen_s', 8) / 8) * s.get('takes', 1)
    if priced:
        notes.append(f'clip cost with takes: {total:,.0f} (stills, voice and music not counted)')
        if cap is not None and total > cap:
            F(f'clip cost {total:,.0f} is over the cap {cap:,.0f}')
    elif cap is not None:
        F('--cap needs --price-native and/or --price-silent (check the current price first)')
    return fails, notes


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('pack', help='path to the shot pack JSON')
    ap.add_argument('--cap', type=float, help='fail when the clip cost with takes is over this')
    ap.add_argument('--price-native', type=float, help='current price of one 8 s clip with sound')
    ap.add_argument('--price-silent', type=float, help='current price of one 8 s silent clip')
    args = ap.parse_args(argv)
    try:
        with open(args.pack, encoding='utf-8') as fh:
            pack = json.load(fh)
    except (OSError, ValueError) as err:
        print(f'cannot read {args.pack}: {err}', file=sys.stderr)
        return 2
    fails, notes = lint(pack, args.cap, args.price_native, args.price_silent)
    for n in notes:
        print('note:', n)
    for f in fails:
        print('FAIL:', f)
    print('PASS' if not fails else f'{len(fails)} fail(s)')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
