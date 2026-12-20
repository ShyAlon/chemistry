"""Copilot CLI 1.0.129 transport regression. Synthetic loopback only, no GitHub sign-in or request.

Run: python3 scripts/test-homework-cli-transport.py /absolute/path/to/copilot
The CLI needs its usual Node runtime on PATH when using the npm launcher.
"""
import http.server
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading

ARGV_MARKER = 'ARGUMENT_ONLY_TRANSPORT_9B22'
STDIN_MARKER = 'STDIN_ONLY_TRANSPORT_9B22'
REPLY = 'Synthetic loopback reply.'
REQUESTS = []

class LocalEndpoint(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_data(self, body, content_type):
        payload = body.encode()
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        self.send_data(json.dumps({'object': 'list', 'data': [{'id': 'gpt-4.1', 'object': 'model'}]}), 'application/json')

    def do_POST(self):
        size = int(self.headers['Content-Length'])
        if not 0 < size <= 1024 * 1024:
            self.send_error(413)
            return
        request = json.loads(self.rfile.read(size))
        REQUESTS.append((self.path, request))
        response = {'id': 'chatcmpl-loopback', 'object': 'chat.completion.chunk', 'created': 1760000000, 'model': 'gpt-4.1'}
        if request.get('stream'):
            deltas = [({'role': 'assistant'}, None), ({'content': REPLY}, None), ({}, 'stop')]
            body = ''.join('data: ' + json.dumps(dict(response, choices=[{'index': 0, 'delta': delta, 'finish_reason': reason}])) + '\n\n' for delta, reason in deltas)
            self.send_data(body + 'data: [DONE]\n\n', 'text/event-stream')
        else:
            self.send_data(json.dumps(dict(response, object='chat.completion', choices=[{'index': 0, 'message': {'role': 'assistant', 'content': REPLY}, 'finish_reason': 'stop'}])), 'application/json')

def main():
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_absolute():
        raise SystemExit(__doc__)
    cli = sys.argv[1]
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), LocalEndpoint)
    worker = threading.Thread(target=server.serve_forever)
    worker.start()
    try:
        with tempfile.TemporaryDirectory(prefix='spectra-loopback-transport-') as root:
            base = Path(root)
            home, cwd = base / 'home', base / 'scratch'
            home.mkdir()
            cwd.mkdir()
            blocked_proxy = 'http://127.0.0.1:9'
            env = dict(HOME=str(home), PATH=os.environ['PATH'], COPILOT_HOME=str(home / '.copilot'),
                       COPILOT_OFFLINE='true', COPILOT_PROVIDER_BASE_URL=f'http://127.0.0.1:{server.server_port}/v1',
                       COPILOT_PROVIDER_TYPE='openai', COPILOT_PROVIDER_API_KEY='synthetic-loopback-key',
                       COPILOT_MODEL='gpt-4.1', TERM='dumb', LANG='C.UTF-8', HTTP_PROXY=blocked_proxy,
                       HTTPS_PROXY=blocked_proxy, ALL_PROXY=blocked_proxy, NO_PROXY='localhost,127.0.0.1')
            version = subprocess.run([cli, '--no-auto-update', '--version'], cwd=cwd, env=env, capture_output=True, text=True, timeout=10)
            assert version.returncode == 0 and '1.0.129.' in version.stdout, version.stdout
            common = [cli, '--silent', '--no-color', '--no-auto-update', '--no-custom-instructions',
                      '--disable-builtin-mcps', '--disable-client-telemetry', '--sync-session=off', '--available-tools=ask_user',
                      '--no-ask-user', '--deny-tool=ask_user', '--disallow-temp-dir', '--trust-folder', '--stream=off']
            modes = [('argument and stdin', ['--output-format=text', '--prompt', ARGV_MARKER], (True, False)),
                     ('stdin only', ['--output-format=text'], (False, True)),
                     ('stdin only with JSONL output', ['--output-format=json'], (False, True))]
            for name, args, expected in modes:
                REQUESTS.clear()
                run = subprocess.run(common + args, cwd=cwd, env=env, input=STDIN_MARKER, text=True, capture_output=True, timeout=25)
                assert run.returncode == 0, (name, run.stderr[:400])
                assert len(REQUESTS) == 1 and REQUESTS[0][0] == '/v1/chat/completions', name
                messages = [m.get('content') for m in REQUESTS[0][1]['messages'] if m['role'] == 'user']
                user = json.dumps(messages)
                assert (ARGV_MARKER in user, STDIN_MARKER in user) == expected, name
                assert REPLY in run.stdout, name
                if '--output-format=json' in args:
                    records = [json.loads(line) for line in run.stdout.splitlines() if line.strip()]
                    visible = [event.get('data', {}).get('content') for event in records if event.get('type') == 'assistant.message']
                    assert visible == [REPLY], [event.get('type') for event in records]
                print(f'PASS {name}: one synthetic loopback request; marker routing {expected}')
    finally:
        server.shutdown()
        worker.join()
        server.server_close()

if __name__ == '__main__':
    main()
