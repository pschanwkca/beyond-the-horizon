# js/lips.js: for every Chinese character the people say, three mouths: how the syllable opens, its vowel, how it closes.   python3 lips.py <game dir>
import sys, re, glob, ToJyutping
root = sys.argv[1]; txt = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/js/*.js') if not f.endswith('lips.js')); ch = sorted(set(re.findall(r'[\u4e00-\u9fff]', txt)))
OPEN = {'b': 'p', 'p': 'p', 'm': 'p', 'f': 'f', 'd': 'd', 't': 'd', 'n': 'n', 'l': 'n', 'g': 'k', 'k': 'k', 'ng': 'k', 'h': ' ', 'gw': 'u', 'kw': 'u', 'w': 'u', 'z': 'c', 'c': 'c', 's': 's', 'j': 'i', '': ' '}
VOW = [('aa', 'a'), ('a', 'a'), ('eoi', 'o'), ('oe', 'o'), ('eo', 'o'), ('e', 'e'), ('yu', 'u'), ('i', 'i'), ('o', 'o'), ('u', 'u')]; END = {'m': 'p', 'p': 'p', 'n': 'n', 't': 'n', 'ng': ' ', 'k': 'k', 'i': 'i', 'u': 'u', '': ' '}
out = ''; bad = 0
for c in ch:
    j = ToJyutping.get_jyutping_text(c) or ''; m = re.match(r'([a-z]+)\d', j)
    if not m: bad += 1; continue
    s = m.group(1)
    if s in ('m', 'ng'): out += c + ('p  ' if s == 'm' else 'k  '); continue
    i = next(k for k in sorted(OPEN, key=len, reverse=True) if s.startswith(k)); r = s[len(i):]
    if i == 'j' and r.startswith('yu'): r = r
    v = next(((a, b) for a, b in VOW if r.startswith(a)), None)
    if not v: bad += 1; print('?', c, s); continue
    e = r[len(v[0]):]; out += c + OPEN[i] + v[1] + END.get(e, ' ')
open(root + '/js/lips.js', 'w', encoding='utf8').write("// made by tools/lips.py from the script of the game (readings: ToJyutping)\nexport const LIPS = '" + out + "';\n"); print(len(ch), 'characters', bad, 'without a reading', len(out.encode()) // 1024, 'KB')
