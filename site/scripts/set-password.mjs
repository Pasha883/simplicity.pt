// Задать или сменить пароль админки: npm run set-password
// Пишет в .env хэш пароля (сам пароль нигде не хранится) и секрет для сессий.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
      else rl.output.write('*'.repeat(s.length));
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const password = process.env.ADMIN_PASSWORD ?? (await ask('Новый пароль админки: '));
if (password.length < 10) {
  console.error('Пароль слишком короткий: нужно минимум 10 символов.');
  process.exit(1);
}
if (!process.env.ADMIN_PASSWORD) {
  const again = await ask('Повтори пароль: ');
  if (again !== password) {
    console.error('Пароли не совпали.');
    process.exit(1);
  }
}

const salt = crypto.randomBytes(16);
const hash = `scrypt$${salt.toString('base64url')}$${crypto.scryptSync(password, salt, 64).toString('base64url')}`;

const file = path.resolve('.env');
const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean) : [];
const set = (key, value) => {
  const i = lines.findIndex((l) => l.startsWith(key + '='));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
};
set('ADMIN_PASSWORD_HASH', hash);
// Новый секрет сессий = все старые входы (на других устройствах) сбрасываются.
set('SESSION_SECRET', crypto.randomBytes(32).toString('hex'));
fs.writeFileSync(file, lines.join('\n') + '\n', { mode: 0o600 });
console.log('Готово. Пароль сохранён в .env (в виде хэша). Все старые сессии сброшены.');
