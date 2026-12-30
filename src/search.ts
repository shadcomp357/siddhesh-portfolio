// What search engines and link previews read about this page. Visitors don't see any of it.
// Everything comes from content.ts, so it says the same as the page. `site` is the page's full address, ending in "/".
import { credentials, intro, links, page, skills, views } from './content'

const text = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const meta = (key: 'name' | 'property', id: string, value: string) => `<meta ${key}="${id}" content="${text(value)}" />`

/** Google's profile page data: https://developers.google.com/search/docs/appearance/structured-data/profile-page */
const profile = (site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  '@id': site,
  url: site,
  name: page.title,
  inLanguage: 'en',
  dateCreated: page.created,
  dateModified: page.updated,
  mainEntity: {
    '@type': 'Person',
    '@id': `${site}#person`,
    name: intro.name,
    givenName: page.givenName,
    familyName: page.familyName,
    // The names on both GitHub accounts.
    alternateName: [links.github, links.githubSecond].map((l) => l.split('/').pop()),
    description: page.description,
    jobTitle: page.jobTitle,
    url: site,
    image: new URL(intro.photo.src, site).href,
    sameAs: [links.linkedin, links.github, links.githubSecond],
    worksFor: { '@type': 'Organization', name: page.employer },
    alumniOf: { '@type': 'CollegeOrUniversity', name: page.college },
    hasCredential: credentials.groups[0].lines.map((name) => ({
      '@type': 'EducationalOccupationalCredential',
      name: `ServiceNow ${name}`,
      credentialCategory: 'certification',
      recognizedBy: { '@type': 'Organization', name: 'ServiceNow' },
    })),
    knowsAbout: [...skills.items.map((s) => s.name), 'Telecom Network Inventory', 'Order Management', 'CMDB', 'ITSM'],
  },
})

/** Lines for the page's <head>. */
export const head = (site: string) =>
  [
    `<link rel="canonical" href="${text(site)}" />`,
    meta('name', 'robots', 'max-image-preview:large'),
    page.googleTag && meta('name', 'google-site-verification', page.googleTag),
    meta('property', 'og:url', site),
    meta('property', 'og:site_name', intro.name),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', views.intro),
    // "<" is escaped, so no word on the page can end the script early.
    `<script type="application/ld+json">${JSON.stringify(profile(site)).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean)

/** The list of addresses that search engines may visit: the page and the resume. */
export const sitemap = (site: string) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${text(site)}</loc><lastmod>${page.updated}</lastmod></url>
  <url><loc>${text(new URL(links.resume, site).href)}</loc></url>
</urlset>
`
