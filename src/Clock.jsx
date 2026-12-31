import { useEffect, useState } from 'react'

// Morocco has been on GMT all year since 20 September 2026. Browsers with older time zone data still
// say GMT+1 for Africa/Casablanca, so UTC is used here.
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })

// A remote team first wants to know how far apart the working hours are
export default function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id) }, [])
  return <p className="clock">It is {time.format(now)} here in Khouribga (GMT).</p>
}
