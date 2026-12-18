#!/usr/bin/env python3
"""GoatCounter 공개 대시보드(digitamer96.goatcounter.com)에서 통계를 읽어
홍보 현황판 db 문서 stats/site 형식의 JSON을 출력한다.
사용: python3 gc-fetch.py [시작일 YYYY-MM-DD] [종료일]  (기본: 공개일 2026-12-01 ~ 오늘 KST)
사용자 허락(2026-12-01): 공개 대시보드가 불러오는 위젯 데이터를 읽어도 됨."""
import json, re, html, sys, urllib.request, datetime

B = 'https://digitamer96.goatcounter.com'
KST = datetime.timezone(datetime.timedelta(hours=9))
today = datetime.datetime.now(KST).date()
start = sys.argv[1] if len(sys.argv) > 1 else '2026-12-01'
end = sys.argv[2] if len(sys.argv) > 2 else today.isoformat()
LABEL = {'/alysion/ko.html': '한국어 (ko.html)', '/alysion': '일본어 (메인)',
         '/alysion/': '일본어 (메인)', '/alysion/index.html': '일본어 (메인)',
         '/alysion/en.html': '영어 (en.html)'}


def get(path):
    req = urllib.request.Request(B + path, headers={'User-Agent': 'Mozilla/5.0'})
    return urllib.request.urlopen(req, timeout=30).read().decode()


def widget(n, total=0):
    # 대시보드 JS와 같은 매개변수(daily·total·offset)가 있어야 막대 위젯이 채워짐
    return json.loads(get(f'/load-widget?widget={n}&period-start={start}&period-end={end}&daily=false&total={total}&offset=0'))['html']


def strip(s):
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s))).strip()


REF = {'(unknown)': '직접 접속·알 수 없음', 't.co': 'X (t.co)', 'm.dcinside.com': '디시 (모바일)',
       'dcinside.com': '디시', 'gall.dcinside.com': '디시 (PC)'}


def hchart(h):
    """막대 위젯(유입 경로·국가 등) 행 → [{key, name, count}]"""
    rows = []
    for m in re.finditer(r'data-key="([^"]*)"(.*?)</div>', h, re.S):
        key = html.unescape(m.group(1))
        # 천 단위 구분자: 쉼표·공백·좁은 공백(1 097 등) 모두 허용
        cnt = re.findall(r'<span class="col-count">\s*(\d[\d,\s   ]*)</span>', m.group(2))
        if not cnt:
            continue
        name = re.search(r'class="cutoff">(.*?)</span>', m.group(2), re.S)
        name = strip(name.group(1)) if name else key
        if key.startswith('m.dcinside.com/') or key.startswith('gall.dcinside.com/'):
            name = '디시 글 ' + key.split('/', 1)[1]
        rows.append({'key': key, 'name': REF.get(key, name), 'count': int(re.sub(r'\D', '', cnt[-1]))})
    return rows


res = {'start': start, 'end': end,
       'fetched': datetime.datetime.now(KST).strftime('%Y-%m-%d %H:%M KST'),
       'note': '공개 대시보드는 1시간마다 갱신'}

# 페이지별 방문 (메인 HTML, 서버 렌더링)
main = get(f'/?period-start={start}&period-end={end}')
pages = []
for m in re.finditer(r'<tr id="(/[^"]*)"([^>]*)>', main):
    c = re.search(r'data-count="(\d+)"', m.group(2))
    if c:
        pages.append({'path': m.group(1), 'label': LABEL.get(m.group(1), m.group(1)), 'count': int(c.group(1))})
res['pages'] = pages

# 일별 방문 (Totals 위젯)
tot = html.unescape(widget(1))
m = re.search(r'data-stats="(\[.*?\])"', tot, re.S)
res['days'] = [{'day': d['day'], 'visits': d['daily']} for d in json.loads(m.group(1))] if m else []
res['total'] = sum(d['visits'] for d in res['days']) or sum(p['count'] for p in pages)

for key, n in [('referrers', 2), ('browsers', 4), ('systems', 5), ('locations', 6)]:
    res[key] = hchart(widget(n, res['total']))
CC = {'KR': '한국', 'JP': '일본', 'US': '미국', 'TW': '대만', 'CN': '중국', 'HK': '홍콩', 'CA': '캐나다',
      'GB': '영국', 'DE': '독일', 'FR': '프랑스', 'NL': '네덜란드', 'CH': '스위스', 'BY': '벨라루스',
      'AU': '호주', 'SG': '싱가포르', 'TH': '태국', 'PH': '필리핀', 'ID': '인도네시아', 'BR': '브라질', 'MX': '멕시코'}
for r in res['locations']:
    r['name'] = CC.get(r['key'], r['name'])

print(json.dumps(res, ensure_ascii=False, indent=1))
