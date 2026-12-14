// Mede a barra superior em varias larguras e confere o atalho Ctrl K.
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
  const out = [];
  for (const w of [1440, 1280, 1100, 1024, 820, 700, 390]) {
    await page.setViewport({ width: w, height: 900 });
    await page.goto('https://nyxplayer-nine.vercel.app/inicio', { waitUntil: 'networkidle2', timeout: 90000 });
    await new Promise((r) => setTimeout(r, 1800));
    const info = await page.evaluate(() => {
      const header = document.querySelector('header');
      const nav = header?.querySelector('nav');
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        headerWidth: header ? Math.round(header.getBoundingClientRect().width) : null,
        navScroll: nav ? Math.round(nav.scrollWidth) : null,
        navBox: nav ? Math.round(nav.clientWidth) : null,
        ctrlK: document.body.innerText.includes('Ctrl K'),
        search: !!document.querySelector('[aria-label="Pesquisar"]'),
      };
    });
    out.push({ w, ...info });
    if (w === 1024) await page.screenshot({ path: path.join(os.tmpdir(), 'header-1024.png'), clip: { x: 0, y: 0, width: 1024, height: 120 } });
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
