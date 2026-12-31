import { useRef, useState } from 'react'
import { LINKS } from '../data.js'
import Meta from './Meta.jsx'
import { run } from './shell.js'

export default function Minishell() {
  const [log, setLog] = useState(() => [{ cmd: 'ls projects | wc -l', out: run('ls projects | wc -l').out }])
  const [line, setLine] = useState('')
  const past = useRef({ list: [], at: 0 }), screen = useRef()

  const exec = (cmd) => {
    const r = run(cmd)
    if (cmd.trim()) past.current.list.push(cmd)
    past.current.at = past.current.list.length
    setLog((l) => (r.clear ? [] : [...l.slice(-30), { cmd, out: r.out }]))
    setLine('')
    requestAnimationFrame(() => { screen.current.scrollTop = 1e6 })
  }
  const key = (e) => {
    const h = past.current
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      h.at = Math.max(0, Math.min(h.list.length, h.at + (e.key === 'ArrowUp' ? -1 : 1)))
      setLine(h.list[h.at] || '')
    }
  }
  return (
    <section className="mini" data-tone="field">
      <h2>Minishell</h2>
      <p>A Bash-like shell in C, built by two. Parsing, pipes, redirections, heredocs, signals. This one is a small copy for your browser. <a href={LINKS.minishell}>Read the code</a></p>
      <Meta items={[['Team', '2 people'], ['Year', '2025'], ['Built with', 'C, POSIX']]} />
      <div className="term">
        <div className="screen" ref={screen} role="log" tabIndex={0} aria-label="Shell output">
          {log.map((l, i) => (<div key={i}><p><span>$</span> {l.cmd}</p>{l.out && <pre>{l.out}</pre>}</div>))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); exec(line) }}>
          <label htmlFor="cmd">$</label>
          <input id="cmd" value={line} onChange={(e) => setLine(e.target.value)} onKeyDown={key} placeholder="type a command" autoComplete="off" autoCapitalize="off" spellCheck="false" aria-label="Shell command" />
          <button>Run</button>
        </form>
      </div>
      <p className="try">
        {['cat about', 'grep -i docker specs', 'ls projects | sort', 'help'].map((c) => <button key={c} onClick={() => exec(c)}>{c}</button>)}
      </p>
    </section>
  )
}
