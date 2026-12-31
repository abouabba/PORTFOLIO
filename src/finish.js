// A finish is the colour of the page and of everything in the 3D scene. Same values as styles.css.
export const FINISHES = {
  orange: { label: 'Orange', field: '#ff5a1f', ink: '#1f0a00', deep: '#260e05', pale: '#ffe3d5', band: '#0f7a45', body: '#f2ece4' },
  green: { label: 'Green', field: '#22c56b', ink: '#00210f', deep: '#03261a', pale: '#d5f6e2', band: '#ff5a1f', body: '#eef2ea' },
  yellow: { label: 'Yellow', field: '#ffc21a', ink: '#241800', deep: '#2a1d03', pale: '#fff0c4', band: '#e5361c', body: '#f5f0e2' },
}
export const NAMES = Object.keys(FINISHES)
export const current = { name: 'orange' }
