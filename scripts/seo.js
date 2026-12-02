// Runs after `react-scripts build` (see "postbuild" in package.json).
//
// GitHub Pages only serves real files, so client-side routes like /lamps have no
// HTML of their own. This script writes build/<route>.html for each route,
// each with its own title, description, canonical URL, link-preview tags,
// and a plain-HTML copy of the page's text for crawlers that don't run
// JavaScript (React replaces it on load). It also writes the sitemap, and a
// redirect from /lamps to the lamps site.

const fs = require('fs');
const path = require('path');

const SITE = 'https://norakako.com';
const BUILD = path.join(__dirname, '..', 'build');
const today = new Date().toISOString().slice(0, 10);

const template = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ROUTES = [
  {
    path: '/contact',
    title: 'Contact — Nora Kako',
    description: 'Get in touch with Nora Kako, a product designer and lamp maker based in Brooklyn, NY.',
    image: `${SITE}/og-image.png`,
    body: `
      <main>
        <h1>Contact Nora Kako</h1>
        <p>Email: nora.i.kako@gmail.com</p>
        <p><a href="https://www.linkedin.com/in/norakako/">LinkedIn</a></p>
        <p><a href="/">Home</a></p>
      </main>`,
  },
];

function setAttr(html, selector, value) {
  // selector is the part before content=, e.g. 'name="description"'
  const re = new RegExp(`(<meta ${selector} content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`seo.js: tag not found: ${selector}`);
  return html.replace(re, `$1${esc(value)}$2`);
}

function renderRoute(r) {
  const url = SITE + r.path;
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(r.title)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  html = setAttr(html, 'name="description"', r.description);
  html = setAttr(html, 'property="og:title"', r.title);
  html = setAttr(html, 'property="og:description"', r.description);
  html = setAttr(html, 'property="og:url"', url);
  html = setAttr(html, 'property="og:image"', r.image);
  html = setAttr(html, 'name="twitter:title"', r.title);
  html = setAttr(html, 'name="twitter:description"', r.description);
  html = setAttr(html, 'name="twitter:image"', r.image);
  if (r.jsonld) {
    const block = `<script type="application/ld+json">${JSON.stringify(r.jsonld())}</script>`;
    html = html.replace('</head>', `${block}</head>`);
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${r.body.trim()}</div>`);
  return html;
}

// GitHub Pages serves /lamps from lamps.html with no redirect (a lamps/ folder
// would redirect to /lamps/ instead).
for (const r of ROUTES) {
  fs.writeFileSync(path.join(BUILD, `${r.path.slice(1)}.html`), renderRoute(r));
}

// Sitemap
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${today}</lastmod>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE}/contact</loc>
    <lastmod>${today}</lastmod>
    <priority>0.5</priority>
  </url>
</urlset>
`;
fs.writeFileSync(path.join(BUILD, 'sitemap.xml'), sitemap);

console.log(`seo.js: wrote ${ROUTES.map((r) => r.path.slice(1) + '.html').join(', ')} and sitemap.xml`);

// The lamps page moved to its own site. GitHub Pages can't send a 301, so this
// page forwards visitors and tells search engines where the page went.
const LAMPS_SITE = 'https://shizu.studio/';
fs.writeFileSync(
  path.join(BUILD, 'lamps.html'),
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Handmade Paper Lamps — Nora Kako</title>
  <link rel="canonical" href="${LAMPS_SITE}">
  <meta http-equiv="refresh" content="0; url=${LAMPS_SITE}">
  <meta property="og:title" content="Handmade Paper Lamps — Nora Kako, Brooklyn">
  <meta property="og:url" content="${LAMPS_SITE}">
  <meta property="og:image" content="${LAMPS_SITE}og-lamps.jpg">
</head>
<body><p>This page moved to <a href="${LAMPS_SITE}">shizu.studio</a>.</p></body>
</html>
`
);
