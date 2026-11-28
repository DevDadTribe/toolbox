#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright 2026 DevTribe Labs
"""Two-pass loudness master with ffmpeg, then a read-back of the result.

Pass 1 measures the mix, pass 2 applies a linear loudnorm with the measured values, then the
output is measured again. Exit 0 when the result is within --tolerance LU of the target and the
true peak is at or under the limit (+0.3 dB grace), 1 when it is not, 2 when ffmpeg fails.

Pick the target from the platform's current spec. Common starting points: -14 LUFS / -1 dBTP
for web and YouTube, -18 LUFS / -2 dBTP for a paid social ad that the platform may process again.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys


def measure(path, target, peak):
    r = subprocess.run(
        ['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af',
         f'loudnorm=I={target}:TP={peak}:LRA=11:print_format=json', '-f', 'null', '-'],
        capture_output=True, text=True)
    m = re.search(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr, re.S)
    if r.returncode != 0 or not m:
        raise RuntimeError(f'ffmpeg could not measure {path}: {r.stderr.strip()[-300:]}')
    return json.loads(m.group(0))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src', help='the finished mix (wav)')
    ap.add_argument('out', help='where to write the master (wav, 48 kHz)')
    ap.add_argument('--lufs', type=float, default=-14.0, help='integrated loudness target (default -14)')
    ap.add_argument('--tp', type=float, default=-1.0, help='true peak limit in dBTP (default -1.0)')
    ap.add_argument('--tolerance', type=float, default=0.5, help='allowed miss in LU (default 0.5)')
    args = ap.parse_args(argv)
    if not shutil.which('ffmpeg'):
        print('ffmpeg is not on PATH', file=sys.stderr)
        return 2
    try:
        m = measure(args.src, args.lufs, args.tp)
        af = (f"loudnorm=I={args.lufs}:TP={args.tp}:LRA=11:measured_I={m['input_i']}:"
              f"measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
              f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', args.src, '-af', af, '-ar', '48000', args.out],
                       check=True)
        got = measure(args.out, args.lufs, args.tp)
    except (RuntimeError, subprocess.CalledProcessError) as err:
        print(err, file=sys.stderr)
        return 2
    print(f"before {m['input_i']} LUFS, after {got['input_i']} LUFS, true peak {got['input_tp']} dB "
          f"(target {args.lufs}, {args.tp})")
    ok = abs(float(got['input_i']) - args.lufs) <= args.tolerance and float(got['input_tp']) <= args.tp + 0.3
    print('PASS' if ok else f'FAIL: outside {args.tolerance} LU or over the peak limit')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
