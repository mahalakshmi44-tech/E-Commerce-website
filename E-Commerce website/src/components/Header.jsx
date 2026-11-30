import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { CATEGORIES } from '../data/products';
import { useCart } from '../context/CartContext';

export function Header({
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  wishlistCount,
  showWishlistOnly,
  onToggleWishlistFilter,
  mobileMenuOpen,
  onToggleMobileMenu,
}) {
  const { totals, openCart } = useCart();

  return (
    <>
      <div className="announcement-bar">
        Complimentary standard shipping on orders over $200 · Use{' '}
        <code>NORD15</code> for 15% off or <code>STUDIO25</code> for $25 off $150+
      </div>
      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="brand-cube" aria-hidden="true">
              AN
            </span>
            <span className="brand-name">Atelier Nord</span>
          </button>

          <nav className="nav-links" aria-label="Product categories">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`nav-link ${activeCategory === category && !showWishlistOnly ? 'active' : ''}`}
                onClick={() => onSelectCategory(category)}
              >
                {category}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <div className="header-search">
              <Search size={15} className="header-search-icon" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search objects..."
                className="header-search-input"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  className="search-clear-btn"
                  onClick={() => onSearchChange('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              aria-pressed={showWishlistOnly}
              aria-label={`Saved items (${wishlistCount})`}
              onClick={onToggleWishlistFilter}
              title="Toggle saved items"
            >
              <Heart
                size={16}
                fill={showWishlistOnly ? 'currentColor' : 'none'}
                color={showWishlistOnly ? '#b85c38' : 'currentColor'}
              />
              <span>{wishlistCount}</span>
            </button>

            <button
              type="button"
              className="icon-btn cart-btn"
              aria-label={`Open shopping bag (${totals.totalCount} items)`}
              onClick={openCart}
            >
              <ShoppingBag size={16} />
              <span>Bag</span>
              <span className="cart-count-pill" data-testid="header-cart-count">
                {totals.totalCount}
              </span>
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={onToggleMobileMenu}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="mobile-nav-drawer" aria-label="Mobile categories">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`filter-pill ${activeCategory === category ? 'active' : ''}`}
                onClick={() => {
                  onSelectCategory(category);
                  onToggleMobileMenu();
                }}
              >
                {category}
              </button>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
