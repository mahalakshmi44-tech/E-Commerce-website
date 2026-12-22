import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ShoppingBag } from 'lucide-react';
import { PRODUCTS, formatCurrency } from './data/products';
import { fetchProducts, fetchWishlist, toggleWishlistApi } from './api/client';
import { CartProvider, useCart } from './context/CartContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { FilterBar } from './components/FilterBar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartPanelContent } from './components/CartPanelContent';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';

function Storefront() {
  const { totals, openCart } = useCart();

  const [products, setProducts] = useState(PRODUCTS);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(600);
  const [sortBy, setSortBy] = useState('featured');
  const [wishlist, setWishlist] = useState([]);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [detailState, setDetailState] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const loadProducts = useCallback(async () => {
    try {
      const data = await fetchProducts();
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
    } catch {
      // Keep local fallback catalog when API server is offline
    }
  }, []);

  useEffect(() => {
    loadProducts();
    fetchWishlist()
      .then((data) => {
        if (Array.isArray(data.wishlist)) {
          setWishlist(data.wishlist);
        }
      })
      .catch(() => {
        // Ignore when API server is offline
      });
  }, [loadProducts]);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  };

  const toggleWishlist = async (productId) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
    try {
      const data = await toggleWishlistApi(productId);
      if (Array.isArray(data.wishlist)) {
        setWishlist(data.wishlist);
      }
    } catch {
      // Keep optimistic wishlist state when API server is offline
    }
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      if (activeCategory !== 'All' && product.category !== activeCategory) {
        return false;
      }
      if (product.basePrice > maxPrice) {
        return false;
      }
      if (showWishlistOnly && !wishlist.includes(product.id)) {
        return false;
      }
      if (query) {
        const haystack = `${product.name} ${product.subtitle} ${product.category} ${product.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.basePrice - b.basePrice;
      if (sortBy === 'price-desc') return b.basePrice - a.basePrice;
      if (sortBy === 'rating') return b.rating - a.rating;
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, activeCategory, searchQuery, maxPrice, sortBy, wishlist, showWishlistOnly]);

  const hasActiveFilters =
    activeCategory !== 'All' ||
    searchQuery.trim() !== '' ||
    maxPrice < 600 ||
    showWishlistOnly ||
    sortBy !== 'featured';

  const resetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setMaxPrice(600);
    setSortBy('featured');
    setShowWishlistOnly(false);
  };

  const handleSelectCategory = (category) => {
    setActiveCategory(category);
    setShowWishlistOnly(false);
    document.getElementById('catalog-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="app-shell">
      <Header
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        wishlistCount={wishlist.length}
        showWishlistOnly={showWishlistOnly}
        onToggleWishlistFilter={() => setShowWishlistOnly((v) => !v)}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <main className="main-shell">
        <Hero
          onExploreCatalog={() =>
            document
              .getElementById('catalog-section')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
          onInspectFeatured={() =>
            setDetailState({
              product: products[0],
              colorId: products[0].colors[0].id,
              editionId: products[0].editions[0].id,
            })
          }
        />

        <div className="store-layout">
          <div>
            <FilterBar
              activeCategory={activeCategory}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                setShowWishlistOnly(false);
              }}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
              sortBy={sortBy}
              onSortChange={setSortBy}
              showWishlistOnly={showWishlistOnly}
              onToggleWishlistFilter={() => setShowWishlistOnly((v) => !v)}
              totalCount={filteredProducts.length}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={resetFilters}
            />

            {filteredProducts.length === 0 ? (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '48px 24px',
                  textAlign: 'center',
                }}
              >
                <h3 style={{ margin: '0 0 8px' }}>No matching objects found</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
                  Try broadening your search query, increasing the max price, or
                  clearing active filters.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={resetFilters}
                >
                  Reset Catalog Filters
                </button>
              </div>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isSaved={wishlist.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onOpenDetail={(prod, colorId, editionId) =>
                      setDetailState({ product: prod, colorId, editionId })
                    }
                    onNotify={showToast}
                  />
                ))}
              </div>
            )}
          </div>

          <aside className="sticky-cart-rail" aria-label="Sticky shopping cart">
            <CartPanelContent />
          </aside>
        </div>
      </main>

      <Footer onSelectCategory={handleSelectCategory} />

      {totals.totalCount > 0 && (
        <button
          type="button"
          className="mobile-sticky-bar"
          onClick={openCart}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={16} />
            View Bag ({totals.totalCount})
          </span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(totals.grandTotal)}
          </span>
        </button>
      )}

      {detailState && (
        <ProductDetailModal
          product={detailState.product}
          initialColorId={detailState.colorId}
          initialEditionId={detailState.editionId}
          onClose={() => setDetailState(null)}
          onNotify={showToast}
        />
      )}

      <CartDrawer />
      <CheckoutModal onOrderSuccess={loadProducts} />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#76c893" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Storefront />
    </CartProvider>
  );
}
