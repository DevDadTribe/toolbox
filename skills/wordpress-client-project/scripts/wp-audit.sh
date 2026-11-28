#!/usr/bin/env bash
# wp-audit.sh: read-only WordPress health and SEO audit over the REST API.
#
#   ./wp-audit.sh <https://base-url> [site-name]
#   ./wp-audit.sh --help
#
# Credentials (a WordPress Application Password for a dedicated user), first match wins:
#   1. env vars WP_USER and WP_APP_PASSWORD
#   2. files <cred-dir>/<site-name>.user and <cred-dir>/<site-name>.pass
#      where <cred-dir> is $WP_AUDIT_CRED_DIR, default ~/.config/wp-audit,
#      and <site-name> defaults to the URL's host name.
#
# The password is passed to curl through a private temp config file, so it is never
# printed and never shows up in the process list.
#
# READ-ONLY BY CONSTRUCTION: every request is a GET or HEAD. It changes nothing.
#
# License: AGPL-3.0-or-later (c) 2026 DevTribe Labs. https://github.com/DevDadTribe/toolbox
set -uo pipefail

usage() { sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; }
case "${1:-}" in -h|--help) usage; exit 0;; "") usage; exit 2;; esac

BASE="${1%/}"
[[ "$BASE" =~ ^https?:// ]] || { echo "base URL must start with http:// or https://"; exit 2; }
HOST="${BASE#*://}"; HOST="${HOST%%/*}"
SLUG="${2:-$HOST}"
CFG="${WP_AUDIT_CRED_DIR:-$HOME/.config/wp-audit}"
API="$BASE/wp-json"

if [[ -n "${WP_USER:-}" && -n "${WP_APP_PASSWORD:-}" ]]; then
  U="$WP_USER"; P="$WP_APP_PASSWORD"
elif [[ -r "$CFG/$SLUG.user" && -r "$CFG/$SLUG.pass" ]]; then
  U="$(cat "$CFG/$SLUG.user")"; P="$(cat "$CFG/$SLUG.pass")"
else
  echo "No credentials. Set WP_USER and WP_APP_PASSWORD, or create $CFG/$SLUG.user and .pass (see SKILL.md)."
  exit 1
fi
CURLCFG="$(mktemp)"; chmod 600 "$CURLCFG"; trap 'rm -f "$CURLCFG"' EXIT
printf 'user = "%s:%s"\n' "$U" "$P" > "$CURLCFG"; unset P

get() { curl -s -K "$CURLCFG" "$API/$1"; }
# JSON responses can contain raw control characters: strict=False, or this dies mid-audit.
py() { python3 -c "import json,sys
try: d=json.loads(sys.stdin.read(), strict=False)
except Exception as e: print('    (unparseable:', str(e)[:60], ')'); raise SystemExit
$1"; }
hdr() { printf "\n\033[1m%s\033[0m\n" "$1"; }

echo "==== WordPress audit: $SLUG ($BASE) ===="

code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$API/")
if [[ "$code" == "000" ]]; then echo "Cannot reach $API/ (no answer). Check the URL and your network."; exit 1; fi
[[ "$code" == "200" ]] || echo "    note: $API/ answered HTTP $code (REST API may be blocked or moved)"

hdr "AUTH"
USERS_ROUTE="wp/v2/users"
get "$USERS_ROUTE/me?context=edit&_fields=id,slug,roles,capabilities" | py "
caps=d.get('capabilities',{}) or {}
if d.get('code'): print('    FAILED:', d['code'], '-', str(d.get('message'))[:90]); raise SystemExit(1)
print(f\"    {d['slug']} (id {d['id']})  roles={d.get('roles')}\")
missing=[c for c in ['edit_posts','edit_others_posts','publish_pages','upload_files','manage_options','activate_plugins'] if not caps.get(c)]
print('    capabilities:', 'full admin-equivalent' if not missing else 'MISSING '+','.join(missing))
"

hdr "SITE HEALTH"
for t in https-status background-updates page-cache loopback-requests dotorg-communication; do
  printf "    %-22s " "$t"
  get "wp-site-health/v1/tests/$t" | py "
s=d.get('status','?'); lbl=d.get('label','')[:64]
mark={'good':'ok  ','recommended':'WARN','critical':'CRIT'}.get(s,'??  ')
print(f'{mark} {lbl}')" 2>/dev/null || echo "(no data)"
done

hdr "PLUGINS  (active/inactive: diff this against the last run)"
get "wp/v2/plugins" | py "
import html as H
if isinstance(d,dict): print('   ', d.get('code','error')); raise SystemExit
act=[p for p in d if p.get('status')=='active']; ina=[p for p in d if p.get('status')!='active']
print(f'    {len(d)} installed, {len(act)} active, {len(ina)} inactive')
for p in sorted(d, key=lambda x: H.unescape(x.get('name',''))):
    flag='  ' if p.get('status')=='active' else ' .'
    nm=H.unescape(p.get('name','?'))[:44]
    print(f\"   {flag} {nm:<44} {p.get('version','?'):<12} {p.get('status')}\")
"

hdr "THEMES"
get "wp/v2/themes" | py "
if isinstance(d,dict): print('   ', d.get('code','error')); raise SystemExit
for t in d:
    name=(t.get('name') or {}).get('rendered','?')
    print(f\"    {name[:40]:<40} {t.get('version','?'):<10} {'ACTIVE' if t.get('status')=='active' else ''}\")
"

hdr "USERS  (privilege audit)"
# Note: context=edit returns only users the CALLER can edit. A custom role can hold manage_options
#   yet lack list_users, so this silently under-reports. Compare against the public author list:
#   an authed count LOWER than the public one means the view is truncated, not that users are few.
PUB=$(curl -s "$API/wp/v2/users?per_page=100&_fields=id" | py "print(len(d) if isinstance(d,list) else 0)")
get "wp/v2/users?context=edit&per_page=100&_fields=id,slug,name,roles" | PUB="$PUB" py "
if isinstance(d,dict): print('   ', d.get('code','error')); raise SystemExit
import os
for u in d: print(f\"    id={u['id']:<4} {u['slug']:<22} {str(u.get('roles')):<28} {u.get('name','')}\")
pub=int(os.environ.get('PUB','0'))
if pub > len(d):
    print(f'    WARNING TRUNCATED VIEW: {len(d)} visible to this account, {pub} authors exist publicly.')
    print('      This account lacks list_users; audit privileges from wp-admin instead.')
else:
    print(f'    {len(d)} users. Shared logins are the usual cause of \"our updates disappear\" (SKILL.md, section 2).')
"

hdr "CONTENT INVENTORY"
for pair in "pages:publish" "pages:draft" "posts:publish" "posts:draft" "posts:trash"; do
  t="${pair%%:*}"; s="${pair##*:}"
  n=$(curl -sI -K "$CURLCFG" "$API/wp/v2/$t?status=$s&per_page=1" | grep -i '^x-wp-total:' | tr -d '\r' | awk '{print $2}')
  printf "    %-8s %-8s %s\n" "$t" "$s" "${n:-0}"
done

hdr "SEO FIELD COVERAGE  (rendered <title> + meta description per published page)"
get "wp/v2/pages?per_page=100&status=publish&_fields=id,slug,link" | py "
if isinstance(d,dict): print('   ', d.get('code','error')); raise SystemExit
import urllib.request, re, html
short=[]; long=[]; missing=[]; ok=0
for p in d:
    try:
        req=urllib.request.Request(p['link'], headers={'User-Agent':'Mozilla/5.0 (audit)'})
        s=urllib.request.urlopen(req, timeout=20).read().decode('utf-8','replace')
    except Exception: continue
    t=(re.search(r'<title>(.*?)</title>', s, re.S) or [None,''])[1]
    m=(re.search(r'<meta name=\"description\" content=\"(.*?)\"', s, re.S) or [None,''])[1]
    t=html.unescape(t).strip(); m=html.unescape(m).strip()
    if not m: missing.append(p['slug'])
    elif len(t)>60: long.append((p['slug'], len(t)))
    elif len(t)<30: short.append((p['slug'], len(t)))
    else: ok+=1
print(f'    {ok} pages with a title in the 30-60 char band')
if long:    print(f'    {len(long)} over-length titles: '+', '.join(f'{s}({n})' for s,n in long[:6]))
if short:   print(f'    {len(short)} thin titles: '+', '.join(f'{s}({n})' for s,n in short[:6]))
if missing: print(f'    {len(missing)} MISSING meta description: '+', '.join(missing[:8]))
print('    Note: a cluster of over-length titles is usually ONE cause: the title template (SKILL.md, section 5).')
"

hdr "RANK MATH"
get "rankmath/v1" | py "
routes=sorted({k.split('/')[-1] for k in d.get('routes',{}) if k.count('/')>2})
print('    endpoints:', ', '.join(routes) if routes else '(none)')
print('    Note: updateMetaBulk = bulk SEO writes; updateRedirection = redirects; both need a POST.')
print('    WARNING: saving Rank Math settings can 404 every sitemap; flush permalinks after (SKILL.md, section 5).')
" 2>/dev/null || echo "    (Rank Math REST not exposed)"

hdr "NOT COVERED BY THIS SCRIPT: still needs a browser or the host"
cat <<'EOF'
    wp-admin UI (Elementor editor, plugin settings screens, security scans)
    filesystem (wp-config.php, .htaccess, permissions, core-file integrity)
    database, CDN or WAF (cache rules, firewall, DNS), host panel (backups, PHP version, staging)
    Search Console data: check Site Kit scopes; without them ranking work is inference
EOF
echo
echo "==== audit complete: read-only, nothing changed ===="
