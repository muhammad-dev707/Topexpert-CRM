# Excel (baza varag'i) -> import/topex9.json.  Ishlatish: python import/xl2json.py "TOPEX TEXNIKUMI-9 2026-2027.xlsx" import/topex9.json   (openpyxl kerak)
import openpyxl, sys, json, re, datetime
sys.stdout.reconfigure(encoding='utf-8')
src, out = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src, data_only=True)
ws = wb['baza']
DIR = {'laborant analitik': 'Laborant analitik', 'dasturlash': 'Dasturlash', 'markting uz': "Marketing (o'zbek)", 'marketing ru': 'Marketing (rus)',
       'bank': 'Bank ishi', 'mehmonxona uz': "Mehmonxona xo'jaligi (o'zbek)", 'mehmonxona ru': "Mehmonxona xo'jaligi (rus)", 'grafik dizayn': 'Grafik dizayn',
       'maktab': 'Maktab', 'mex': 'Mexanika', 'agro': 'Agro'}
def phone(v):
    if v is None: return ''
    d = re.sub(r'\D', '', str(int(v)) if isinstance(v, float) else str(v))
    if len(d) == 12 and d.startswith('998'): d = d[3:]
    if len(d) == 9: return f'+998 {d[:2]} {d[2:5]}-{d[5:7]}-{d[7:]}'
    return str(v).strip()
def num(v):
    try: return round(float(v or 0))
    except: return 0
def iso(v):
    return v.strftime('%Y-%m-%d') if isinstance(v, (datetime.date, datetime.datetime)) else None
rows = []
for r in ws.iter_rows(min_row=3, values_only=True):
    if not r[1] or not str(r[1]).strip(): continue
    raw = (r[2] or '').strip(); key = raw.lower()
    left = key == 'ketganlar'
    g = r[4]
    group = (str(int(g)) if isinstance(g, float) else str(g).strip()) if g is not None else ''
    months = []
    for i in range(10):
        c = 12 + i * 4
        months.append({'due': iso(r[c]), 'plan': num(r[c + 1]), 'paid': num(r[c + 2])})
    rows.append({
        'n': num(r[0]), 'fullname': re.sub(r'\s+', ' ', str(r[1]).strip()), 'direction': None if left else (DIR.get(key) or (raw.title() if raw else 'Boshqa')),
        'left': left, 'course': int(r[3]) if isinstance(r[3], (int, float)) else None, 'group': group,
        'pinfl': str(int(r[5])) if isinstance(r[5], float) else (str(r[5]).strip() if r[5] else ''), 'phone': phone(r[6]),
        'contractPrev': num(r[7]), 'contractGross': num(r[8]), 'contract': num(r[52]), 'paidBefore': num(r[9]), 'paidYear': num(r[10]), 'discountPct': num(r[11]),
        'months': months, 'planTotal': num(r[52]), 'paidTotal': num(r[53]), 'debtToday': num(r[54]), 'remaining': num(r[55]),
    })
json.dump({'source': 'TOPEX TEXNIKUMI-9 2026-2027.xlsx / baza', 'asOf': iso(ws.cell(1, 55).value), 'students': rows}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rows), 'left', sum(x['left'] for x in rows), 'asOf', iso(ws.cell(1, 55).value))
