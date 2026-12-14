// Tira prints da landing e da home para conferir o visual.
const puppeteer = require('puppeteer-core');
const os = require('os');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  for (const [name, url] of [['landing', 'https://nyxplayer-nine.vercel.app/'], ['inicio', 'https://nyxplayer-nine.vercel.app/inicio']]) {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(os.tmpdir(), `v-${name}.png`) });
    console.log(name, 'ok');
  }
  const res = await page.goto('https://nyxplayer-nine.vercel.app/bg/cinema.jpg');
  console.log('cinema', res.status(), res.headers()['content-type']);
  await browser.close();
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
