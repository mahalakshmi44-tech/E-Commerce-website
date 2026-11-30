import { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShieldCheck, Star, X } from 'lucide-react';
import { formatCurrency } from '../data/products';
import { calculateUnitPrice, useCart } from '../context/CartContext';

export function ProductDetailModal({
  product,
  initialColorId,
  initialEditionId,
  onClose,
  onNotify,
}) {
  const { addItem } = useCart();
  const [colorId, setColorId] = useState(initialColorId || product.colors[0].id);
  const [editionId, setEditionId] = useState(
    initialEditionId || product.editions[0].id
  );
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const toggleAddon = (id) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedColor =
    product.colors.find((c) => c.id === colorId) || product.colors[0];
  const selectedEdition =
    product.editions.find((e) => e.id === editionId) || product.editions[0];
  const unitPrice = calculateUnitPrice(product, editionId, selectedAddons);
  const lineTotal = unitPrice * quantity;

  const handleAddToCart = () => {
    addItem({
      product,
      colorId,
      editionId,
      addonIds: selectedAddons,
      quantity,
    });
    onNotify?.(
      `Added ${quantity}× ${product.name} (${selectedEdition.name}) to bag`
    );
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          aria-label="Close product details"
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div className="detail-grid">
          <div className="detail-media-pane">
            <div className="detail-media-frame">
              <img src={product.image} alt={product.name} />
            </div>

            <div className="spec-grid">
              {product.specs.map((spec) => (
                <div className="spec-cell" key={spec.label}>
                  <div className="spec-label">{spec.label}</div>
                  <div className="spec-value">{spec.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="detail-info-pane">
            <div>
              <div className="product-meta-row" style={{ marginBottom: 8 }}>
                <span>
                  {product.category} · SKU {product.sku}
                </span>
                <span className="product-rating">
                  <Star size={14} fill="#b85c38" color="#b85c38" />
                  {product.rating} ({product.reviewCount} reviews)
                </span>
              </div>
              <h2 className="detail-title" id="detail-modal-title">
                {product.name}
              </h2>
              <p style={{ color: 'var(--text-secondary)', margin: '10px 0 0' }}>
                {product.description}
              </p>
            </div>

            <div>
              <div className="option-group-label">
                <span>Finish</span>
                <span style={{ color: 'var(--text-primary)' }}>
                  {selectedColor.name}
                </span>
              </div>
              <div className="swatch-row">
                {product.colors.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    className={`swatch-dot ${colorId === color.id ? 'selected' : ''}`}
                    style={{
                      backgroundColor: color.hex,
                      width: 24,
                      height: 24,
                    }}
                    aria-label={color.name}
                    onClick={() => setColorId(color.id)}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="option-group-label">
                <span>Edition / Configuration</span>
                <span>Base {formatCurrency(product.basePrice)}</span>
              </div>
              <div className="edition-cards">
                {product.editions.map((ed) => (
                  <button
                    key={ed.id}
                    type="button"
                    className={`edition-card-btn ${editionId === ed.id ? 'selected' : ''}`}
                    onClick={() => setEditionId(ed.id)}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {ed.name}
                      </div>
                      <div
                        style={{
                          fontSize: '0.77rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {ed.detail}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                      }}
                    >
                      {ed.priceDelta === 0
                        ? 'Included'
                        : `+${formatCurrency(ed.priceDelta)}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {product.productAddons?.length > 0 && (
              <div>
                <div className="option-group-label">
                  <span>Optional Price Modifiers</span>
                </div>
                <div className="addon-check-list">
                  {product.productAddons.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`addon-check-item ${checked ? 'checked' : ''}`}
                      >
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                          />
                          {addon.name}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 600,
                          }}
                        >
                          +{formatCurrency(addon.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                paddingTop: 14,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div className="qty-stepper" style={{ height: 42, padding: '0 4px' }}>
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus size={14} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={handleAddToCart}
              >
                <Check size={16} /> Add to Bag · {formatCurrency(lineTotal)}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
              }}
            >
              <ShieldCheck size={15} color="#2f6b4f" />
              <span>
                In stock ({product.stockCount} remaining) · 30-day studio trial &
                3-year warranty
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
