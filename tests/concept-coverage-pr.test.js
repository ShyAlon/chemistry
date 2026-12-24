import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const isPullRequest = process.env.GITHUB_EVENT_NAME === 'pull_request';

test('PR concept coverage checks changed prose against the verified merge parents', {skip: !isPullRequest && 'requires the pull_request event'}, () => {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  assert.ok(eventPath, 'GitHub PR event payload is required');
  const event = JSON.parse(readFileSync(eventPath, 'utf8'));
  const pins = [event.pull_request?.base?.sha, event.pull_request?.head?.sha];
  assert.ok(pins.every(sha => typeof sha === 'string' && /^[0-9a-f]{40}$/.test(sha)), 'GitHub PR event is missing exact base or head SHA');
  const root = fileURLToPath(new URL('../', import.meta.url));
  execFileSync(process.execPath, ['scripts/check-concept-coverage.mjs', '--github'], {
    cwd: root,
    env: {...process.env, PR_BASE_SHA: pins[0], PR_HEAD_SHA: pins[1]},
    stdio: 'inherit',
  });
});
