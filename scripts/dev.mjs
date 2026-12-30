import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npm = isWin ? 'npm.cmd' : 'npm';

const backend = spawn(npm, ['--prefix', 'backend', 'run', 'dev'], {
  stdio: 'inherit',
  shell: isWin,
});

const client = spawn(npm, ['--prefix', 'client', 'run', 'dev'], {
  stdio: 'inherit',
  shell: isWin,
});

function shutdown() {
  backend.kill('SIGINT');
  client.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
