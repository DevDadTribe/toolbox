#!/usr/bin/env python3
"""Check an explicit local production manifest without scanning directories."""
import argparse
import hashlib
import json
import re
import subprocess
from fractions import Fraction
from pathlib import Path

def verify(path):
    data=json.loads(path.read_text());errors=[];root=path.parent
    film=(root/data['film']).resolve()
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',str(film)]))['streams'][0]
    for field,key in [('width','width'),('height','height'),('durationInFrames','nb_frames')]:
        if int(info[key])!=data[field]:errors.append('Film differs from '+field)
    if Fraction(info['r_frame_rate'])!=data['fps']:errors.append('Film differs from fps')
    cursor=0
    for c in data['chapters']:
        if c['startFrame']!=cursor or c['endFrame']<=cursor:errors.append('Chapter gap or invalid span: '+c['id'])
        cursor=c['endFrame']
    if cursor!=data['durationInFrames']:errors.append('Chapters do not cover the film')
    for s in data['sources']:
        file=(root/s['file']).resolve()
        digest=hashlib.sha256()
        with file.open('rb') as stream:
            for chunk in iter(lambda:stream.read(1024*1024),b''):digest.update(chunk)
        digest=digest.hexdigest()
        if digest!=s['sha256']:errors.append('Source checksum changed: '+s['file'])
        if s.get('scale',1)>1:errors.append('Upscaled source pixels: '+s['file'])
    for c in data['captions']:
        if not 0<=c['startFrame']<c['endFrame']<=cursor:errors.append('Caption outside timeline')
        if re.search(r'\b(coming soon|labeled beta|labelled beta|labeled pilot)\b',c['text'],re.I):errors.append('Availability-label narration')
    if not data['toolCredits']:errors.append('Record actual production tool credits')
    return {'status':'fail' if errors else 'structural-pass', 'errors':errors,
        'review':data['review'],'note':'Structural checks do not prove picture, listening, or lip-sync quality.'}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('manifest',type=Path);a=p.parse_args()
    result=verify(a.manifest.resolve());print(json.dumps(result,indent=2))
    raise SystemExit(bool(result['errors']))
