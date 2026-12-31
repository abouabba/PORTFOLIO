import { useEffect, useRef, useState } from 'react'
import { LINKS } from './data.js'

const ITEMS = [['stack', 'Stack'], ['work', 'Work'], ['about', 'About'], ['specs', 'Specs'], ['contact', 'Contact']]

export default function Nav({ children }) {
  const [open, setOpen] = useState(false), [here, setHere] = useState(''), button = useRef()

  useEffect(() => {
    // The last section whose top has passed the middle of the screen. "work" also contains about and specs.
    const find = () => {
      let id = ''
      for (const [k] of ITEMS) if (document.getElementById(k).getBoundingClientRect().top < innerHeight / 2) id = k
      setHere(id)
    }
    find()
    addEventListener('scroll', find, { passive: true })
    return () => removeEventListener('scroll', find)
  }, [])

  useEffect(() => {
    if (!open) return
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); button.current.focus() } }
    const out = (e) => { if (!e.target.closest('.nav')) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', out)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out) }
  }, [open])

  return (
    <header className={'nav' + (open ? ' opened' : '')}>
      <a className="me" href="#top">Abdessamad <span>Bouabbadi</span></a>
      <nav id="menu" aria-label="Main" onClick={(e) => e.target.closest('a') && setOpen(false)}>
        {ITEMS.map(([id, t]) => <a key={id} href={'#' + id} aria-current={here === id ? 'true' : undefined}>{t}</a>)}
        <a href={LINKS.cv} target="_blank" rel="noopener">CV</a>
      </nav>
      {children}
      <button ref={button} className="menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    </header>
  )
}
