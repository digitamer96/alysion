"""파이어폭스·WebKitGTK 시험. 사용: run.py ff|wk 언어파일,.. 너비,.. 0|1|2"""
import os
import sys
import json
import time

from selenium import webdriver

br, langs, widths, func = sys.argv[1], sys.argv[2].split(','), [int(x) for x in sys.argv[3].split(',')], int(sys.argv[4])
if br == 'ff':
    from selenium.webdriver.firefox.options import Options
    from selenium.webdriver.firefox.service import Service
    o = Options()
    o.binary_location = os.environ.get('FIREFOX', '/usr/bin/firefox')
    o.add_argument('-headless')
    d = webdriver.Firefox(options=o, service=Service(os.environ.get('GECKODRIVER', '/usr/bin/geckodriver')))
else:
    from selenium.webdriver.webkitgtk.options import Options
    from selenium.webdriver.webkitgtk.service import Service
    o = Options()
    o.binary_location = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'
    o.add_argument('--automation')
    d = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver'))
d.set_window_size(2000, 1300)
for l in langs:  # 시험 장치(harness.html)가 진행 상황과 결과를 창 제목에 적는다
    d.get('about:blank')
    d.get('http://localhost:8101/__h#%s|%s|%d' % (l, ','.join(map(str, widths)), func))
    start = time.time()
    title = '##'
    while title.startswith('##') and time.time() - start < 1500:
        time.sleep(2)
        title = d.title or '##'
    try:
        r = json.loads(title.split('##')[0])
        print(br, l, '시험', r['n'], '실패', len(r['f']))
        print('\n'.join('  ' + x for x in r['f'][:25]), flush=True)
    except ValueError:
        print(br, l, '중단', title[:300], flush=True)
d.quit()
