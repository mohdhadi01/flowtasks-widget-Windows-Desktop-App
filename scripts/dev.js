const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const electronBin = path.join(root, 'node_modules', 'electron', 'cli.js');

function spawnNode(script, args, env = process.env) {
  return spawn(process.execPath, [script, ...args], {
    cwd: root,
    stdio: 'inherit',
    env,
    windowsHide: false,
  });
}

const vite = spawnNode(viteBin, []);
let electron = null;

function shutdown(code = 0) {
  if (electron && !electron.killed) electron.kill();
  if (vite && !vite.killed) vite.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

vite.on('error', (err) => {
  console.error('Failed to start Vite:', err.message);
  shutdown(1);
});

async function waitForVite() {
  const waitOn = require('wait-on');
  await waitOn({
    resources: ['http://localhost:5173'],
    timeout: 60000,
    interval: 200,
  });
}

waitForVite()
  .then(() => {
    electron = spawnNode(electronBin, ['.'], {
      ...process.env,
      NODE_ENV: 'development',
    });

    electron.on('error', (err) => {
      console.error('Failed to start Electron:', err.message);
      shutdown(1);
    });

    electron.on('close', (code) => shutdown(code ?? 0));
  })
  .catch((err) => {
    console.error('Vite did not start in time:', err.message);
    shutdown(1);
  });
