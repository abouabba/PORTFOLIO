import { useEffect, useState } from 'react'
import { LINKS } from '../data.js'
import Meta from './Meta.jsx'
import { calm } from '../signals.js'

const REQS = {
  'GET /': { route: 'location /, index.html', work: 'Read the file', res: '200 OK', body: 'index.html' },
  'GET /cgi-bin/hello.py': { route: 'location /cgi-bin', work: 'fork, execve, read the pipe', res: '200 OK', body: 'output of hello.py', mine: true },
  'GET /cgi-bin/slow.py': { route: 'location /cgi-bin', work: 'No answer after 5 s, kill the process', res: '504', body: 'CGI timeout', mine: true },
  'GET /nowhere': { route: 'no such file', work: 'Load the error page', res: '404 Not Found', body: 'errors/404.html' },
}

export default function Webserv() {
  const [req, setReq] = useState('GET /cgi-bin/hello.py'), [at, setAt] = useState(4)
  const r = REQS[req]
  useEffect(() => {
    if (at >= 4) return
    const id = setTimeout(() => setAt(at + 1), 420)
    return () => clearTimeout(id)
  }, [at])
  const send = (k) => { setReq(k); setAt(calm ? 4 : 0) }
  const steps = [['epoll_wait', 'A socket is ready'], ['Parse', req + ' HTTP/1.1'], ['Route', r.route], [r.mine ? 'CGI' : 'Handle', r.work], [r.res, r.body]]
  return (
    <section className="web" data-tone="field">
      <h2>Webserv</h2>
      <p>An HTTP/1.1 server in C++98, built by three. I worked on the config file, the routing and the CGI. <a href={LINKS.webserv}>Read the code</a></p>
      <Meta items={[['Team', '3 people'], ['Year', '2026'], ['Built with', 'C++98, sockets, epoll']]} />
      <div className="reqs" role="group" aria-label="Send a request">
        {Object.keys(REQS).map((k) => <button key={k} aria-pressed={k === req} onClick={() => send(k)}>{k}</button>)}
      </div>
      <ol>
        {steps.map(([a, b], i) => <li key={i} className={i <= at ? 'on' : ''}><b>{a}</b><span>{b}</span></li>)}
      </ol>
    </section>
  )
}
