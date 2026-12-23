"""파이어폭스·WebKitGTK 시험. 사용: run.py ff|wk 언어파일,.. 너비,.. 0|1|2"""
import os
import sys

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
d.set_script_timeout(900)
try:
    d.command_executor.client_config.timeout = 900
except Exception:
    d.command_executor._client_config.timeout = 900
d.set_window_size(2000, 1300)
d.get('http://localhost:8101/__h')
for l in langs:
    try:
        r = d.execute_async_script(
            "const cb=arguments[arguments.length-1];"
            "run([arguments[0]],arguments[1],arguments[2]).then(cb,e=>cb({n:-1,f:[String(e)]}))", l, widths, func)
        print(br, l, '시험', r['n'], '실패', len(r['f']))
        print('\n'.join('  ' + x for x in r['f'][:25]), flush=True)
    except Exception as e:
        print(br, l, '중단', str(e)[:200], flush=True)
d.quit()
