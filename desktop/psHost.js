// PowerShell "quente" pro detector de atividade (Windows).
//
// ECONOMIA DE CPU: abrir um powershell.exe novo custa ~0,5-1 s de CPU
// (carregar o .NET, o PowerShell e os módulos) — e o detector fazia isso
// a cada 2 s com o Spotify aberto (música tocando) e a cada verificação
// de "janela visível" com jogo aberto. Agora um PowerShell só fica aberto
// enquanto é usado e recebe os scripts pela entrada padrão: cada
// consulta custa só o script em si (alguns milissegundos).
//
// - Abre na primeira consulta; fecha sozinho depois de IDLE_MS sem uso
//   (não fica ocupando memória à toa sem Spotify/jogo aberto).
// - Uma consulta por vez (fila); cada uma tem prazo. Travou/morreu: mata,
//   devolve null e a próxima consulta abre outro.
// - Quem chama cai no jeito antigo (um powershell por consulta) quando
//   isto devolve null — ver activityDetector.js.
const { spawn } = require('child_process');

const IDLE_MS = 60_000;
const TIMEOUT_MS = 8_000;
const MAX_OUT = 2 * 1024 * 1024;

let proc = null;
let buf = '';
let current = null; // { id, resolve, timer }
const queue = [];
let seq = 0;
let idleTimer = null;
let failures = 0;
let disabledUntil = 0;

function kill() {
  const p = proc;
  proc = null;
  buf = '';
  if (p) { try { p.stdin.end(); } catch { /* fechado */ } try { p.kill(); } catch { /* já morreu */ } }
}

function finish(text) {
  const c = current;
  current = null;
  if (c) { clearTimeout(c.timer); c.resolve(text); }
  pump();
}

function onData(chunk) {
  buf += chunk;
  if (buf.length > MAX_OUT) { kill(); finish(null); return; }
  const c = current;
  if (!c) { buf = ''; return; }
  const begin = `<<PC-BEGIN-${c.id}>>`;
  const end = `<<PC-END-${c.id}>>`;
  const e = buf.indexOf(end);
  if (e < 0) return;
  const b = buf.indexOf(begin);
  const text = b >= 0 && b < e ? buf.slice(b + begin.length, e) : '';
  buf = buf.slice(e + end.length);
  failures = 0;
  finish(text.replace(/^\r?\n/, ''));
}

function start() {
  const p = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '-'], {
    windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  });
  proc = p;
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', onData);
  p.on('error', () => { if (proc === p) { proc = null; finish(null); } });
  p.on('exit', () => {
    if (proc !== p) return;
    proc = null;
    if (current) finish(null);
  });
  // Saída em UTF-8 (acentos do nome da música).
  try { p.stdin.write('[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $OutputEncoding = [System.Text.Encoding]::UTF8\n'); } catch { /* abaixo */ }
}

function pump() {
  if (current || !queue.length) return;
  const job = queue.shift();
  if (!proc) start();
  if (!proc) { job.resolve(null); pump(); return; }
  const id = ++seq;
  current = {
    id, resolve: job.resolve,
    timer: setTimeout(() => {
      // Travou: mata (a próxima abre outro) e conta a falha.
      failures += 1;
      if (failures >= 3) disabledUntil = Date.now() + 10 * 60_000;
      kill(); finish(null);
    }, TIMEOUT_MS),
  };
  // Tudo numa linha: & roda o .ps1 num escopo próprio (um "exit" dentro
  // dele não fecha este PowerShell); Out-String junta a saída antes do
  // marcador de fim, então a ordem é sempre a mesma.
  const file = job.file.replace(/'/g, "''");
  const line = `[Console]::Out.Write('<<PC-BEGIN-${id}>>'); try { & '${file}' 2>$null | Out-String -Width 4096 | ForEach-Object { [Console]::Out.Write($_) } } catch { }; [Console]::Out.WriteLine('<<PC-END-${id}>>'); [Console]::Out.Flush()\n`;
  try { proc.stdin.write(line); } catch { kill(); finish(null); }
}

/** Roda um .ps1 no PowerShell quente. Devolve o texto da saída, ou null (use o jeito antigo). */
function runScript(file) {
  if (process.platform !== 'win32' || Date.now() < disabledUntil) return Promise.resolve(null);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(kill, IDLE_MS);
  idleTimer.unref?.();
  return new Promise((resolve) => { queue.push({ file, resolve }); pump(); });
}

function shutdown() {
  clearTimeout(idleTimer);
  queue.splice(0).forEach((j) => j.resolve(null));
  kill();
  if (current) finish(null);
}

module.exports = { runScript, shutdown };
