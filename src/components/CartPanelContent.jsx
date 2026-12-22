import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { GLOBAL_ADDONS, formatCurrency } from '../data/products';
import { useCart } from '../context/CartContext';

export function CartPanelContent({ onClose, showCloseButton = false }) {
  const {
    items,
    totals,
    globalAddons,
    promoCode,
    updateQuantity,
    removeItem,
    toggleGlobalAddon,
    applyPromoCode,
    removePromoCode,
    openCheckout,
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [promoStatus, setPromoStatus] = useState(null);

  const handlePromoSubmit = (e) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoStatus(res);
    if (res.ok) setPromoInput('');
  };

  return (
    <>
      <div className="cart-panel-header">
        <h2 className="cart-panel-title">
          <ShoppingBag size={18} />
          Shopping Bag ({totals.totalCount})
        </h2>
        {showCloseButton && (
          <button
            type="button"
            className="icon-btn"
            style={{ width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            aria-label="Close shopping bag"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="shipping-meter">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Truck size={14} color={totals.freeShippingRemaining === 0 ? '#2f6b4f' : 'currentColor'} />
          {totals.freeShippingRemaining === 0 ? (
            <strong style={{ color: 'var(--success)' }}>
              Unlocked complimentary standard shipping
            </strong>
          ) : (
            <span>
              Add <strong>{formatCurrency(totals.freeShippingRemaining)}</strong>{' '}
              for free standard shipping
            </span>
          )}
        </div>
        <div className="shipping-meter-bar">
          <div
            className="shipping-meter-fill"
            style={{ width: `${totals.freeShippingProgress}%` }}
          />
        </div>
      </div>

      <div className="cart-items-scroll">
        {items.length === 0 ? (
          <div className="cart-empty-state">
            <ShoppingBag size={28} strokeWidth={1.5} />
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              Your studio bag is empty
            </div>
            <div style={{ fontSize: '0.82rem' }}>
              Select an object from the catalog to configure finishes, editions,
              and add-ons.
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div className="cart-line-item" key={item.itemKey}>
              <img
                src={item.image}
                alt={item.name}
                className="cart-line-thumb"
              />
              <div>
                <div className="cart-line-top">
                  <div className="cart-line-name">{item.name}</div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeItem(item.itemKey)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      padding: 2,
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="cart-line-variants">
                  {item.color.name} · {item.edition.name}
                </div>

                {item.addons?.length > 0 && (
                  <div className="cart-line-addons">
                    {item.addons.map((a) => (
                      <span className="addon-tag" key={a.id}>
                        +{a.name} ({formatCurrency(a.price)})
                      </span>
                    ))}
                  </div>
                )}

                <div className="cart-line-bottom">
                  <div className="qty-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.itemKey, -1)}
                    >
                      <Minus size={12} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.itemKey, 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                    }}
                  >
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {items.length > 0 && (
        <>
          <div className="cart-addons-box">
            <div
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'var(--text-secondary)',
              }}
            >
              Order Price Modifiers
            </div>
            {GLOBAL_ADDONS.map((addon) => {
              const checked = globalAddons.includes(addon.id);
              return (
                <label className="global-addon-row" key={addon.id}>
                  <span className="global-addon-left">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGlobalAddon(addon.id)}
                    />
                    <span>{addon.name}</span>
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    +{formatCurrency(addon.price)}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="cart-summary-footer">
            {promoCode ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                  fontSize: '0.8rem',
                  marginBottom: 10,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Tag size={13} />
                  <strong>{promoCode}</strong> ({totals.promo?.label})
                </span>
                <button
                  type="button"
                  aria-label="Remove promo code"
                  onClick={() => {
                    removePromoCode();
                    setPromoStatus(null);
                  }}
                  style={{ background: 'none', border: 'none', padding: 2 }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <form className="promo-form" onSubmit={handlePromoSubmit}>
                <input
                  type="text"
                  aria-label="Promo code"
                  placeholder="Promo (NORD15)"
                  className="promo-input"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button type="submit" className="promo-apply-btn">
                  Apply
                </button>
              </form>
            )}

            {promoStatus && !promoCode && (
              <div className={`promo-feedback ${promoStatus.ok ? 'ok' : 'err'}`}>
                {promoStatus.message}
              </div>
            )}

            <div className="summary-lines">
              <div className="summary-line">
                <span>Merchandise</span>
                <span>{formatCurrency(totals.merchandiseSubtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="summary-line discount">
                  <span>Promo ({promoCode})</span>
                  <span>-{formatCurrency(totals.discountAmount)}</span>
                </div>
              )}
              <div className="summary-line">
                <span>Shipping ({totals.selectedShipping.name})</span>
                <span>
                  {totals.shippingCost === 0
                    ? 'Free'
                    : formatCurrency(totals.shippingCost)}
                </span>
              </div>
              <div className="summary-line">
                <span>Estimated Tax (8.25%)</span>
                <span>{formatCurrency(totals.estimatedTax)}</span>
              </div>
              <div className="summary-line total">
                <span>Estimated Total</span>
                <span data-testid="cart-grand-total">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={openCheckout}
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </>
  );
}
