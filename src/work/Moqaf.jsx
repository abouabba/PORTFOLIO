import { useState } from 'react'
import { LINKS, SERVICES } from '../data.js'

export default function Moqaf() {
  const [open, setOpen] = useState('company')
  return (
    <section className="moqaf" onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen('company')}>
      <div className="head">
        <h2>Moqaf</h2>
        <div>
          <p>A marketplace where people and companies in Morocco find and book local workers. Four of us built it as our ft_transcendence, the last project of the 42 common core.</p>
          <p>React in front, seven Spring Boot services behind one gateway. <a href={LINKS.moqaf}>Read the code</a></p>
        </div>
      </div>
      <div className="map">
        <div className="gate">Gateway</div>
        <ul>
          {SERVICES.map((s) => (
            <li key={s.id} className={(s.mine ? 'mine ' : '') + (open === s.id ? 'on' : '')} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(s.id)}>
              <button aria-expanded={open === s.id} onClick={() => setOpen(s.id)} onFocus={() => setOpen(s.id)}>{s.id}</button>
              <div className="info">
                <b>{s.owner}</b>
                <p>{s.text}</p>
              </div>
              <i aria-hidden="true">PostgreSQL</i>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
