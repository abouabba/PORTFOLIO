import { LINKS } from '../data.js'
import Meta from './Meta.jsx'

const BOXES = [
  ['NGINX', '443', 'The only door. TLS 1.2 and 1.3, then PHP requests go to the next box.'],
  ['WordPress', '9000', 'PHP-FPM, reachable only from inside the network.'],
  ['MariaDB', '3306', 'The database, with its files on a volume that outlives the container.'],
]
export default function Inception() {
  return (
    <section className="inc">
      <div className="head">
        <h2>Inception</h2>
        <p>Three containers, each from a Dockerfile I wrote, one private network. I did this one alone. <a href={LINKS.inception}>Read the code</a></p>
      </div>
      <Meta items={[['Team', 'Solo'], ['Year', '2026'], ['Built with', 'Docker, Compose, NGINX, WordPress, MariaDB']]} />
      <ol>
        {BOXES.map(([n, p, t]) => (
          <li key={n}><span className="port">{p}</span><div><h3>{n}</h3><p>{t}</p></div></li>
        ))}
      </ol>
    </section>
  )
}
