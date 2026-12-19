import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy, Minus, Plus, QrCode, ShoppingBag, UserRound } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { ErrorNotice } from '../components/ErrorNotice'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { apiPost } from '../lib/api'
import { cartSubtotal, makeRequestKey, resolveCartLines } from '../lib/cart'
import { formatRupiah } from '../lib/format'
import type { PublicOrder } from '../types'

export function CheckoutPage() {
  const { lines, updateQuantity, clearCart } = useCart()
  const { products, settings } = useCatalog()
  const navigate = useNavigate()
  const requestKey = useRef(makeRequestKey())
  const resolved = resolveCartLines(lines, products)
  const subtotal = cartSubtotal(resolved)
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  useDocumentTitle('Checkout')

  const qrisReady = Boolean(settings.qrisImageUrl)

  if (!resolved.length) {
    return (
      <div className="page-section container">
        <EmptyState icon={ShoppingBag} title="Keranjang masih kosong" description="Tambahkan produk dulu sebelum lanjut." action={<Link className="button button--primary" to="/">Mulai belanja</Link>} />
      </div>
    )
  }

  const copyTotal = async () => {
    try {
      await navigator.clipboard.writeText(String(subtotal))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!qrisReady) {
      setError('QRIS belum dikonfigurasi admin. Silakan bayar langsung di kasir.')
    }
    setSubmitting(true)
    try {
      const result = await apiPost<{ order: PublicOrder }>({
        action: 'createOrder',
        requestKey: requestKey.current,
        customerName,
        phone,
        address: 'Ambil sendiri di Kantin Balmon',
        notes,
        paymentMethod: 'QRIS',
        items: resolved.map((line) => ({ productId: line.productId, variantId: line.variantId || '', quantity: line.quantity })),
      })
      sessionStorage.setItem('kantin-balmon-last-order', JSON.stringify(result.order))
      clearCart()
      navigate(`/pesanan/${result.order.id}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Pesanan belum dapat dibuat.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-section container">
      <Link className="back-link" to="/"><ArrowLeft aria-hidden="true" /> Lanjut belanja</Link>
      <header className="page-heading page-heading--checkout"><p className="eyebrow">Langkah terakhir</p><h1>Checkout</h1><p>Sistem self-service: ambil sendiri barangmu di rak, lalu bayar lewat QRIS.</p></header>
      <form className="checkout-layout" onSubmit={submit}>
        <div className="checkout-form-stack">
          <ErrorNotice message={error} />
          <section className="form-card">
            <div className="form-card__heading"><span><UserRound aria-hidden="true" /></span><div><h2>Data pembeli</h2><p>Isi nama agar pesananmu mudah dikenali.</p></div></div>
            <div className="form-grid">
              <label className="field"><span>Nama</span><input required autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Nama kamu" /></label>
              <label className="field"><span>Nomor WhatsApp <small>(opsional)</small></span><input autoComplete="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="08xxxxxxxxxx" /></label>
              <label className="field field--full"><span>Catatan <small>Opsional</small></span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Contoh: pedas, tanpa sambal, dll" /></label>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card__heading"><span><QrCode aria-hidden="true" /></span><div><h2>Bayar pakai QRIS</h2><p>{settings.paymentInstructions || 'Scan QRIS, bayar sesuai total, lalu ambil pesananmu.'}</p></div></div>
            {qrisReady ? <img className="qris-image" src={settings.qrisImageUrl} alt="Kode QRIS Kantin Balmon" /> : <p className="muted">QRIS belum diatur admin. Tunjukkan pesanan ini ke petugas.</p>}
            <div className="shipping-note"><QrCode aria-hidden="true" /><span><strong>Self service</strong>Ambil sendiri barang di Kantin Balmon, lalu bayar via QRIS.</span></div>
          </section>
        </div>

        <aside className="order-summary">
          <h2>Ringkasan belanja</h2>
          <div className="order-summary__items">
            {resolved.map((line) => (
              <div className="summary-product" key={`${line.productId}-${line.variantId || ''}`}>
                <div><strong>{line.product.name}</strong>{line.variant && <small>{line.variant.name}</small>}{line.product.priceNote && <small>{line.product.priceNote}</small>}<span>{formatRupiah(line.unitPrice)} x {line.quantity}</span></div>
                <div className="quantity-control quantity-control--small">
                  <button type="button" onClick={() => updateQuantity(line.productId, line.variantId, line.quantity - 1)} aria-label="Kurangi"><Minus aria-hidden="true" /></button>
                  <input type="number" value={line.quantity} readOnly aria-label={`Jumlah ${line.product.name}`} />
                  <button type="button" onClick={() => updateQuantity(line.productId, line.variantId, line.quantity + 1)} aria-label="Tambah"><Plus aria-hidden="true" /></button>
                </div>
                <strong>{formatRupiah(line.lineTotal)}</strong>
              </div>
            ))}
          </div>
          <div className="summary-row summary-row--total"><span>Total</span><strong>{formatRupiah(subtotal)}</strong></div>
          <button className="button button--soft button--full" type="button" onClick={() => void copyTotal()}><Copy aria-hidden="true" /> {copied ? 'Total disalin' : 'Salin total'}</button>
          <button className="button button--primary button--full" type="submit" disabled={submitting}>{submitting ? 'Memproses...' : 'Buat pesanan'}</button>
          <small className="order-summary__note">Setelah bayar, tunjukkan halaman pesanan ke petugas.</small>
        </aside>
      </form>
    </div>
  )
}
