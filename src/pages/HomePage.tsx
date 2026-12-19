import { Link } from 'react-router-dom'
import { ArrowRight, QrCode, ShoppingBag, Sparkles, Timer, UtensilsCrossed, Wallet } from 'lucide-react'
import { ErrorNotice } from '../components/ErrorNotice'
import { ProductCard } from '../components/ProductCard'
import { useCatalog } from '../context/CatalogContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function HomePage() {
  const { categories, submenus, products, settings, loading, error, refresh } = useCatalog()
  useDocumentTitle('Beranda')
  const featured = products.filter((product) => product.featured)

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__content">
            <p className="eyebrow"><Sparkles aria-hidden="true" /> Kantin self-service</p>
            <h1>Ambil sendiri, <span>makan enak</span> tanpa antre.</h1>
            <p className="hero__tagline">{settings.tagline || 'Pertolongan Pertama Pada Kelaparan'}</p>
            <p className="hero__description">Pilih jajanan favoritmu yang tersedia di rak Kantin Balmon, bayar pakai QRIS, lalu nikmati. Praktis buat hari sibuk.</p>
            <div className="hero__actions">
              <a className="button button--primary button--large" href="#menu-favorit">Lihat menu <ArrowRight aria-hidden="true" /></a>
              <Link className="button button--soft button--large" to="/lacak">Cek pesanan</Link>
            </div>
            <div className="hero__steps">
              <span><ShoppingBag aria-hidden="true" /> Pilih di rak</span>
              <span><QrCode aria-hidden="true" /> Scan QRIS</span>
              <span><Timer aria-hidden="true" /> Langsung ambil</span>
            </div>
          </div>
          <div className="hero__visual" aria-hidden="true">
            <div className="hero__board">
              <div className="hero__board-top">
                <span className="hero__board-badge">MENU HARI INI</span>
                <span className="hero__board-dot" />
              </div>
              <div className="hero__board-main">
                <img className="hero__board-logo" src="./logo-kantin-balmon.png" alt="" />
                <strong>KANTIN</strong>
                <strong className="hero__board-accent">BALMON</strong>
                <p>ready to grab</p>
              </div>
              <div className="hero__board-items">
                <span>Frozen</span><span>Snack</span><span>Lauk</span><span>Minum</span>
              </div>
            </div>
            <div className="hero__float hero__float--qris"><QrCode aria-hidden="true" /> Bayar QRIS</div>
            <div className="hero__float hero__float--grab">Ambil sendiri</div>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-heading">
          <div><p className="eyebrow">Pilih kategori</p><h2>Mau makan apa?</h2></div>
          <p>Pilih kategori untuk lihat menu yang tersedia.</p>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => {
            const count = submenus.filter((submenu) => submenu.categoryId === category.id).length
            return (
              <Link className={`category-card category-card--${(index % 5) + 1}`} to={`/menu/${category.slug}`} key={category.id}>
                <span className="category-card__count">{String(index + 1).padStart(2, '0')}</span>
                <div><h3>{category.name}</h3><p>{count ? `${count} pilihan` : 'Segera hadir'}</p></div>
                <span className="category-card__arrow"><ArrowRight aria-hidden="true" /></span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="section section--soft" id="menu-favorit">
        <div className="container">
          <div className="section-heading">
            <div><p className="eyebrow">Paling laris</p><h2>Menu favorit</h2></div>
            <p>Pilihan yang sering jadi rebutan di rak.</p>
          </div>
          {error && <ErrorNotice message={error} action={<button className="button button--small" type="button" onClick={() => void refresh()}>Coba lagi</button>} />}
          {featured.length > 0 ? (
            <div className="product-grid">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          ) : (
            <div className="soft-empty"><UtensilsCrossed aria-hidden="true" /><h3>{loading ? 'Memuat menu...' : 'Menu favorit sedang disiapkan'}</h3><p>Admin bisa menandai produk sebagai unggulan dari halaman admin.</p></div>
          )}
        </div>
      </section>

      <section className="section container">
        <div className="benefit-grid">
          <article className="benefit-card"><span><ShoppingBag aria-hidden="true" /></span><div><h3>Ambil sendiri</h3><p>Pilih langsung dari rak, lihat barangnya, tanpa nunggu.</p></div></article>
          <article className="benefit-card"><span><QrCode aria-hidden="true" /></span><div><h3>Bayar QRIS</h3><p>Scan, bayar, beres. Tanpa ribet uang pas.</p></div></article>
          <article className="benefit-card"><span><Wallet aria-hidden="true" /></span><div><h3>Harga jelas</h3><p>Harga dan total belanja langsung kelihatan.</p></div></article>
        </div>
      </section>
    </>
  )
}
