"""시험용 서버: 저장소를 그대로 내보내되 html 앞에 오류 수집 코드를 넣고, 글 올리기와 통계는 막는다."""
import http.server
import os

ROOT = os.environ.get('ROOT', os.getcwd())
HERE = os.path.dirname(os.path.abspath(__file__))
HOOK = open(os.path.join(HERE, 'hook.html'), 'rb').read()


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/__h':
            body = open(os.path.join(HERE, 'harness.html'), 'rb').read()
        elif p.endswith('.html') or p == '/':
            f = ROOT + (p if p != '/' else '/index.html')
            if not os.path.exists(f):
                return self.send_error(404)
            body = open(f, 'rb').read()
            body = body.replace(b'<head>', b'<head>' + HOOK, 1).replace(b'gc.zgo.at', b'localhost:8102')
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


http.server.ThreadingHTTPServer.request_queue_size = 256  # 기본 5개면 파이어폭스가 그림을 한꺼번에 받을 때 연결이 끊겨 시험이 멈춘다
http.server.ThreadingHTTPServer(('', 8101), lambda *a: Handler(*a, directory=ROOT)).serve_forever()
