import { hydrateRoot, createRoot } from 'react-dom/client'
import '@fontsource-variable/mona-sans/wdth.css'
import './styles.css'
import { App } from './App'

const el = document.getElementById('root')!
if (el.firstElementChild) hydrateRoot(el, <App />)
else createRoot(el).render(<App />)
