import { useState } from 'react'
import { DECISIONS, LINKS, SERVICES } from '../data.js'
import Meta from './Meta.jsx'
import dashboard from './moqaf-dashboard.webp'
import analytics from './moqaf-analytics.webp'
import bookings from './moqaf-bookings.webp'

const SCREENS = [
  ['Dashboard', dashboard, 'Company dashboard with total projects, active bookings, monthly spending and budget progress'],
  ['Analytics', analytics, 'Analytics page with spending over time, booking status and project budgets'],
  ['Bookings', bookings, 'Bookings table with worker, project, date, amount and status'],
]

// From ProjectExpenseService.java in the project
const CODE = `public List<ProjectExpense> getProjectExpenses(
        Long projectId,
        Long companyId) {

    if (projectRepository.findByIdAndCompanyId(
            projectId, companyId).isEmpty()) {
        throw new IllegalArgumentException("Project not found");
    }

    return expenseRepository.findByProjectIdAndCompanyId(
            projectId,
            companyId
    );
}`

export default function Moqaf() {
  const [open, setOpen] = useState('company'), [shot, setShot] = useState(0)
  return (
    <section className="moqaf" onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen('company')}>
      <div className="head">
        <h2>Moqaf</h2>
        <div>
          <p>A marketplace where people and companies in Morocco find and book local workers. Four of us built it as our ft_transcendence, the last project of the 42 common core.</p>
          <p>React in front, seven Spring Boot services behind one gateway. I own the company side, from the database to the screen. <a href={LINKS.moqaf}>Read the code</a></p>
        </div>
      </div>
      <Meta items={[['Role', 'Full-stack developer, company service'], ['Team', '4 people'], ['Year', '2026'], ['Built with', 'Java, Spring Boot, React, PostgreSQL, Docker']]} />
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
      <div className="shots">
        <div className="shotbar">
          <h3>The part I built</h3>
          <div role="group" aria-label="Choose a screen">
            {SCREENS.map(([n], i) => <button key={n} aria-pressed={i === shot} onClick={() => setShot(i)}>{n}</button>)}
          </div>
        </div>
        <img key={shot} src={SCREENS[shot][1]} alt={SCREENS[shot][2]} width="1800" height="1125" loading="lazy" />
        <p>The real company dashboard, running locally with sample data.</p>
      </div>
      <div className="how">
        <dl>
          {DECISIONS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>
        <figure>
          <pre tabIndex={0}><code>{CODE}</code></pre>
          <figcaption>Both lookups need the company id, so a guessed project id returns nothing. <a href={LINKS.moqaf + '/blob/main/backend/company-service/src/main/java/app/service/ProjectExpenseService.java'}>See the file</a></figcaption>
        </figure>
      </div>
    </section>
  )
}
