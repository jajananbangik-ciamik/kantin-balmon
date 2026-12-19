import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Copy, QrCode } from 'lucide-react'
import { useState } from 'react'
import { ErrorNotice } from '../components/ErrorNotice'
import { StatusBadge } from '../components/StatusBadge'
import { useCatalog } from '../context/CatalogContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { formatRupiah } from '../lib/format'
import type { PublicOrder } from '../types'

export function OrderSuccessPage() {
  const { orderId } = useParams()
  const { settings } = useCatalog()
  const [copied, setCopied] = useState(false)
  useDocumentTitle('Pesanan dibuat')
  let order: PublicOrder | null = null
  try {
    const stored = sessionStorage.getItem('kantin-balmon-last-order')
    const parsed = stored ? JSON.parse(stored) as PublicOrder : null
    order = parsed?.id === orderId ? parsed : null
  } catch {
    order = null
  }

  if (!order) {
    return (
      <div className="page-section container">
        <ErrorNotice message="Detail pesanan tidak tersedia di perangkat ini. Gunakan menu Lacak Pesanan." />
        <Link className="button button--primary" to="/lacak">Lacak pesanan</Link>
      </div>
    )
  }

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(order.code); setCopied(true) } catch {}
  }

  return (
    <div className="page-section container order-success">
      <section className="success-card">
        <span className="success-card__icon"><CheckCircle2 aria-hidden="true" /></span>
        <p className="eyebrow">Pesanan berhasil dibuat</p>
        <h1>Ambil & bayar di kantin</h1>
        <p>Ambil sendiri barangmu sesuai daftar, lalu bayar lewat QRIS. Tunjukkan nomor pesanan ini ke petugas bila perlu.</p>
        <div className="order-code"><span><small>Nomor pesanan</small><strong>{order.code}</strong></span><button className="icon-button" type="button" onClick={() => void copyCode()} aria-label="Salin nomor pesanan"><Copy aria-hidden="true" /></button></div>
        {copied && <small className="success-card__copied">Nomor pesanan disalin.</small>}
        <div className="success-total"><span>Total pembayaran</span><strong>{formatRupiah(order.total)}</strong></div>
        <StatusBadge status={order.status} />
      </section>

      <section className="payment-detail-card">
        <div className="payment-detail-card__heading"><QrCode aria-hidden="true" /><div><h2>Bayar dengan QRIS</h2><p>{settings.paymentInstructions || 'Scan QRIS lalu bayar sesuai total.'}</p></div></div>
        {settings.qrisImageUrl ? <img className="qris-image" src={settings.qrisImageUrl} alt="Kode QRIS Kantin Balmon" /> : <p className="muted">QRIS belum diatur. Bayar langsung ke petugas.</p>}
        <div className="shipping-note"><QrCode aria-hidden="true" /><span><strong>Self service</strong>Ambil sendiri pesananmu di Kantin Balmon.</span></div>
      </section>

      <div className="order-success__actions"><Link className="button button--primary" to="/lacak">Lacak pesanan <ArrowRight aria-hidden="true" /></Link><Link className="button button--soft" to="/">Kembali ke beranda</Link></div>
    </div>
  )
}
