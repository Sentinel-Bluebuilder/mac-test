// Encrypts or decrypts one file with the key in $BOXKEY (AES-256-GCM, key from scrypt). node box.cjs seal|open in out
const crypto = require('crypto');
const fs = require('fs');
const [mode, input, output] = process.argv.slice(2);
const pass = process.env.BOXKEY;
if (!pass || pass.length < 32) throw new Error('BOXKEY missing');
const data = fs.readFileSync(input);
if (mode === 'seal') {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(pass, salt, 32);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(data), c.final()]);
  fs.writeFileSync(output, Buffer.concat([salt, iv, c.getAuthTag(), body]));
} else if (mode === 'open') {
  const key = crypto.scryptSync(pass, data.subarray(0, 16), 32);
  const d = crypto.createDecipheriv('aes-256-gcm', key, data.subarray(16, 28));
  d.setAuthTag(data.subarray(28, 44));
  fs.writeFileSync(output, Buffer.concat([d.update(data.subarray(44)), d.final()]));
} else {
  throw new Error('seal or open');
}
