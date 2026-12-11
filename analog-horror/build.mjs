// Monta o computador fictício (base: Win2000, de Wiesław Šoltés, usado com
// autorização dele) e copia o resultado pronto pra client/public/ah-computador/.
//   node analog-horror/build.mjs
// O endereço (ah-computador) é provisório: o jeito de chegar na página secreta
// ainda vai ser definido pelo dono. Nada da história fica aqui (repositório
// público); a história vai morar no servidor.
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'win2000');
const out = join(here, '..', 'client', 'public', 'ah-computador');
execFileSync(process.execPath, [join(src, 'scripts', 'build-pages.mjs')], { cwd: src, stdio: 'inherit' });
if (existsSync(out)) rmSync(out, { recursive: true, force: true });
cpSync(join(src, '_site'), out, { recursive: true });
rmSync(join(src, '_site'), { recursive: true, force: true });
console.log('Computador pronto em', out);
