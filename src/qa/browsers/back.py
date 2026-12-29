"""파이어폭스·WebKitGTK 뒤로 가기 시험. 사용: BASE=http://localhost:8100/ back.py ff|wk (실행 환경은 run.py 와 같음)"""
import os
import sys
import time

from selenium import webdriver

BASE = os.environ.get('BASE', 'http://localhost:8100/')
if sys.argv[1] == 'ff':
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
fails, n = [], 0


def js(s):
    return d.execute_script(s)


def click(sel, i=0):
    # 진짜 클릭이어야 한다: 스크립트로 누르면 브라우저가 '사용자가 연 것이 아니다'라며 뒤로 가기에서 건너뛴다
    e = d.find_elements('css selector', sel)[i]
    js("const e=[...document.querySelectorAll(%r)][%d],r=e.getBoundingClientRect();if(r.top<120||r.bottom>innerHeight-60)e.scrollIntoView({block:'center'})" % (sel, i))
    time.sleep(.3)
    e.click()
    time.sleep(.5)


def back():
    d.back()
    time.sleep(.6)


def chk(name, want):
    global n
    n += 1
    got = js("""const q=s=>document.querySelector(s),r=q('#sim');return {lb:!q('#lb').hidden,sheet:!q('#scrim').hidden,
      hash:location.hash,y:Math.round(scrollY),sim:!!r&&!r.hidden,zoom:!!q('#sim .zoom'),sc:!!q('#sim .sc')}""")
    bad = {k: got[k] for k in want if (abs(got[k] - want[k]) > 3 if k == 'y' else got[k] != want[k])}
    if bad:
        fails.append('%s: %s (기대 %s)' % (name, bad, want))


def go(h):
    d.get('about:blank')
    d.get(BASE + 'ko.html' + h)
    time.sleep(1)
    js("const b=document.querySelector('#pu:not([hidden]) [data-pu]');if(b)b.click()")


for w in (390, 1280):
    d.set_window_size(w, 844)
    go('#cards')
    js("document.querySelectorAll('#cres [data-cardno]')[4].scrollIntoView({block:'center'})")
    time.sleep(.7)
    y = js('return Math.round(scrollY)')
    click('#cres [data-cardno]', 4)
    chk('카드 열기', {'lb': True})
    back()
    chk('카드 목록 뒤로', {'lb': False, 'hash': '#cards', 'y': y})
    go('')
    click('#tiers .tile', 1)
    h = js('return location.hash')
    for how in ('back', '#lb-x'):
        click('#sheet .cgrid .cimg', 2)
        chk('덱 카드 열기', {'lb': True, 'sheet': True})
        if how == 'back':
            back()
        else:
            click(how)
        chk('덱 카드 닫기 ' + how, {'lb': False, 'sheet': True, 'hash': h})
    back()
    chk('덱 닫기', {'lb': False, 'sheet': False, 'hash': ''})
    click('[data-sim]')
    click('#sim [data-x="start"]')
    click('#sim .sc [data-tapzoom]')
    chk('대전 카드 열기', {'zoom': True})
    back()
    chk('대전 카드 뒤로', {'sim': True, 'zoom': False, 'sc': True})
    back()
    chk('대전 나감', {'sim': False, 'hash': ''})
d.quit()
print(sys.argv[1], '시험', n, '실패', len(fails))
print('\n'.join(fails))
sys.exit(bool(fails))
