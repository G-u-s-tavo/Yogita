#!/usr/bin/env python3
"""Converte content-src/Pesquisa-de-Asanas.txt (pdftotext -layout) em content-src/fichas.json.
Cada ficha: n, titulo, traducao, campos{significado,familia,descricao,acoes,adaptacoes,simbolismo}, secao, notas da seção."""
import json, re, sys, unicodedata
txt = open('content-src/Pesquisa-de-Asanas.txt', encoding='utf8').read().replace('\f', '\n')
LABELS = [('significado', 'Significado'), ('familia', 'Família'), ('descricao', 'Descrição geral'), ('acoes', 'Ações e regiões envolvidas'), ('adaptacoes', 'Adaptações'), ('simbolismo', 'Associação simbólica/chakras')]
LABEL_RE = {k: re.compile(r'^' + re.escape(v) + r':\s*(.*)$') for k, v in LABELS}
FOOT = re.compile(r'^Pesquisa de Ásanas — fichas técnicas e auditoria do catálogo\s+\d+$')
HEAD = re.compile(r'^(\d+)\.\s+(.+)$')
SECOES = ['Posturas em pé e de equilíbrio', 'Posturas sentadas', 'Posturas ajoelhadas, flexões e abertura', 'Apoios', 'Extensões da coluna', 'Torções', 'Inversões', 'Equilíbrios', 'Relaxamento', 'Restaurativ']
NOTA = re.compile(r'^(Nota de [^:]+|Princípio de segurança|Foco de estudo|Foco|Chakras e simbolismo|Como ler as fichas|Referências[^:]*):?\s*(.*)$')
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower())

lines = [l.strip() for l in txt.split('\n')]
lines = [l for l in lines if not FOOT.match(l)]
fichas, atual, campo, secao, modo_nota, nota_atual = [], None, None, None, False, None
secoes_notas = {}
refs = {}
def fecha():
    global atual
    if atual: fichas.append(atual); atual = None
for i, l in enumerate(lines):
    if not l:
        continue
    # cabeçalho de seção (linha curta que começa com um título de seção e não é campo)
    if any(l.startswith(s) for s in SECOES) and not HEAD.match(l) and ':' not in l[:40] and len(l) < 70 and (i + 1 < len(lines) and (lines[i + 1].startswith('Foco') or lines[i+1] == '' or True)):
        if not any(r.match(l) for r in LABEL_RE.values()):
            if atual and campo == 'simbolismo' or True:
                pass
            secao = l if not secao or l.startswith(tuple(SECOES)) and l != secao and len(l) > 12 else secao
            # continuação de título de seção em linha seguinte ("dos quadris") é tratada como parte da seção
            fecha(); campo = None; modo_nota = False; continue
    m = HEAD.match(l)
    if m and (atual is None or campo is not None or True) and int(m.group(1)) <= 60 and ('—' in m.group(2) or True) and not re.match(r'^\d+\.\s+[a-zà-ú]', l):
        fecha(); modo_nota = False
        atual = {'n': int(m.group(1)), 'cabecalho': m.group(2), 'campos': {}, 'secao': secao}; campo = None; continue
    nm = NOTA.match(l)
    if nm and not any(r.match(l) for r in LABEL_RE.values()):
        fecha(); campo = None; modo_nota = True
        nota_atual = {'tipo': nm.group(1), 'texto': nm.group(2), 'secao': secao}; secoes_notas.setdefault('lista', []).append(nota_atual); continue
    if modo_nota:
        if nota_atual and nota_atual['tipo'].startswith('Referências'):
            if ' — ' in l[:80] or re.match(r'^[A-Z][^—]{2,40},\s*\d{4}', l): refs.setdefault(secao, []).append(l)
            elif refs.get(secao) and not nota_atual['texto']: pass
        elif nota_atual: nota_atual['texto'] += ' ' + l
        continue
    if not atual: continue
    achou = False
    for k, r in LABEL_RE.items():
        mm = r.match(l)
        if mm: campo = k; atual['campos'][k] = mm.group(1); achou = True; break
    if achou: continue
    if campo is None: atual['cabecalho'] += ' ' + l          # título quebrado em duas linhas
    else: atual['campos'][campo] += ' ' + l
fecha()
for f in fichas:
    for k in f['campos']: f['campos'][k] = re.sub(r'\s+', ' ', f['campos'][k]).replace('- ', '-') if False else re.sub(r'\s+', ' ', f['campos'][k]).strip()
    cab = re.sub(r'\s+', ' ', f['cabecalho']).strip()
    p = cab.split(' — ', 1)
    f['titulo'] = p[0].strip(); f['traducao'] = p[1].strip() if len(p) > 1 else ''; f['chave'] = norm(f['titulo']); del f['cabecalho']
for n in secoes_notas.get('lista', []): n['texto'] = re.sub(r'\s+', ' ', n['texto']).strip()
json.dump({'fichas': fichas, 'notas': [n for n in secoes_notas.get('lista', []) if not n['tipo'].startswith('Referências')], 'refs': refs}, open('content-src/fichas.json', 'w'), ensure_ascii=False, indent=1)
print(len(fichas), 'fichas;', len(secoes_notas.get('lista', [])), 'notas')
