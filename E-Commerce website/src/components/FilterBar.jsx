import { RotateCcw } from 'lucide-react';
import { CATEGORIES, formatCurrency } from '../data/products';

export function FilterBar({
  activeCategory,
  onSelectCategory,
  maxPrice,
  onMaxPriceChange,
  sortBy,
  onSortChange,
  showWishlistOnly,
  onToggleWishlistFilter,
  totalCount,
  hasActiveFilters,
  onResetFilters,
}) {
  return (
    <div className="catalog-toolbar" id="catalog-section">
      <div className="toolbar-top">
        <div className="category-pills" role="tablist" aria-label="Filter by category">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              className={`filter-pill ${activeCategory === category ? 'active' : ''}`}
              onClick={() => onSelectCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="filter-pill"
            onClick={onResetFilters}
            title="Reset all filters"
          >
            <RotateCcw size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
            Reset
          </button>
        )}
      </div>

      <div className="toolbar-controls">
        <div className="results-meta">
          <strong>{totalCount}</strong>{' '}
          {totalCount === 1 ? 'object' : 'objects'} displayed
        </div>

        <div className="control-group">
          <label className="price-range-control">
            <span>Max Price: {formatCurrency(maxPrice)}</span>
            <input
              type="range"
              min="50"
              max="600"
              step="10"
              value={maxPrice}
              onChange={(e) => onMaxPriceChange(Number(e.target.value))}
              aria-label="Maximum base price"
            />
          </label>

          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={showWishlistOnly}
              onChange={onToggleWishlistFilter}
            />
            Saved only
          </label>

          <select
            aria-label="Sort products"
            className="sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>
    </div>
  );
}
