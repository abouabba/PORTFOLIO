// The same short facts under every project
export default function Meta({ items }) {
  return <dl className="meta">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
