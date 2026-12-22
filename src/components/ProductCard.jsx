import { useState } from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { formatCurrency } from '../data/products';
import { calculateUnitPrice, useCart } from '../context/CartContext';

export function ProductCard({
  product,
  isSaved,
  onToggleWishlist,
  onOpenDetail,
  onNotify,
}) {
  const { addItem } = useCart();
  const [selectedColorId, setSelectedColorId] = useState(product.colors[0].id);
  const [selectedEditionId, setSelectedEditionId] = useState(product.editions[0].id);

  const livePrice = calculateUnitPrice(product, selectedEditionId, []);
  const selectedEdition =
    product.editions.find((e) => e.id === selectedEditionId) || product.editions[0];
  const compareAt =
    product.compareAtPrice && selectedEdition.priceDelta === 0
      ? product.compareAtPrice
      : null;

  const handleQuickAdd = () => {
    addItem({
      product,
      colorId: selectedColorId,
      editionId: selectedEditionId,
      addonIds: [],
      quantity: 1,
    });
    onNotify?.(`Added ${product.name} (${selectedEdition.name}) to bag`);
  };

  return (
    <article className="product-card" data-testid={`product-card-${product.id}`}>
      <div
        className="product-media"
        onClick={() => onOpenDetail(product, selectedColorId, selectedEditionId)}
      >
        <img
          src={product.image}
          alt={product.name}
          decoding="async"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.retried) {
              img.dataset.retried = '1';
              img.src = `${product.image}?retry=1`;
            }
          }}
        />
        {product.badge && (
          <span
            className={`product-badge ${product.badge === 'Limited' ? 'limited' : ''}`}
          >
            {product.badge}
          </span>
        )}
        <button
          type="button"
          className={`wishlist-btn ${isSaved ? 'saved' : ''}`}
          aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span>{product.category}</span>
          <span className="product-rating">
            <Star size={13} fill="#b85c38" color="#b85c38" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <div>
          <button
            type="button"
            className="product-title-btn"
            onClick={() => onOpenDetail(product, selectedColorId, selectedEditionId)}
          >
            {product.name}
          </button>
          <p className="product-subtitle">{product.subtitle}</p>
        </div>

        <div className="swatch-row" role="group" aria-label={`Finish options for ${product.name}`}>
          {product.colors.map((color) => (
            <button
              key={color.id}
              type="button"
              className={`swatch-dot ${selectedColorId === color.id ? 'selected' : ''}`}
              style={{ backgroundColor: color.hex }}
              title={color.name}
              aria-label={`Select ${color.name}`}
              aria-pressed={selectedColorId === color.id}
              onClick={() => setSelectedColorId(color.id)}
            />
          ))}
        </div>

        {product.editions.length > 1 && (
          <select
            aria-label={`Edition for ${product.name}`}
            className="edition-mini-select"
            value={selectedEditionId}
            onChange={(e) => setSelectedEditionId(e.target.value)}
          >
            {product.editions.map((ed) => (
              <option key={ed.id} value={ed.id}>
                {ed.name}
                {ed.priceDelta > 0 ? ` (+${formatCurrency(ed.priceDelta)})` : ''}
              </option>
            ))}
          </select>
        )}

        <div className="product-footer">
          <div className="price-stack">
            <span className="price-current">{formatCurrency(livePrice)}</span>
            {compareAt && (
              <span className="price-compare">{formatCurrency(compareAt)}</span>
            )}
          </div>

          <button
            type="button"
            className="quick-add-btn"
            onClick={handleQuickAdd}
          >
            <Plus size={15} /> Add
          </button>
        </div>
      </div>
    </article>
  );
}
