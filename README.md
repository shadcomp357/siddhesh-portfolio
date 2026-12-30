# Siddhesh Patle, portfolio

**See it live: [shadcomp357.github.io/siddhesh-portfolio](https://shadcomp357.github.io/siddhesh-portfolio/)**

One page, one road. As you scroll, an anime version of me walks from a lake in the valley to a phone box on the hilltop. On the way he stops at a workshop (skills), at a place for each project, and at my certificates and awards. The hilltop has my contact details.

Built with React, TypeScript, Three.js and Vite. The result is a static site: plain files that any web host can serve.

## Run it

You need Node 20.19 or newer.

```sh
npm install
npm run dev      # opens a local address with live changes
npm run build    # writes the finished site to dist/
npm run preview  # serves dist/ to try the finished site
npm run check    # type check
```

## Change the words and links

Everything you read on the page is in `src/content.ts`.

| To change | Edit |
| --- | --- |
| The call button | `links.phone`, with country code and no spaces. While it is empty, the button says the number is coming soon and dials nothing. |
| Email, LinkedIn, GitHub | `links` |
| Summary, role, name | `intro` |
| Skills | `skills.items` and `skills.also` |
| Jobs and projects | `work` |
| Certificates, awards, education | `credentials` |
| Resume | Replace `public/Siddhesh_Patle_Resume.pdf` and keep its name |
| Photo on the welcome card | Replace `public/media/siddhesh-patle.webp` |

Page colours and text sizes are at the top of `src/styles.css`.

## Change the world

| File | What it holds |
| --- | --- |
| `src/world/route.ts` | Where the road runs, how it climbs, and where the stops are |
| `src/world/world.ts` | The camera for each stop, the light, and which landmark stands where |
| `src/world/landmarks.ts` | The workshop, data center, houses, library, desk, signpost, trophies and hilltop |
| `src/world/guide.ts` | The character: shape, clothes, hair, walk, wave and blink. His colours are in `look` |
| `src/world/land.ts` | Ground, lake, trees, grass, flowers, sky, mountains and clouds |
| `src/world/palette.ts` | Colours of the land and light along the road |
| `src/world/toon.ts` | The drawn look: flat light and shade, and ink lines |
| `src/stage.ts` | Scrolling: when he walks, stops, and shows a card |

To add a project, add it to `work` in `src/content.ts`, a stop to `STOPS_AT` in `route.ts`, a landmark to `LANDMARKS` and a camera to `SHOTS` in `world.ts`, and its picture's description to `views` in `src/content.ts`.

`npm run art` redraws the face, leaves and clouds from the drawings in `art/`. The stills in `public/media` (`stop-*.webp` and `start-*.webp`) are pictures of the scene itself. Take new ones after a big change to the world.

## Put it online

Every push to `main` rebuilds the site and puts it on GitHub Pages, through `.github/workflows/deploy.yml`. In the repository's settings, **Pages > Build and deployment > Source** has to be **GitHub Actions**.

With your own domain, change `SITE_URL` in that file, so link previews keep their picture.

## Search engines

The build writes what search engines need from `src/content.ts`, through `src/search.ts`: the page's address, a profile with the name, role and links, and `sitemap.xml`. This happens only when `SITE_URL` is set, as it is in `deploy.yml`.

- When you change the words, change `page.updated` in `src/content.ts` too.
- `page.googleTag` holds the code that shows Google Search Console the site is mine. Leave it in.

## Good to know

- Visitors who ask their device for less motion get still views with a soft fade in place of the walk.
- Without WebGL 2 the page shows every stop as a picture beside its words.
- The page lowers its own sharpness and detail when a device can't keep up.
- For another host, set `SITE_URL` when you build, so link previews find `share.jpg`: `SITE_URL=https://example.com/ npm run build`.

## Credits

Scene, character and drawings are made in code for this site. Font: Mona Sans (SIL Open Font License), through Fontsource. Technology symbols: Simple Icons (CC0); the names and marks belong to their owners.
