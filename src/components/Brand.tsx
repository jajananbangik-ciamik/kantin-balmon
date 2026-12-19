import { Link } from 'react-router-dom'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" to="/" aria-label="KANTIN BALMON — Beranda">
      <img className="brand__mark" src="./favicon.svg" alt="" />
      <span className="brand__copy">
        <strong>KANTIN BALMON</strong>
        {!compact && <small>Pertolongan Pertama Pada Kelaparan</small>}
      </span>
    </Link>
  )
}
