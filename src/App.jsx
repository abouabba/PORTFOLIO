import { useEffect, useRef, useState } from 'react'
import { on, onFrame, sig, calm } from './signals.js'
import { FINISHES, NAMES, current } from './finish.js'
import { LAYERS, LINKS, MORE, PATH, SPECS } from './data.js'
import Wake from './Wake.jsx'
import Name from './Name.jsx'
import Moqaf from './work/Moqaf.jsx'
import Cub3D from './work/Cub3D.jsx'
import Minishell from './work/Minishell.jsx'
import Webserv from './work/Webserv.jsx'
import Inception from './work/Inception.jsx'
import Nav from './Nav.jsx'
import Clock from './Clock.jsx'

const clamp = (v) => Math.min(1, Math.max(0, v))

export default function App() {
  const [finish, setFinish] = useState('orange')
  const canvas = useRef(), stack = useRef(), work = useRef()

  useEffect(() => {
    current.name = finish
    document.documentElement.dataset.finish = finish
    document.querySelector('meta[name=theme-color]').content = FINISHES[finish].deep
  }, [finish])

  useEffect(() => on('shake', () => setFinish((f) => NAMES[(NAMES.indexOf(f) + 1) % NAMES.length])), [])

  // Tell the 3D scene where the visitor is in the story
  useEffect(() => {
    const blocks = [...stack.current.children]
    const stage = () => {
      const vh = innerHeight
      const st = stack.current.getBoundingClientRect(), wk = work.current.getBoundingClientRect()
      const atEnd = wk.bottom < vh
      let active = 0, best = Infinity
      blocks.slice(1).forEach((b, i) => {
        const r = b.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - vh / 2)
        if (d < best) { best = d; active = i }
      })
      const explode = atEnd ? 0 : clamp((vh * 0.75 - st.top) / (vh * 0.9))
      // Only the contact section stands on the full colour. It changes while the work covers it.
      document.documentElement.dataset.ground = wk.top <= 0 ? 'field' : 'deep'
      return { hidden: wk.top <= 0 && wk.bottom >= vh, mode: atEnd ? 'end' : 'story', explode, active }
    }
    let stop = () => {}, dead = false
    const offGround = onFrame(stage) // keeps the ground right even without WebGL
    import('./scene.js')
      .then(({ mountScene }) => { if (!dead) stop = mountScene(canvas.current, stage) })
      .catch(() => document.documentElement.classList.add('no-gl'))
    return () => { dead = true; stop(); offGround() }
  }, [])

  return (
    <>
      <div className="ground" aria-hidden="true" />
      <canvas ref={canvas} className="scene" role="img" aria-label="A laptop whose screen shows live code about your pointer. While you scroll, it lands on a rack of five servers, one for each part of the stack." />
      <Wake />

      <a className="skip" href="#work">Skip to the work</a>
      <Nav><Finishes value={finish} set={setFinish} /></Nav>

      <main>
        <section className="hero" id="top" data-tone="field">
          <Name />
          <div className="pitch">
            <p>Full-stack developer. I build the interface, the service behind it and the server underneath.</p>
          </div>
          <div className="act">
            <p className="now">Available now, 4 to 6 months, remote.</p>
            <a className="btn" href="#work">See the work</a>
            <a className="btn line" href={LINKS.cv} download>Download CV</a>
          </div>
        </section>

        <section className="stack" id="stack" ref={stack} data-tone="field">
          <div className="layer open"><h2>The full stack under every screen.</h2></div>
          {LAYERS.map((l) => (
            <div className="layer" key={l.name}>
              <div>
                <h3>{l.name}</h3>
                <p className="tools">{l.tools}</p>
                <p>{l.text}</p>
              </div>
            </div>
          ))}
        </section>

        <div className="work" id="work" ref={work}>
          <Moqaf />
          <Cub3D finish={finish} />
          <div className="pair">
            <Minishell />
            <Webserv />
          </div>
          <Inception />
          <section className="more" data-tone="field">
            <h2>Also from the 42 curriculum</h2>
            <ul>
              {MORE.map(([n, d, href]) => (
                <li key={n}><a href={href}><b>{n}</b><span>{d}</span></a></li>
              ))}
            </ul>
          </section>
          <section className="about" id="about" data-tone="field">
            <div className="head">
              <h2>About</h2>
              <div>
                <p>I am a software engineering student at 1337, the 42 Network school in Khouribga, Morocco. There are no lectures there: you get a project, you build it, and other students review your code line by line.</p>
                <p>That is how I went from writing my own printf in C to building a full platform in a team of four. I like knowing what happens under the tool I am using.</p>
              </div>
            </div>
            <ol>
              {PATH.map(([y, t]) => <li key={y}><h3>{y}</h3><p>{t}</p></li>)}
            </ol>
          </section>
          <section className="specs" id="specs">
            <h2>Tech specs</h2>
            <dl>
              {SPECS.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
          </section>
        </div>

        <section className="end" id="contact">
          <div>
            <h2>Looking for a <span className="keep">full-stack</span> intern?</h2>
            <p>I am available now for a 4 to 6 month internship, remote. I can start on your frontend, your API or your containers.</p>
            <Clock />
            <Email />
            <p className="links">
              <a href={LINKS.linkedin}>LinkedIn</a>
              <a href={LINKS.github}>GitHub</a>
              <a href={LINKS.cv} target="_blank" rel="noopener">CV (PDF)</a>
            </p>
          </div>
        </section>
      </main>
      <footer>
        <p>Abdessamad Bouabbadi, Khouribga, Morocco</p>
        <p>Built with React and three.js. <a href={LINKS.github + '/PORTFOLIO'}>Source code</a></p>
        <a href="#top">Back to top</a>
      </footer>
    </>
  )
}

function Finishes({ value, set }) {
  return (
    <fieldset className="finishes">
      <legend>Finish</legend>
      {NAMES.map((n) => (
        <label key={n} title={FINISHES[n].label}>
          <input type="radio" name="finish" checked={value === n} onChange={() => set(n)} aria-label={FINISHES[n].label} />
          <i style={{ background: FINISHES[n].field }} />
        </label>
      ))}
    </fieldset>
  )
}

function Email() {
  const [copied, setCopied] = useState(false)
  const ref = useRef()
  // The address leans away from the direction of the pointer
  useEffect(() => calm ? undefined : onFrame(() => { ref.current.style.transform = `skewX(${Math.max(-14, Math.min(14, -sig.vx * 7))}deg)` }), [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(LINKS.email); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { location.href = 'mailto:' + LINKS.email }
  }
  return (
    <div className="mail">
      <a ref={ref} href={'mailto:' + LINKS.email}>{LINKS.email.split('@')[0]}<wbr />@gmail.com</a>
      <button className="btn" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span></button>
    </div>
  )
}
