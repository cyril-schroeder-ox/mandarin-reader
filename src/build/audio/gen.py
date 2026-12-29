"""Builds the recorded audio for hands-free mode.

  node src/build/audio/strings.mjs > /tmp/strings.json
  python3 src/build/audio/gen.py /tmp/strings.json /path/to/kokoro-multi-lang-v1_0

Voice: Kokoro multi-lang v1.0 (Apache-2.0) through sherpa-onnx, from
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models. Needs pip sherpa-onnx, ffmpeg with libopus, espeak-ng.
Clips already in audio/ are reused, so a rerun only synthesises new phrases.
Output: <OUT>/index.json {packs:[{f,n}], c:{lang+fnv1a(text):[pack,offset,length]}, mb} and audio/pNN.bin (concatenated WebM/Opus clips).
"""
import json, os, re, subprocess, sys, tempfile
from multiprocessing import Pool

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
# Packs live in the sibling mandarin-reader-audio repository (served at /mandarin-reader-audio/audio/); AUDIO_OUT overrides.
OUT = os.environ.get('AUDIO_OUT') or os.path.join(os.path.dirname(ROOT), 'mandarin-reader-audio', 'audio')
ZH_SID, EN_SID, ZH_SPEED, EN_SPEED = 47, 3, 0.9, 1.0  # zf_xiaoxiao, af_heart
PACK = 6 << 20
FIXLEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lexicon-fix.txt')  # from lexfix.py; loaded last so it wins
FIXK = [l.split(' ', 1)[0] for l in open(FIXLEX, encoding='utf8') if l.strip()]


def fnv(t):
    h = 0x811c9dc5
    b = t.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 16777619) & 0xffffffff
    return '%08x' % h


def ipa_to_kokoro(p):
    for a, b in [('ɜː', 'ɜɹ'), ('oʊ', 'O'), ('eɪ', 'A'), ('aɪ', 'I'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('dʒ', 'ʤ'), ('tʃ', 'ʧ'),
                 ('ɚ', 'əɹ'), ('ː', ''), ('ᵻ', 'ɪ'), ('ɐ', 'ə'), ('r', 'ɹ'), ('ʔ', 't'), ('ɬ', 'l'), ('\u0303', ''), ('\u200d', '')]:
        p = p.replace(a, b)
    return [c for c in p if not c.isspace() and c not in '-_']


def lexicon(d, en_texts):
    """US lexicon plus espeak-ng spellings for words it lacks (plurals, past tenses, names)."""
    base = os.path.join(d, 'lexicon-us-en.txt')
    have = set(l.split(' ', 1)[0].lower() for l in open(base, encoding='utf8'))
    toks = set(l.split(' ')[0] for l in open(os.path.join(d, 'tokens.txt'), encoding='utf8'))
    oov = sorted({w for t in en_texts for w in re.findall(r"[A-Za-z']+|\d+", t.lower()) if w.strip("'") and w not in have})
    extra = []
    for w in oov:
        ipa = subprocess.run(['espeak-ng', '-q', '--ipa', '-v', 'en-us', w], capture_output=True, text=True).stdout.strip()
        ph = [c for c in ipa_to_kokoro(ipa) if c in toks]
        if ph:
            extra.append(w + ' ' + ' '.join(ph))
    f = os.path.join(tempfile.gettempdir(), 'lexicon-us-en-plus.txt')
    with open(f, 'w', encoding='utf8') as o:
        o.write(open(base, encoding='utf8').read().rstrip('\n') + '\n' + '\n'.join(extra) + '\n')
    print('english words added from espeak-ng:', len(extra), file=sys.stderr)
    return f


TTS = None


def init(d, enlex):
    global TTS
    import sherpa_onnx
    def mk(lex, fsts=''):
        k = sherpa_onnx.OfflineTtsKokoroModelConfig(model=d + '/model.onnx', voices=d + '/voices.bin', tokens=d + '/tokens.txt',
                                                    data_dir=d + '/espeak-ng-data', dict_dir=d + '/dict', lexicon=lex)
        return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=k, num_threads=1),
                                                                   rule_fsts=fsts, max_num_sentences=1))
    TTS = {'zh': mk(enlex + ',' + d + '/lexicon-zh.txt,' + FIXLEX, ','.join(d + '/' + x for x in ['date-zh.fst', 'phone-zh.fst', 'number-zh.fst'])),
           'en': mk(enlex)}


def synth(job):
    lang, text = job
    import numpy as np
    a = TTS[lang].generate(text, sid=ZH_SID if lang == 'zh' else EN_SID, speed=ZH_SPEED if lang == 'zh' else EN_SPEED)
    x = np.asarray(a.samples, dtype=np.float32)
    if not len(x):
        return lang, text, None
    nz = np.nonzero(np.abs(x) > 0.01)[0]  # trim leading/trailing silence, keep a short tail
    if len(nz):
        x = x[max(0, nz[0] - int(.03 * a.sample_rate)):nz[-1] + int(.12 * a.sample_rate)]
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(a.sample_rate), '-ac', '1', '-i', '-', '-c:a', 'libopus',
                        '-b:a', '20k', '-application', 'voip', '-f', 'webm', '-'], input=pcm, capture_output=True)
    return lang, text, r.stdout or None


def main():
    strings, d = json.load(open(sys.argv[1])), sys.argv[2]
    want = [('zh', t) for t in strings['zh']] + [('en', t) for t in strings['en']]
    old = {}
    ip = os.path.join(OUT, 'index.json')
    if os.path.exists(ip):
        idx = json.load(open(ip))
        blobs = [open(os.path.join(OUT, p['f']), 'rb').read() for p in idx['packs']]
        for k, (pi, o, n) in idx['c'].items():
            old[k] = blobs[pi][o:o + n]
    # clips recorded before their lexicon fix are made again: index.json lists them under 'lx'
    redo = {'zh' + fnv(t) for t in strings['zh'] if any(k in t for k in FIXK)} - set(idx.get('lx', []) if old else [])
    for k in redo:
        old.pop(k, None)
    clips = {}
    todo = []
    for lang, t in want:
        k = lang + fnv(t)
        if k in old:
            clips[k] = old[k]
        elif k not in clips:
            todo.append((lang, t)); clips[k] = None
    print(f'{len(want)} phrases, {len(todo)} to synthesise', file=sys.stderr)
    if todo:
        enlex = lexicon(d, [t for l, t in want if l == 'en'] + [t for l, t in want if l == 'zh'])
        with Pool(int(os.environ.get('JOBS', os.cpu_count() or 2)), initializer=init, initargs=(d, enlex)) as pool:
            for i, (lang, t, b) in enumerate(pool.imap_unordered(synth, todo, chunksize=4)):
                clips[lang + fnv(t)] = b
                if i % 200 == 0:
                    print(f'  {i}/{len(todo)}', file=sys.stderr, flush=True)
    os.makedirs(OUT, exist_ok=True)
    # Keep existing packs byte-for-byte so devices only download the new ones; FULL=1 repacks from scratch.
    keep = {} if os.environ.get('FULL') or not old else json.load(open(ip))
    packs = list(keep.get('packs', []))
    c = {k: v for k, v in keep.get('c', {}).items() if k in clips and k not in redo}
    if keep and sum(1 for k in keep['c'] if k not in clips) > len(keep['c']) // 4:
        packs, c = [], {}  # too much dead audio: repack
    for f in os.listdir(OUT):
        if f.endswith('.bin') and f not in {p['f'] for p in packs}:
            os.remove(os.path.join(OUT, f))
    cur = bytearray()
    def flush():
        nonlocal cur
        if cur:
            f = 'p%02d-%s.bin' % (len(packs), fnv(cur.hex()[:4096] + str(len(cur))))
            open(os.path.join(OUT, f), 'wb').write(cur)
            packs.append({'f': f, 'n': len(cur)})
            cur = bytearray()
    for k in sorted(clips):
        b = clips[k]
        if not b or k in c:
            continue
        if len(cur) + len(b) > PACK:
            flush()
        c[k] = [len(packs), len(cur), len(b)]
        cur += b
    flush()
    mb = sum(p['n'] for p in packs) / 1e6
    lx = sorted({'zh' + fnv(t) for t in strings['zh'] if any(k in t for k in FIXK)} & set(c))
    json.dump({'packs': packs, 'c': c, 'mb': round(mb, 1), 'lx': lx}, open(ip, 'w'), separators=(',', ':'))
    print(f'{len(c)} clips in {len(packs)} packs, {mb:.1f} MB', file=sys.stderr)


if __name__ == '__main__':
    main()
