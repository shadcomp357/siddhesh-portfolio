import { renderToString } from 'react-dom/server'
import { App } from './App'
import { page } from './content'
import { head, sitemap } from './search'

/** The page as plain HTML, so it can be read before, or without, any script. */
export const render = () => ({ html: renderToString(<App />), page, head, sitemap })
