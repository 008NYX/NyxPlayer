// Prints da landing e da home em JPEG (arquivos menores).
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
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  for (const [name, url] of [['landing', 'https://nyxplayer-nine.vercel.app/'], ['inicio', 'https://nyxplayer-nine.vercel.app/inicio']]) {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(os.tmpdir(), `v-${name}.jpg`), type: 'jpeg', quality: 62 });
    console.log(name, 'ok');
  }
  await browser.close();
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
