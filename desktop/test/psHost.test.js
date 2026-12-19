// PowerShell quente do detector de atividade (psHost.js). Só roda no
// Windows (job "desktop-windows" do test.yml); nos outros, pula.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const isWin = process.platform === 'win32';

test('psHost: roda scripts em sequência, aguenta "exit" e acentos', { skip: !isWin }, async () => {
  const psHost = require('../psHost');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-pshost-'));
  const a = path.join(dir, 'a.ps1');
  const b = path.join(dir, "b'aspas.ps1");
  // Com BOM: o Windows PowerShell 5.1 lê .ps1 sem BOM como ANSI (o texto
  // de verdade vem da central de mídia do Windows, não do script).
  fs.writeFileSync(a, "\uFEFFWrite-Output 'Canção do Ano'\nif ($true) { Write-Output 'null'; exit }\nWrite-Output 'nunca'\n", 'utf-8');
  fs.writeFileSync(b, "if (-not ('PcTest.U' -as [type])) { Add-Type -Namespace PcTest -Name U -MemberDefinition 'public static int Dois() { return 2; }' }\n[PcTest.U]::Dois()\n", 'utf-8');
  try {
    const first = await psHost.runScript(a);
    assert.ok(first != null, 'o PowerShell quente deveria responder');
    assert.deepStrictEqual(first.trim().split(/\r?\n/), ['Canção do Ano', 'null']);
    // Depois do "exit" o mesmo PowerShell continua vivo e rápido.
    const t0 = Date.now();
    const [x, y, z] = await Promise.all([psHost.runScript(b), psHost.runScript(b), psHost.runScript(a)]);
    assert.strictEqual(x.trim(), '2');
    assert.strictEqual(y.trim(), '2');
    assert.ok(z.includes('Canção do Ano'));
    assert.ok(Date.now() - t0 < 3000, `3 consultas levaram ${Date.now() - t0} ms`);
  } finally {
    psHost.shutdown();
  }
});
