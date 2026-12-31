#!/usr/bin/env python3
"""Genera dati/lezioni.js dalle lezioni rese in fonti/.rese/ (prima: node tools/rendi.mjs).

Uso:  python3 tools/build_data.py [--chiavi]        serve beautifulsoup4
Una lezione sta in fonti/<CODICE>.html (file unico, schede Lesson ed Exercises) oppure in due file:
fonti/<CODICE>.html (teoria) e fonti/<CODICE>-ex.html (esercizi). Il codice è quello della cartella: A01, A09-10...
Escono: teoria (parti, gruppi, sezioni), esercizi (blocchi, gruppi, frasi), parole (vocaboli, pronunce, verbi irregolari).
Con --chiavi stampa le chiavi con varianti, da rileggere.
"""
import copy, itertools, json, pathlib, re, sys
from bs4 import BeautifulSoup, NavigableString, Comment

QUI = pathlib.Path(__file__).resolve().parent.parent
RESE = QUI / 'fonti' / '.rese'
spazi = lambda s: re.sub(r'\s+', ' ', s).strip()
testo = lambda n, sep='': spazi(n.get_text(sep)) if n else ''

# ---------------------------------------------------------------- varianti di una chiave
def _dividi(s, segno=' / '):
    """Divide sulle barre che non stanno dentro una parentesi."""
    pezzi, livello, ora, i = [], 0, '', 0
    while i < len(s):
        if s[i] == '(': livello += 1
        elif s[i] == ')': livello -= 1
        if livello == 0 and s.startswith(segno, i): pezzi.append(ora); ora = ''; i += len(segno); continue
        ora += s[i]; i += 1
    return [p.strip() for p in pezzi + [ora] if p.strip()]

def _coda(s):
    """Un'alternativa intera fra parentesi in coda: (prima, dentro, punto finale)."""
    m = re.match(r'^(.*\))([.!?]?)$', s)
    if not m: return None
    corpo, livello = m.group(1), 0
    for i in range(len(corpo) - 1, -1, -1):
        if corpo[i] == ')': livello += 1
        elif corpo[i] == '(':
            livello -= 1
            if livello == 0:
                prima, dentro = corpo[:i].strip(), corpo[i + 1:-1].strip()
                if not prima or not dentro or '(' in prima: return None
                intera = dentro[:1].isupper() or len(dentro.split()) > 3 or dentro.split()[0].lower() == prima.split()[0].lower()
                return (prima, dentro, m.group(2)) if intera else None
    return None

def _dentro(s):
    """Parentesi dentro la frase: senza, con il contenuto inserito, con il contenuto al posto della parola prima."""
    m = re.search(r'\s*\(([^()]*)\)', s)
    if not m: return [s]
    prima, dopo, tutte = s[:m.start()], s[m.end():], []
    if m.start() and s[m.start()] == '(' and s[m.start() - 1].isalnum():   # attaccata alla parola: who(m)
        return [v for x in (prima + dopo, prima + m.group(1) + dopo) for v in _dentro(x)]
    tutte.append(prima + dopo)
    for x in _dividi(m.group(1)):
        x = re.sub(r'^(or|also|notes|US)[:\s]\s*', '', x)
        k = len(x.split())
        for togli in dict.fromkeys((k, 1)):   # al posto delle ultime parole, tante quante sono, oppure dell'ultima soltanto
            resto = prima.split()
            if togli <= len(resto): tutte.append(' '.join(resto[:-togli] + [x]) + dopo)
        tutte.append(prima + ' ' + x + dopo)
    return [v for t in tutte for v in _dentro(t)][:60]

def _barre(s):
    """Alternative di poche parole dentro una frase: "may / might go", "the day after / the following day", "who/that"."""
    m = re.search(r'(?<=\w)/(?=\w)', s)
    if m:
        a, b = re.search(r'[\w\']+$', s[:m.start()]), re.match(r'[\w\']+', s[m.end():])
        prima, dopo = s[:a.start()], s[m.end() + b.end():]
        return (_barre(prima + a.group() + dopo) + _barre(prima + b.group() + dopo))[:40]
    if ' / ' not in s: return [s]
    sin, des = s.split(' / ', 1)
    S, D = sin.split(), des.split()
    scelte = [k for k in range(1, 5) if k <= len(S) and k <= len(D)]
    giusto = next((k for k in reversed(scelte) if k > 1 and S[-k].lower() == D[0].lower()), 1)
    fuori = []
    for k in [giusto] + [k for k in scelte if k != giusto]:
        fuori += _barre(' '.join(S + D[k:])) + _barre(' '.join(S[:-k] + D))
    return fuori[:40]

FUNZIONI = r'^example$|probability|advice|prohibition|obligation|ability|inability|permission|possibility|impossibility|necessity|assumption|refusal|polite request|recommendation|regret|conditional|unnecessary|suggested|example on|to check|key not in|the sentence probably'
NOTA = re.compile(r'\s*\((?:[^()]*(?:' + FUNZIONI + r')[^()]*(?:\([^()]*\)[^()]*)*|non-defining[^()]*|defining[^()]*|[AF]|example|.*in the source key|or no pronoun)\)\s*$', re.I)
VUOTO = re.compile(r'^(-|x|ø|\u2205|/|no (article|preposition)|nothing|zero article)$', re.I)

def varianti(chiave, frase_intera=False):
    """Le risposte accettate. La prima è quella usata nel confronto; la chiave mostrata resta quella stampata."""
    chiave = NOTA.sub('', chiave)
    lettera = re.match(r'^([a-z]|\d{1,2})[).]-?\s+(.+)$', chiave)
    if lettera: return [lettera.group(2), lettera.group(1), chiave]
    if frase_intera:
        chiave = re.sub(r'^(non-defining|defining):\s*', '', chiave, flags=re.I)
        chiave = re.sub(r'\s*(NON-DEFINING|DEFINING)\.?$', '', chiave)
        pezzi = _dividi(chiave)
        if not all(len(p.split()) > 2 and p[:1].isupper() for p in pezzi): pezzi = [chiave]
    else: pezzi = _dividi(chiave) + ([v for v in _barre(chiave)] if ' / ' in chiave and '(' not in chiave else [])   # "could / might be": anche con la coda in comune
    fuori = []
    for alt in pezzi:
        coda = _coda(alt)
        if coda:
            prima, dentro, punto = coda
            dentro = re.sub(r'^(or|also|notes|US)[:\s]\s*', '', dentro).replace(', would', ' / would')
            fuori += _dentro(prima + punto)
            if not re.match(r'^better\b', dentro, re.I):
                for sotto in _dividi(dentro): fuori += _dentro(sotto)
        else: fuori += _dentro(alt)
    fuori = [w for v in fuori for w in _barre(v)]
    fuori = [spazi(re.sub(r'\s+([.,!?])', r'\1', v)) for v in fuori]
    if any(v == '' or VUOTO.match(v) for v in fuori): fuori += ['-']
    return [v for v in dict.fromkeys(fuori) if v][:40]

# ---------------------------------------------------------------- frasi degli esercizi
def pezzi_di(t):
    """Il testo della frase: stringhe HTML (solo u, i, em, b, sup e l'aiuto), numeri per gli spazi, '\\n' per gli a capo."""
    fuori, spazio = [], itertools.count()
    def aggiungi(x):
        if fuori and isinstance(fuori[-1], str) and isinstance(x, str) and x != '\n' and fuori[-1] != '\n': fuori[-1] += x
        else: fuori.append(x)
    def html(n):
        if isinstance(n, NavigableString): return str(n).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
        dentro = ''.join(html(c) for c in n.children)
        return f'<{n.name}>{dentro}</{n.name}>' if n.name in ('u', 'i', 'em', 'b', 'sup') else dentro
    def giro(n):
        for c in n.children:
            if isinstance(c, Comment): continue
            if isinstance(c, NavigableString): aggiungi(re.sub(r'\s+', ' ', html(c)))
            elif c.name == 'br': aggiungi('\n')
            elif 'gap' in (c.get('class') or []): aggiungi(next(spazio))
            elif 'hint' in (c.get('class') or []): aggiungi('<span class="aiuto">' + spazi(html(c)) + '</span>')
            elif c.select('.gap, .hint, br'): giro(c)
            else: aggiungi(re.sub(r'\s+', ' ', html(c)))
    giro(t)
    while fuori and isinstance(fuori[0], str) and not fuori[0].strip(): fuori.pop(0)
    while fuori and isinstance(fuori[-1], str) and not fuori[-1].strip(): fuori.pop()
    if fuori and isinstance(fuori[0], str): fuori[0] = fuori[0].lstrip()
    if fuori and isinstance(fuori[-1], str): fuori[-1] = fuori[-1].rstrip()
    return fuori

def leggi_frase(li):
    parti = pezzi_di(li.select_one('.t'))
    n_spazi = sum(isinstance(p, int) for p in parti)
    vecchia, kl = li.select_one('.key'), li.select_one('.kl')
    why = li.select_one('.why')
    f = {'n': int(li['value'])}
    if n_spazi:
        chiavi = [testo(a) for a in li.select('.t .gap .ans')] if vecchia is None else testo(vecchia).split(' - ')
        if len(chiavi) != n_spazi: sys.exit(f'chiavi e spazi diversi: {li.get_text(" ")[:120]}')
        chiavi = [spazi(c) for c in chiavi]
        f.update(tipo='gap', parti=parti, chiavi=[varianti(c) for c in chiavi], mostra=' - '.join(chiavi))
        if '\n' in parti:
            i = parti.index('\n')
            prima, dopo = parti[:i], [p for p in parti[i + 1:]]
            if all(isinstance(p, str) for p in prima) and n_spazi == 1 and '\n' not in dopo and not re.match(r'^[A-Z][a-z]*:', prima[0]):
                f.update(tipo='keyword', fonte=''.join(prima).strip(), parti=dopo)
        if kl: f['versione'] = testo(kl); f['chiaviVersione'] = varianti(f['versione'], True)
    else:
        chiave = testo(vecchia if vecchia is not None else kl)
        f.update(tipo='rewrite', fonte=''.join('<br>' if p == '\n' else p for p in parti), chiavi=[varianti(chiave, True)], mostra=chiave)
    if why: f['perche'] = testo(why)
    return f

# Note di lavorazione delle schede: le frasi che contengono uno di questi nomi si tolgono, e nei dati non devono restare. I nomi stanno accanto alle fonti.
NOMI = [n for n in (QUI / 'fonti' / 'nomi-da-togliere.txt').read_text(encoding='utf-8').split('\n') if n.strip()]
UNO = '(?:' + '|'.join(map(re.escape, NOMI)) + ')'
PULITO = [(re.compile(r'\s*\([^()]*\b' + UNO + r'\b[^()]*\)'), ''), (re.compile(r'\s*The original exercise is on the page: open it\.'), ''),
          (re.compile(r'\s*[^.]*\b' + UNO + r'\b[^.]*\.'), '')]

def pulisci(s):
    for cosa, con in PULITO: s = cosa.sub(con, s)
    return spazi(s)

def titolo_gruppo(h):
    h = copy.copy(h)
    for x in h.select('span'): x.extract()
    t = re.sub(r'^([A-Z]\d*|\d+)\.\s+', '', testo(h))
    return re.sub(r'\s*\((?:[a-z]+, )?\d+ sent[^()]*\)$', '', t)

def esercizi(X, codice, rivedi):
    blocchi = []
    for nb, b in enumerate(X.select('.block'), 1):
        h2 = copy.copy(b.select_one('h2'))
        for x in h2.select('.n'): x.extract()
        blocco = {'n': str(nb), 'titolo': pulisci(testo(h2)), 'gruppi': []}
        for ng, g in enumerate(b.select('.grp'), 1):
            gid = f'{codice}-{nb}-{ng}'
            h3 = g.select_one('h3')
            frasi = [leggi_frase(li) for li in g.select('ol.ex > li')]
            ins = g.select_one('.ins, .instr')
            corte = [f for f in frasi if f['tipo'] == 'rewrite']
            if corte and sorted(len(f['chiavi'][0][0].split()) for f in corte)[len(corte) // 2] <= 3 or corte and all(re.match(r'^([a-z]|\d{1,2})[).]', f['mostra']) for f in corte):
                for f in corte: f['tipo'] = 'short'; f['chiavi'] = [varianti(f['mostra'])]
            for posto, f in enumerate(frasi, 1):
                f['id'] = f'{gid}-{posto}'   # la posizione, non il numero stampato: le schede a volte ripetono un numero
                for c, v in zip([f['mostra']] if len(f['chiavi']) == 1 else f['mostra'].split(' - '), f['chiavi']):
                    if len(v) > 1: rivedi.append((f['id'], f['tipo'], c, v))
            tipi = [f['tipo'] for f in frasi]
            gruppo = {'id': gid, 'n': f'{nb}.{ng}', 'titolo': (titolo_gruppo(h3) if h3 else '') or blocco['titolo'], 'tipo': max(sorted(set(tipi)), key=tipi.count),
                      'istruzioni': pulisci(testo(ins)), 'testi': [], 'frasi': frasi}
            if any('-' in v for f in frasi if f['tipo'] in ('gap', 'short') for v in f['chiavi']): gruppo['vuoto'] = True
            for ps in g.select('.passage'):
                tit = pulisci(testo(ps.h4))
                righe = [spazi(r) for p in ps.select('p') for r in p.get_text('\n' if 'lines' in (p.get('class') or []) else ' ').split('\n') if spazi(r)]
                elenco = [w for r in righe for w in re.split(r'\s+-\s+', r)] if len(righe) == 1 and righe[0].count(' - ') > 2 else righe
                if len(elenco) == 1 and len(righe) == 1 and tit.startswith('Words for'): elenco = re.split(r',\s+', righe[0])
                corto = len(elenco) > 3 and all(len(w.split()) <= 5 for w in elenco)
                if corto and gruppo['tipo'] in ('gap', 'short', 'keyword') and not re.search(r'match|meaning', tit, re.I) and not re.match(r'^(\d|[a-z]\s)', elenco[0]):
                    gruppo.setdefault('parole', []); gruppo['parole'] += [w for w in elenco if w not in gruppo['parole']]
                else: gruppo['testi'].append({'titolo': tit, 'righe': righe})
            blocco['gruppi'].append(gruppo)
        if len(blocco['gruppi']) == 1 and re.match(r'^(Complete the sentences|MOD\d+\.)', blocco['gruppi'][0]['titolo']): blocco['gruppi'][0]['titolo'] = blocco['titolo']
        blocchi.append(blocco)
    return blocchi

# ---------------------------------------------------------------- teoria
def html_pulito(nodi, rimandi):
    """HTML della teoria: niente id, stili, attributi di servizio; rimandi interni verso le schermate; tabelle etichettate."""
    casa = BeautifulSoup('<div></div>', 'html.parser').div
    for n in nodi: casa.append(copy.copy(n))
    for c in casa.find_all(string=lambda s: isinstance(s, Comment)): c.extract()
    for t in casa.select('table'):
        teste = [testo(th, ' ') for th in t.select('thead th')] or [testo(th, ' ') for th in t.select('tr:first-child th')]
        irregolari = t.find_parent(class_='irr') is not None
        # su telefono: le tabelle con gli esempi (e quella delle pronunce) diventano schede a colonna unica, le altre scorrono di lato
        if not irregolari and any(re.match(r'^(Examples?|IPA)$', x) for x in teste):
            t['class'] = 'impila'
            for tr in t.select('tr'):
                for td, nome in zip(tr.find_all('td', recursive=False), teste):
                    if nome and len(teste) > 3 and not re.match(r'^Examples?$', nome) and nome not in (teste[0], 'Definition'): td['data-l'] = nome
                    if re.match(r'^Examples?$', nome): td['class'] = (td.get('class') or []) + ['es']
    for e in casa.find_all(True):
        if e.name == 'a':
            meta = rimandi.get(e.get('href', '')[1:]) if e.get('href', '').startswith('#') else None
            if meta: e['href'] = meta
            else: e.unwrap(); continue
        for a in list(e.attrs):
            if a in ('id', 'style', 'data-icon', 'aria-label') and not (a == 'aria-label' and e.name in ('svg', 'a')): del e[a]
        if e.get('class'):
            e['class'] = [c for c in (e['class'] if isinstance(e['class'], list) else e['class'].split()) if c not in ('hd', 'closed')]
            if not e['class']: del e['class']
    fuori = casa.decode_contents().replace('viewbox=', 'viewBox=').replace(' font-family="IBM Plex Mono, monospace"', '')
    return re.sub(r'>\s*\n\s*<', '> <', fuori).strip()

def leggi_teoria(L, codice):
    mondi, rimandi = L.select('.world'), {}
    for w in mondi:
        for sub in w.find_all('div', class_='sub', recursive=False):
            sezioni = [s for s in sub.find_all('section', recursive=False) if s.get('id')]
            if sub.get('id'): rimandi[sub['id']] = f'#study/{codice}/{codice}-{sezioni[0]["id"] if sezioni else sub["id"]}'
            for s in sezioni: rimandi[s['id']] = f'#study/{codice}/{codice}-{s["id"]}'
    parti = []
    for w in mondi:
        testa = w.find('header', recursive=False)
        titolo = testa.find(['h2', 'h3'])
        p = {'id': w.get('id', ''), 'titolo': testo(titolo), 'gruppi': []}
        subs = w.find_all('div', class_='sub', recursive=False)
        if not subs:
            p['html'] = html_pulito([c for c in w.children if c is not testa], rimandi); parti.append(p); continue
        for sub in subs:
            st = sub.find('header', recursive=False)
            h3 = copy.copy(st.find('h3')); num = testo(h3.select_one('.n'))
            for x in h3.select('.n'): x.extract()
            g = {'id': sub['id'], 'titolo': spazi(num + ' ' + testo(h3)), 'intro': html_pulito(st.find_all('p'), rimandi), 'sezioni': []}
            sciolti = []
            for c in sub.children:
                if c is st or isinstance(c, NavigableString): continue
                testata = c.select_one(':scope > .thead') or c.find('h4', recursive=False) if c.name == 'section' else None
                if testata is not None:
                    if sciolti and not g['sezioni']: g['intro'] += html_pulito(sciolti, rimandi); sciolti = []
                    h4 = testata if testata.name == 'h4' else testata.find('h4')
                    h4b = copy.copy(h4); n4 = testo(h4b.select_one('.n'))
                    for x in h4b.select('.n, .src'): x.extract()
                    corpo = ([x for x in testata.children if x is not h4] if testata is not h4 else []) + [x for x in c.children if x is not testata]
                    g['sezioni'].append({'id': f'{codice}-{c.get("id") or sub["id"] + "-" + str(len(g["sezioni"]) + 1)}', 'n': n4, 'titolo': testo(h4b), 'html': html_pulito(corpo, rimandi)})
                elif g['sezioni']: g['sezioni'][-1]['html'] += html_pulito([c], rimandi)
                else: sciolti.append(c)
            if sciolti:   # gruppo senza sezioni: tutto il gruppo è una sezione
                if g['sezioni']: g['intro'] += html_pulito(sciolti, rimandi)
                else: g['sezioni'].append({'id': f'{codice}-{sub["id"]}', 'n': '', 'titolo': '', 'html': html_pulito(sciolti, rimandi)})
            p['gruppi'].append(g)
        parti.append(p)
    return parti

# ---------------------------------------------------------------- parole: vocaboli e pronunce uniti, verbi irregolari
def leggi_parole(L, codice):
    fuori = {'vocaboli': [], 'pronunce': [], 'verbi': []}
    righe = lambda sel: [tr.find_all('td', recursive=False) for t in L.select(sel) for tr in t.select('tbody tr')]
    for td in righe('#vocabulary .tbl table'):
        nome = copy.copy(td[0]); cat = testo(nome.select_one('.small'))
        for x in nome.select('.small'): x.extract()
        fuori['vocaboli'].append({'p': testo(nome), 'cat': cat, 'def': maiuscola(testo(td[1])), 'sin': '' if testo(td[2]).startswith('-') else testo(td[2]), 'es': html_pulito(td[3].children, {}), 'lez': codice})
    for td in righe('#pronunciation .tbl table'):
        fuori['pronunce'].append({'p': testo(td[0], ' '), 'ipa': testo(td[1], ' '), 'nota': '' if testo(td[2]) == '-' else testo(td[2]), 'lez': codice})
    for td in righe('#words .irr table'):
        fuori['verbi'].append([testo(x, ' ') for x in td[:3]] + [codice])
    return fuori

maiuscola = lambda s: s[:1].upper() + s[1:]
semplice = lambda s: re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s.lower())) or 'd'

def unisci_parole(per_lezione):
    """Una voce per parola: i vocaboli e le pronunce delle lezioni si uniscono come dice tools/parole.json; chi non c'è entra da solo."""
    regole = json.loads((QUI / 'tools' / 'parole.json').read_text(encoding='utf-8'))['voci']
    vocaboli = [v for l in per_lezione for v in l['vocaboli']]
    suoni, visti = [], {}
    for s in (s for l in per_lezione for s in l['pronunce']):
        # stessa parola e stessa trascrizione in due lezioni: è la stessa voce. Stessa parola con trascrizione diversa: #1, #2...
        chiave = (s['p'], s['ipa'].split(',')[0])
        if chiave in visti: visti[chiave]['lez'].append(s['lez']); continue
        visti[chiave] = {**s, 'lez': [s['lez']], 'usato': False}; suoni.append(visti[chiave])
    def suono(nome):
        n, _, quale = nome.partition('#'); trovati = [s for s in suoni if s['p'] == n]
        if not trovati: sys.exit(f'tools/parole.json: pronuncia non trovata: {nome}')
        return trovati[int(quale or 1) - 1]
    voci = []
    def aggiungi(p, sensi, coppie, r):
        lez = [v['lez'] for v in sensi] + [x for s, _ in coppie for x in s['lez']]
        voce = {'id': semplice(p), 'p': p, 'suoni': [[nome, s['ipa']] for s, nome in coppie],
                'sensi': [{k: v[k] for k in ('p', 'cat', 'def', 'sin', 'es') if v[k]} for v in sensi], 'lez': sorted(set(lez), key=lambda c: int(re.search(r'\d+', c).group()))}
        if r.get('def') or (r.get('cat') and not sensi): voce['sensi'].insert(0, {'p': p, **{k: r[k] for k in ('cat', 'def') if r.get(k)}})
        nota = r.get('nota') or ' '.join(dict.fromkeys(s['nota'] for s, _ in coppie if s['nota']))
        if nota: voce['nota'] = nota
        for s in voce['sensi']:
            if s['p'] == p: del s['p']   # il nome si ripete solo quando la voce ne raccoglie più d'uno
        voci.append(voce)
        return [(re.compile(r'(?<![\w-])(?:' + t + r')(?![\w-])', 0 if r.get('maiuscole') else re.I), voce['id']) for t in r.get('termini', [re.escape(re.sub(r'\s*\(.*\)$', '', p))])]
    termini, usati = [], set()
    for r in regole:
        sensi = [v for n in r.get('vocaboli', []) for v in vocaboli if v['p'] == n]
        if len(sensi) < len(r.get('vocaboli', [])): sys.exit(f"tools/parole.json: vocabolo non trovato in {r['p']}")
        usati |= {id(v) for v in sensi}
        coppie = [(suono(n), nome) for n, nome in r.get('suoni', [])]
        for s, _ in coppie: s['usato'] = True
        termini += aggiungi(r['p'], sensi, coppie, r)
    for v in vocaboli:   # le parole nuove, senza una regola: con la loro pronuncia se ha lo stesso nome
        if id(v) in usati: continue
        uguali = [s for s in suoni if s['p'] == v['p'] and not s['usato']]
        for s in uguali: s['usato'] = True
        gia = [x for x in vocaboli if x['p'] == v['p'] and id(x) not in usati]; usati |= {id(x) for x in gia}
        termini += aggiungi(v['p'], gia, [(s, '') for s in uguali], {})
    for s in suoni:
        if not s['usato']: s['usato'] = True; termini += aggiungi(s['p'], [], [(s, '')], {})
    ids = [v['id'] for v in voci]
    if len(set(ids)) != len(ids): sys.exit('parole con lo stesso id: ' + str([i for i in ids if ids.count(i) > 1]))
    verbi = {}
    for v1, v2, v3, lez in (v for l in per_lezione for v in l['verbi']):   # lo stesso verbo in più lezioni: una riga sola, con le forme più complete
        prima = verbi.setdefault(v1, [v1, v2, v3, []]); prima[3].append(lez)
        if len(v2 + v3) > len(prima[1] + prima[2]): prima[1:3] = [v2, v3]
    alfa = lambda s: re.sub(r"^(a|the) (?=\w)|[^a-z ]", '', s.lower())
    return sorted(voci, key=lambda v: alfa(v['p'])), sorted(verbi.values(), key=lambda v: alfa(v[0])), termini

def collega(html, termini, contati):
    """Rende toccabili le parole della raccolta: la prima volta in ogni brano, mai dentro un rimando o un disegno."""
    if not any(r.search(html) for r, _ in termini): return html
    s, gia = BeautifulSoup(html, 'html.parser'), set()
    for n in list(s.find_all(string=True)):
        if isinstance(n, Comment) or n.find_parent(['a', 'svg', 'button', 'th']) or (n.find_parent('em') and ' / ' in n.find_parent('em').get_text()): continue
        t = str(n); trovati = []
        for r, i in termini:
            m = r.search(t)
            if m and i not in gia and not any(m.start() < f and m.end() > d for d, f, _ in trovati): trovati.append((m.start(), m.end(), i)); gia.add(i)
        if not trovati: continue
        pezzi, fine = [], 0
        for d, f, i in sorted(trovati):
            b = s.new_tag('button', type='button'); b['class'] = 'termine'; b['data-w'] = i; b.string = t[d:f]
            pezzi += [NavigableString(t[fine:d]), b]; fine = f; contati[i] = contati.get(i, 0) + 1
        for p in pezzi + [NavigableString(t[fine:])]: n.insert_before(p)
        n.extract()
    return s.decode().replace('viewbox=', 'viewBox=')

def main():
    rivedi, lezioni = [], []
    chiave = lambda p: [int(x) for x in re.findall(r'\d+', p.stem)]
    for percorso in sorted((p for p in RESE.glob('*.html') if not p.stem.endswith('-ex')), key=chiave):
        codice, s = percorso.stem, BeautifulSoup(percorso.read_text(encoding='utf-8'), 'html.parser')
        L, X = s.find(id='lesson') or s, s.find(id='exercises')
        if X is None:
            altro = RESE / f'{codice}-ex.html'
            X = BeautifulSoup(altro.read_text(encoding='utf-8'), 'html.parser') if altro.exists() else BeautifulSoup('', 'html.parser')
        colori = [[testo(x), x['class'][0]] for x in (li.find('span') for li in L.select('.key li')) if x is not None and x.get('class') and x['class'][0] in ('a', 'v', 's', 'kw')]
        lezioni.append({'id': codice, 'titolo': re.sub(r'^Lesson \d+:\s*', '', testo(L.select_one('h1'))), 'colori': colori,
                        'parti': leggi_teoria(L, codice), 'blocchi': esercizi(X, codice, rivedi), 'parole': leggi_parole(L, codice)})   # parole: solo di passaggio, qui sotto si uniscono
    voci, verbi, termini = unisci_parole([l.pop('parole') for l in lezioni])
    contati = {}
    for l in lezioni:
        for p in l['parti']:
            if p.get('html'): p['html'] = collega(p['html'], termini, contati)
            for g in p['gruppi']:
                for s in g['sezioni']:
                    if p['id'] != 'words': s['html'] = collega(s['html'], termini, contati)   # la parte delle parole è già la loro spiegazione
        for f in (f for b in l['blocchi'] for g in b['gruppi'] for f in g['frasi']):
            if 'fonte' in f: f['fonte'] = collega(f['fonte'], termini, contati)
            if 'parti' in f: f['parti'] = [collega(x, termini, contati) if isinstance(x, str) and x != '\n' else x for x in f['parti']]
    dati = json.dumps(lezioni, ensure_ascii=False, separators=(',', ':'))
    dati += ';\nconst PAROLE = ' + json.dumps(voci, ensure_ascii=False, separators=(',', ':')) + ';\nconst VERBI = ' + json.dumps(verbi, ensure_ascii=False, separators=(',', ':'))
    dati = dati.replace('\u2014', '-').replace('</', '<\\/').replace('\u2028', ' ')
    for vietato in ('\u00b7', *NOMI):
        if vietato in dati: i = dati.index(vietato); sys.exit(f'vietato nei dati: {vietato!r} in ...{dati[max(0, i - 120):i + 60]}')
    (QUI / 'dati').mkdir(exist_ok=True)
    (QUI / 'dati' / 'lezioni.js').write_text('// DATI DELLE LEZIONI - file generato da tools/build_data.py: non si modifica a mano.\nconst LEZIONI = ' + dati + ';\n', encoding='utf-8')
    tot = 0
    for l in lezioni:
        gr = [g for b in l['blocchi'] for g in b['gruppi']]; frasi = sum(len(g['frasi']) for g in gr); tot += frasi
        print(f"{l['id']:7}{l['titolo'][:44]:46}{sum(len(g['sezioni']) for p in l['parti'] for g in p['gruppi']):3} sezioni {len(gr):3} esercizi {frasi:4} frasi")
    print('parole', len(voci), '- verbi', len(verbi), '- collegamenti', sum(contati.values()), '- mai nei testi:', ', '.join(v['p'] for v in voci if v['id'] not in contati))
    print('frasi', tot, '- KB', round(len(dati.encode()) / 1024), '- chiavi con varianti', len(rivedi))
    if '--chiavi' in sys.argv:
        for i, tipo, c, v in rivedi: print(i, tipo, '|', c, '=>', v)

if __name__ == '__main__': main()
