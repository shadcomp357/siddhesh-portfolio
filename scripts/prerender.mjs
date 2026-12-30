// Puts the finished words into dist/index.html, so the page reads at once and search engines see it.
import { readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs'
const at = (p) => new URL('../' + p, import.meta.url)
const { render } = await import(at('.prerender/prerender.js'))
const { html, page, head, sitemap } = render()
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
// Set SITE_URL (for example https://example.com/) when the address is known, so link previews find the picture
// and search engines get the page's address, the profile data and a sitemap.
const site = process.env.SITE_URL ? process.env.SITE_URL.replace(/\/?$/, '/') : './'
const fonts = readdirSync(at('dist/assets')).filter((f) => /latin-wdth-normal.*woff2$/.test(f) && !/ext/.test(f))
let out = readFileSync(at('dist/index.html'), 'utf8')
out = out.replaceAll('%TITLE%', esc(page.title)).replaceAll('%DESCRIPTION%', esc(page.description)).replaceAll('%SITE%', site)
out = out.replace('<!--app-->', () => html)
out = out.replace('</title>', () => '</title>\n    ' + fonts.map((f) => `<link rel="preload" href="./assets/${f}" as="font" type="font/woff2" crossorigin />`).join('\n    '))
if (process.env.SITE_URL) {
  out = out.replace('</head>', () => head(site).map((l) => `  ${l}\n  `).join('') + '</head>')
  writeFileSync(at('dist/sitemap.xml'), sitemap(site))
}
writeFileSync(at('dist/index.html'), out)
rmSync(at('.prerender'), { recursive: true, force: true })
console.log('Prerendered', out.length, 'characters of HTML')
