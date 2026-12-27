import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { contact, credentials, intro, links, onward, skills, views, work } from './content'
import { badges, icons } from './icons'
import { stops } from './journey'
import { startStage, travelTo } from './stage'

const Out = ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => (
  <a href={href} className={className} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
)
const Mark = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fillRule="evenodd" />
  </svg>
)
const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12h15M13 5.5 19.5 12 13 18.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const go = (i: number) => (e: { preventDefault(): void }) => {
  if (travelTo(i)) e.preventDefault()
}

/** One stop on the road: its words on a card, and a picture of the place for the page without 3D. */
function Stop({ id, children, next = onward }: { id: string; children: ReactNode; next?: string | null }) {
  const i = stops.findIndex((s) => s.id === id)
  return (
    <section id={id} className="stop" aria-labelledby={`${id}-title`}>
      <img className="view" src={`./media/stop-${i}.webp`} alt={views[id]} width={1200} height={750} loading="lazy" />
      <div className="card" data-card>
        {children}
        {next && (
          <p className="onward">
            <a className="btn main" href={`#${stops[i + 1].id}`} onClick={go(i + 1)}>
              {next}
              <Arrow />
            </a>
          </p>
        )}
      </div>
    </section>
  )
}

export function App() {
  useEffect(() => startStage(), [])
  return (
    <>
      <div className="room" aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="./media/start-tall.webp" />
          <img src="./media/start-wide.webp" alt="" />
        </picture>
      </div>
      <div className="mist" aria-hidden="true" />

      <header className="top">
        <a href={links.resume} download="Siddhesh_Patle_Resume.pdf" className="resume" data-resume>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Resume
        </a>
        <nav className="trail" aria-label="Stops on the road">
          <i className="here" />
          {stops.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} onClick={go(i)} aria-label={s.label} style={{ '--i': i } as CSSProperties}>
              <i />
              <span aria-hidden="true">{s.label}</span>
            </a>
          ))}
        </nav>
      </header>

      <main className="stage">
        <Stop id="intro" next={intro.start}>
          <div className="who">
            <img src={intro.photo.src} alt={intro.photo.alt} width={880} height={1100} />
            <h1 id="intro-title">
              <small>{intro.hello} </small>
              {intro.name}
            </h1>
          </div>
          <p className="role">{intro.role}</p>
          <p className="text">{intro.text}</p>
        </Stop>

        <Stop id="skills">
          <h2 id="skills-title">{skills.heading}</h2>
          <p className="text">{skills.text}</p>
          <ul className="tools">
            {skills.items.map((s) => (
              <li key={s.name}>
                <Mark d={icons[s.icon]} />
                {s.name}
              </li>
            ))}
          </ul>
          <p className="also">
            <strong>{skills.alsoLabel}</strong> {skills.also.join(', ')}
          </p>
        </Stop>

        {work.map((w) => (
          <Stop key={w.id} id={w.id}>
            <h2 id={`${w.id}-title`}>{w.title}</h2>
            <p className="role">
              {w.where}
              {w.when && <span>{w.when}</span>}
            </p>
            <p className="text">{w.text}</p>
            {w.projects && (
              <ul className="projects">
                {w.projects.map((c) => (
                  <li key={c.name}>
                    <Out href={c.href}>
                      <strong>{c.name}</strong>
                      <span>{c.text}</span>
                    </Out>
                  </li>
                ))}
              </ul>
            )}
          </Stop>
        ))}

        <Stop id={credentials.id}>
          <h2 id="credentials-title">{credentials.heading}</h2>
          <ul className="honours">
            {credentials.groups.map((g) => (
              <li key={g.title}>
                <Mark d={badges[g.icon]} />
                <div>
                  <h3>{g.title}</h3>
                  {g.lines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Stop>

        <Stop id={contact.id} next={null}>
          <h2 id="contact-title">{contact.heading}</h2>
          <p className="text">{contact.text}</p>
          {links.phone ? (
            <a className="btn main call" href={`tel:${links.phone}`}>
              {contact.call}
              <span>{links.phone}</span>
            </a>
          ) : (
            <p className="btn call soon">
              {contact.call}
              <span>{contact.callSoon}</span>
            </p>
          )}
          <a className="email" href={`mailto:${links.email}`}>{links.email}</a>
          <p className="more">
            <Out href={links.linkedin} className="btn">LinkedIn</Out>
            <Out href={links.github} className="btn">GitHub: siddh9001</Out>
            <Out href={links.githubSecond} className="btn">GitHub: shadcomp357</Out>
          </p>
          <a className="again" href="#intro" onClick={go(0)}>{contact.again}</a>
        </Stop>
      </main>
      <div className="track" aria-hidden="true" />
    </>
  )
}
