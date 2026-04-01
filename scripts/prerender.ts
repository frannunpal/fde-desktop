import Prerenderer from '@prerenderer/prerenderer';
import PuppeteerRenderer from '@prerenderer/renderer-puppeteer';
import { writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST = resolve(ROOT, 'dist');

function findChromeExecutable(): string | undefined {
  if (process.env.CHROME_PATH) {
    return process.env.CHROME_PATH;
  }

  const possiblePaths = [
    `${homedir()}/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome`,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];

  for (const path of possiblePaths) {
    if (existsSync(path)) {
      return path;
    }
  }

  return undefined;
}

async function prerender() {
  if (!existsSync(DIST)) {
    console.error('Error: dist/ directory not found. Run `bun run build` first.');
    process.exit(1);
  }

  const chromePath = findChromeExecutable();

  const prerenderer = new Prerenderer({
    staticDir: DIST,
    renderer: new PuppeteerRenderer({
      renderAfterDocumentEvent: 'prerender-ready',
      headless: true,
      renderAfterTime: 5000,
      launchOptions: {
        executablePath: chromePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      },
    }),
  });

  console.log('Starting prerender...');
  if (chromePath) {
    console.log(`Using Chrome at: ${chromePath}`);
  }

  try {
    await prerenderer.initialize();
    const renderedRoutes = await prerenderer.renderRoutes(['/']);

    for (const route of renderedRoutes) {
      const routePath =
        route.route === '/' ? 'index.html' : `${route.route.replace(/^\//, '')}.html`;

      writeFileSync(resolve(DIST, routePath), route.html);
      console.log(`Rendered: ${routePath}`);
    }

    await prerenderer.destroy();

    const baseUrl = 'https://frannunpal.github.io';
    const today = new Date().toISOString().split('T')[0];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

    writeFileSync(resolve(DIST, 'sitemap.xml'), sitemap);
    console.log('Generated: sitemap.xml');
    console.log('Prerender complete!');
  } catch (err) {
    console.error('Prerender failed:', err);
    await prerenderer.destroy();
    process.exit(1);
  }
}

prerender();
