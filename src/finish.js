// A finish colours the page and everything in the 3D scene. Same values as styles.css.
// `field` is for what matters most, `live` only for "available now" and a few keycaps.
export const FINISHES = {
  orange: { label: 'Orange', field: '#ff5a1f', ink: '#1f0a00', deep: '#1a0c06', pale: '#ffe3d5', live: '#2fc976', shade: '#54382b', body: '#f2ece4' },
  green: { label: 'Green', field: '#22c56b', ink: '#00210f', deep: '#031a10', pale: '#d5f6e2', live: '#ffc21a', shade: '#1c4a35', body: '#eef2ea' },
  yellow: { label: 'Yellow', field: '#ffc21a', ink: '#241800', deep: '#1b1304', pale: '#fff0c4', live: '#2fc976', shade: '#54431b', body: '#f5f0e2' },
}
export const NAMES = Object.keys(FINISHES)
export const current = { name: 'orange' }
