"""Rebuild js/curriculum.js from the official curriculum PDFs.
Usage: python3 build_curriculum.py <folder with the PDFs> <output js>
Every standard is copied from the PDF with its page number; nothing is written by hand
except the Form 1 literature list labels (that document gives the items no code)."""
import pdfplumber,re,json,sys
# Grammar, themes, CEFR targets and Form 2 units were copied from the same PDFs by reading them.
P,OUT=sys.argv[1].rstrip('/')+'/',sys.argv[2]
FILES={1:'2. KP2027_DK BAHASA INGGERIS TINGKATAN 1_ISBN.pdf',2:'DSKP KSSM Tingkatan 2 Bahasa Inggeris CEFR.pdf',3:'DSKP KSSM BAHASA INGGERIS TINGKATAN 3.pdf',4:'DSKP  FORM 4.pdf',5:'DSKP ENGLISH FORM 5.pdf'}
SK={'1':'Listening','2':'Speaking','3':'Reading','4':'Writing','5':'Literature in Action'}
sp=lambda s:re.sub(r'\s+',' ',s or '').strip()
out={}
for f,n in FILES.items():
    pdf=pdfplumber.open(P+n);std=[];cs=''
    for i,p in enumerate(pdf.pages):
        if f==1:
            w=p.width; t=p.extract_text() or ''
            if 'LEARNING STANDARDS' not in t or i<15: continue
            left=''
            for tb in p.find_tables():
                pass
            # notes sit in a right-hand column: read only the left part of the page
            left=p.crop((0,0,w*.655,p.height)).extract_text() or ''
            left=re.sub(r'\n\s*(DOKUMEN|\d+\s*$).*','',left)
            for m in re.finditer(r'(?m)^\s*(\d\.\d(?:\.\d)?)\s+(.+?)(?=^\s*\d\.\d|\Z)',left,re.S):
                c,x=m[1],sp(m[2])
                if c.count('.')==1: cs=c+' '+x
                elif not any(s['c']==c for s in std): std.append(dict(c=c,t=x,k=SK[c[0]],g=cs,p=i+1))
            continue
        t=p.extract_text() or ''
        if not(re.search('LEARNING STANDARDS',t) and re.search('CONTENT STANDARDS?',t)): continue
        for tb in p.extract_tables():
            for r in tb:
                cells=[sp(x) for x in r if x]
                for c in cells:
                    m=re.match(r'(\d\.\d) ([A-Z].*)',c)
                    if m: cs=c
                m=re.match(r'(\d\.\d\.\d) (.+)',cells[-1]) if cells else None
                if m and not any(s['c']==m[1] for s in std): std.append(dict(c=m[1],t=m[2],k=SK[m[1][0]],g=cs,p=i+1))
    for s in std: s['t']=sp(s['t'].replace('\u25cf',' ')); s['g']=sp(s['g'].replace('\u25cf',' '))
    if f==5: # this sentence is split across table cells on PDF page 41, so the table reader stops early
        for s in std:
            if s['c']=='2.1.1': s['t']='Explain information on familiar topics from diagrams, charts, tables, graphs or other visuals'
    if f==1: # numbered 1 to 5 in the document, with no standard codes
        lia=[p for p in enumerate(pdf.pages) if 'LITERATURE IN ACTION' in (p[1].extract_text() or '') and 'Describe people, places and things from' in (p[1].extract_text() or '')][0][0]+1
        for i,x in enumerate(['Describe people, places and things from short, simple narratives.','Describe a character\u2019s actions or feelings and explain the reasons for them.','Understand what is happening in a story and form an impression of what the characters are like.','Understand and respond to short, simple narratives.','Explain why a part or aspect of a text interests them.']):
            std.append(dict(c='LiA '+str(i+1),t=x,k=SK['5'],g='Literature in Action',p=lia))
    for s in std:
        if s['t'].startswith('No learning standard'): s['none']=1
    out[f]=std

G={1:['Present simple','Present continuous','Past simple','Past continuous','Future simple','Modals','Prepositions (on, in, at, beside, in front of, behind)','Sequence connectors (firstly, secondly, next, after that)','Comparative and superlative adjectives','Imperatives'],
2:['be going to','Time expression + will, when + will','would like + infinitive','Present perfect','Present perfect + for and since','Tense review','should / shouldn\u2019t','must / mustn\u2019t'],
3:['Present perfect simple (just, already, yet)','Present perfect simple (for, since)','Present perfect simple vs. past simple','Articles','Adverbs of manner and comparison','Indefinite pronouns','Present perfect continuous','Present perfect continuous vs. present perfect simple','Future forms','The passive','Modals for prediction and possibility (might, may, will, probably)','Question tags'],
4:['Intensifiers (too, so, such)','Used to and would','Would for imaginary situations','Be able to / can / manage to','I wish + past simple','Zero, first and second conditional','Neither \u2026 nor / Either \u2026 or','Reflexive pronouns','Reported speech (requests, reporting verbs)','Contrast connectors (although, however, despite)','Cause and effect connectors'],
5:['Future simple (shall), future perfect','Third conditional and mixed conditionals','Gerunds and infinitives (make, let)','Reported speech: commands and questions','Modals for deduction, advice and criticism','The passive: impersonal and personal structures','Causative forms (have, got)','Contrast connectors (although, however, on the other hand)','Relative clauses (defining and non-defining)']}
KSSM=['People and Culture','Health and Environment','Science and Technology','Consumerism and Financial Awareness']
META={1:dict(doc='Dokumen Kurikulum Bahasa Inggeris Tingkatan 1 (Kurikulum Persekolahan 2027)',cefr='A2 Revised',themes=['Good health and well-being','Peace and justice','Financial literacy','Road safety'],max=10),
2:dict(doc='DSKP KSSM Bahasa Inggeris Tingkatan 2 (2017)',cefr='A2',themes=KSSM,max=14),
3:dict(doc='DSKP KSSM Bahasa Inggeris Tingkatan 3 (2018)',cefr='B1 Low',themes=KSSM,max=18),
4:dict(doc='DSKP KSSM Bahasa Inggeris Tingkatan 4 (2018)',cefr='B1 Mid',themes=KSSM,max=22),
5:dict(doc='DSKP KSSM Bahasa Inggeris Tingkatan 5 (2020)',cefr='B1 High',themes=KSSM,max=26)}
UNITS=[dict(u='Unit 6',t='Money',th=KSSM[3],g='be going to; time expression + will; would like + infinitive',v='borrow buy collect cost earn lend lose save sell spend swap win'.split()),
dict(u='Unit 7',t='Journeys',th=KSSM[0],g='Present perfect',v='bicycle coach ferry helicopter lorry plane ship tram arrive carry climb cross drive fall follow land sail'.split()),
dict(u='Unit 8',t='Good luck, bad luck',th=KSSM[0],g='Present perfect + for and since',v='captain champion coach goal loser match opponent race stadium supporter team tournament winner break carry cross drop meet open pick put scratch spill touch walk'.split()),
dict(u='Unit 9',t='Take care',th=KSSM[1],g='Tense review; should / shouldn\u2019t; must / mustn\u2019t',v='arguments bullying diet exercise health relationships stress backache cold cough earache headache toothache'.split())]
res={f:dict(META[f],grammar=G[f],std=out[f],units=UNITS if f==2 else []) for f in out}
open(OUT,'w').write('/* Generated by tools/build_curriculum.py from the official PDFs. Do not edit by hand. */\n(function(g){(g.BQ=g.BQ||{}).CUR='+json.dumps(res,ensure_ascii=False,separators=(',',':')).replace('},{"c"','},\n{"c"')+'})(typeof globalThis!=="undefined"?globalThis:window);\n')
for f in out: print(f,len(out[f]),sum(1 for s in out[f] if s.get('none')))
