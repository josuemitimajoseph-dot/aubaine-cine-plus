import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npm = isWindows ? 'npm.cmd' : 'npm';

const children = [];

function run(label, command, args, color) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], shell: isWindows && command === npm });
  const prefix = `\x1b[${color}m[${label}]\x1b[0m `;
  const pipe = (stream, target) => {
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      for (const line of chunk.split(/\r?\n/)) {
        if (line.trim()) target.write(prefix + line + '\n');
      }
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (code && code !== 0) {
      process.stderr.write(`${prefix}processus arrêté (code ${code})\n`);
    }
  });
  children.push(child);
  return child;
}

const envFile = ['--env-file-if-exists=.env'];
run('api', process.execPath, [...envFile, '--watch', 'server/index.mjs'], '33');
run('web', npm, ['run', 'dev:web'], '35');

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(0), 600);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', shutdown);
