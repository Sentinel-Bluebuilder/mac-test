// Every page of the app, with a new wallet, at two window sizes, dark and light: a picture each, and a check
// that nothing reaches past the window's width.
import fs from 'node:fs'; import path from 'node:path';
import { start, stop, cli, ui, sleep, RIG } from './lib.mjs';
const P = 'p9'; const out = path.join(process.env.HOME, 'log', 'shots'); fs.mkdirSync(out, { recursive: true });
const src = fs.readFileSync(path.join(RIG, 'e.mjs'), 'utf8').split('\n').filter((l) => l.startsWith('await u.js(`(()=>{const root') || l.startsWith('window.__state=()')).join('\n');
const expr = src.slice(src.indexOf('`') + 1, src.lastIndexOf('`'));
const PAGES = ['overview', 'nodes', 'deploy-local', 'deploy-ssh', 'deploy-ssh-batch', 'usage', 'earnings', 'wallet', 'settings', 'manage-docker', 'network', 'cli', 'activity', 'on-chain-specs', 'system', 'help'];
let bad = 0;
try {
  await start(P); const w = await cli('wallet.get', 30000, P); if (!w.address) await cli('wallet.create', 200000, P);
  const u = await ui(P); await sleep(3000); await u.js(expr);
  const skip = () => u.js(`[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Skip')?.click()`); await skip();
  for (const [w2, h, theme] of [[1280, 720, 'dark'], [1024, 640, 'light']]) {
    await u.send('Emulation.setDeviceMetricsOverride', { width: w2, height: h, deviceScaleFactor: 1, mobile: false });
    await u.js(`document.documentElement.setAttribute('data-theme','${theme}')`);
    for (const page of PAGES) {
      await u.js(`window.__state().navigate({name:'${page}'})`); await sleep(1800); await skip();
      if (page === 'settings') await u.js(`document.querySelector('[aria-controls="settings-app"]')?.click()`), await sleep(600);
      const wide = await u.js(`document.documentElement.scrollWidth > innerWidth + 1 ? document.documentElement.scrollWidth : 0`);
      const err = await u.js(`document.body.innerText.includes('Something went wrong') || document.body.innerText.includes('Could not start the manager')`);
      if (wide || err) bad++;
      console.log(`${wide || err ? 'FAIL' : 'PASS'}  ${page} ${w2}x${h} ${theme}${wide ? ' wider than the window: ' + wide : ''}${err ? ' error screen' : ''}`);
      await u.shot(path.join(out, `${page}-${w2}-${theme}.png`));
    }
  }
} catch (e) { bad++; console.log('STOPPED', e.message); } finally { await stop(P); }
console.log(bad ? `${bad} problem(s)` : 'all passed'); process.exit(bad ? 1 : 0);
