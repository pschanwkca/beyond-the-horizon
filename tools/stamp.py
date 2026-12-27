# One release, one set of files: every script gets a stamp made from its content, and index.html asks for it by that stamp.
# A browser that kept some of yesterday's files can then never mix them with today's. Run before every commit: python3 tools/stamp.py
import hashlib, json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); v = {}
for d, _, fs in sorted(os.walk(os.path.join(R, 'js'))):
    for f in sorted(fs):
        if f.endswith('.js'):
            p = os.path.join(d, f); v[os.path.relpath(p, R).replace(os.sep, '/')] = hashlib.sha1(open(p, 'rb').read()).hexdigest()[:7]
p = os.path.join(R, 'index.html'); s = open(p, encoding='utf-8').read()
s, n = re.subn(r'/\*stamps\*/.*?/\*end\*/', lambda m: '/*stamps*/' + json.dumps(v, separators=(',', ':')) + '/*end*/', s, count=1, flags=re.S); assert n == 1
open(p, 'w', encoding='utf-8').write(s); print(len(v), 'files stamped')
