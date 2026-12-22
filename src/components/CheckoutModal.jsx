import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, Truck, X } from 'lucide-react';
import { SHIPPING_METHODS, formatCurrency } from '../data/products';
import { createOrderApi } from '../api/client';
import { useCart } from '../context/CartContext';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  address: '',
  city: '',
  postalCode: '',
  cardNumber: '',
  expiry: '',
  cvc: '',
};

export function CheckoutModal({ onOrderSuccess }) {
  const {
    items,
    totals,
    promoCode,
    globalAddons,
    shippingMethodId,
    setShippingMethod,
    isCheckoutOpen,
    closeCheckout,
    completeOrder,
    lastOrder,
    clearLastOrder,
  } = useCart();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isCheckoutOpen && !lastOrder) {
      setStep(1);
      setErrors({});
      setSubmitError('');
    }
  }, [isCheckoutOpen, lastOrder]);

  useEffect(() => {
    if (!isCheckoutOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        lastOrder ? clearLastOrder() : closeCheckout();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCheckoutOpen, lastOrder, closeCheckout, clearLastOrder]);

  if (!isCheckoutOpen) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!form.address.trim()) nextErrors.address = 'Street address is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';
    if (!form.postalCode.trim()) nextErrors.postalCode = 'Postal code is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = () => {
    const nextErrors = {};
    const digits = form.cardNumber.replace(/\s+/g, '');
    if (digits.length < 12) nextErrors.cardNumber = 'Enter a valid card number (12–16 digits).';
    if (!/^\d{2}\/\d{2}$/.test(form.expiry)) nextErrors.expiry = 'Use MM/YY format.';
    if (!/^\d{3,4}$/.test(form.cvc)) nextErrors.cvc = '3 or 4 digits required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setSubmitError('');
    setIsProcessing(true);
    try {
      const { order } = await createOrderApi({
        customer: {
          fullName: form.fullName,
          email: form.email,
          address: form.address,
          city: form.city,
          postalCode: form.postalCode,
        },
        payment: {
          cardNumber: form.cardNumber,
          expiry: form.expiry,
          cvc: form.cvc,
        },
        shippingMethodId,
        promoCode,
        globalAddonIds: globalAddons,
        items: items.map((item) => ({
          productId: item.productId,
          colorId: item.color.id,
          editionId: item.edition.id,
          addonIds: (item.addons || []).map((a) => a.id),
          quantity: item.quantity,
        })),
      });

      completeOrder(order);
      onOrderSuccess?.();
      setForm(INITIAL_FORM);
    } catch (err) {
      setSubmitError(
        err.message ||
          'Unable to reach backend API server. Make sure the Express server is running (npm run dev).'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Simulated checkout"
      onClick={() => (lastOrder ? clearLastOrder() : closeCheckout())}
    >
      <div
        className="modal-card checkout-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close-btn"
          aria-label="Close checkout"
          onClick={() => (lastOrder ? clearLastOrder() : closeCheckout())}
        >
          <X size={18} />
        </button>

        {lastOrder ? (
          <div style={{ textAlign: 'center', padding: '16px 8px' }}>
            <CheckCircle2 size={46} color="#2f6b4f" style={{ margin: '0 auto 12px' }} />
            <div className="eyebrow" style={{ justifyContent: 'center' }}>
              Simulated Order Confirmed
            </div>
            <h2 className="detail-title" style={{ marginBottom: 8 }}>
              Thank you, {lastOrder.customerName}
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 auto 22px', maxWidth: '48ch' }}>
              Order <strong>{lastOrder.orderNumber}</strong> has been logged for{' '}
              <strong>{lastOrder.customerEmail}</strong>. Dispatch via{' '}
              {lastOrder.shippingMethod.name} ({lastOrder.shippingMethod.eta}) to{' '}
              {lastOrder.shippingAddress}.
            </p>

            <div
              className="checkout-summary-box"
              style={{ maxWidth: 520, margin: '0 auto 22px', textAlign: 'left' }}
            >
              <div
                style={{
                  fontWeight: 700,
                  marginBottom: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Receipt Summary</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>
                  {lastOrder.orderNumber}
                </span>
              </div>
              {lastOrder.items.map((item) => (
                <div
                  key={item.itemKey}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.84rem',
                    padding: '4px 0',
                  }}
                >
                  <span>
                    {item.quantity}× {item.name} ({item.edition.name})
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div
                className="summary-line total"
                style={{ marginTop: 10 }}
              >
                <span>Total Charged (Simulated)</span>
                <span>{formatCurrency(lastOrder.totals.grandTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={clearLastOrder}
            >
              Continue Browsing Objects
            </button>
          </div>
        ) : (
          <>
            <h2 className="detail-title" style={{ fontSize: '1.85rem' }}>
              Studio Checkout
            </h2>
            <div className="checkout-steps" style={{ marginTop: 14 }}>
              <div className={`step-badge ${step === 1 ? 'active' : 'done'}`}>
                <Truck size={15} /> 1. Shipping & Tier
              </div>
              <div className={`step-badge ${step === 2 ? 'active' : ''}`}>
                <CreditCard size={15} /> 2. Simulated Payment
              </div>
            </div>

            <div className="checkout-grid">
              <div>
                {step === 1 ? (
                  <div>
                    <div className="form-grid-2">
                      <div className="field-group">
                        <label htmlFor="checkout-name">Full Name</label>
                        <input
                          id="checkout-name"
                          className="field-input"
                          placeholder="Soren Lindqvist"
                          value={form.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                        />
                        {errors.fullName && (
                          <span className="field-error">{errors.fullName}</span>
                        )}
                      </div>

                      <div className="field-group">
                        <label htmlFor="checkout-email">Email</label>
                        <input
                          id="checkout-email"
                          type="email"
                          className="field-input"
                          placeholder="soren@studio.dk"
                          value={form.email}
                          onChange={(e) => updateField('email', e.target.value)}
                        />
                        {errors.email && (
                          <span className="field-error">{errors.email}</span>
                        )}
                      </div>
                    </div>

                    <div className="field-group">
                      <label htmlFor="checkout-address">Street Address</label>
                      <input
                        id="checkout-address"
                        className="field-input"
                        placeholder="420 Mercer Street, Apt 4B"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                      />
                      {errors.address && (
                        <span className="field-error">{errors.address}</span>
                      )}
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group">
                        <label htmlFor="checkout-city">City</label>
                        <input
                          id="checkout-city"
                          className="field-input"
                          placeholder="New York"
                          value={form.city}
                          onChange={(e) => updateField('city', e.target.value)}
                        />
                        {errors.city && (
                          <span className="field-error">{errors.city}</span>
                        )}
                      </div>
                      <div className="field-group">
                        <label htmlFor="checkout-postal">Postal Code</label>
                        <input
                          id="checkout-postal"
                          className="field-input"
                          placeholder="10013"
                          value={form.postalCode}
                          onChange={(e) => updateField('postalCode', e.target.value)}
                        />
                        {errors.postalCode && (
                          <span className="field-error">{errors.postalCode}</span>
                        )}
                      </div>
                    </div>

                    <div className="option-group-label" style={{ marginTop: 8 }}>
                      <span>Delivery Speed Modifier</span>
                    </div>
                    <div className="edition-cards" style={{ marginBottom: 18 }}>
                      {SHIPPING_METHODS.map((method) => {
                        const isFree =
                          method.freeThreshold !== null &&
                          totals.merchandiseSubtotal >= method.freeThreshold;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            className={`edition-card-btn ${
                              shippingMethodId === method.id ? 'selected' : ''
                            }`}
                            onClick={() => setShippingMethod(method.id)}
                          >
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                                {method.name}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.76rem',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {method.eta}
                              </div>
                            </div>
                            <span
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 600,
                                fontSize: '0.84rem',
                              }}
                            >
                              {isFree ? 'Free' : formatCurrency(method.price)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      className="btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => {
                        if (validateStep1()) setStep(2);
                      }}
                    >
                      Continue to Payment
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePlaceOrder}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: 'var(--bg-page)',
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                        marginBottom: 14,
                      }}
                    >
                      <Lock size={14} />
                      <span>
                        Demo payment simulation — no real card charge is made.
                      </span>
                    </div>

                    <div className="field-group">
                      <label htmlFor="checkout-card">Card Number</label>
                      <input
                        id="checkout-card"
                        className="field-input"
                        placeholder="4242 4242 4242 4242"
                        maxLength={19}
                        value={form.cardNumber}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                          const formatted = raw.replace(/(.{4})/g, '$1 ').trim();
                          updateField('cardNumber', formatted);
                        }}
                      />
                      {errors.cardNumber && (
                        <span className="field-error">{errors.cardNumber}</span>
                      )}
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group">
                        <label htmlFor="checkout-expiry">Expiry (MM/YY)</label>
                        <input
                          id="checkout-expiry"
                          className="field-input"
                          placeholder="08/29"
                          maxLength={5}
                          value={form.expiry}
                          onChange={(e) => updateField('expiry', e.target.value)}
                        />
                        {errors.expiry && (
                          <span className="field-error">{errors.expiry}</span>
                        )}
                      </div>
                      <div className="field-group">
                        <label htmlFor="checkout-cvc">CVC</label>
                        <input
                          id="checkout-cvc"
                          className="field-input"
                          placeholder="424"
                          maxLength={4}
                          value={form.cvc}
                          onChange={(e) =>
                            updateField('cvc', e.target.value.replace(/\D/g, ''))
                          }
                        />
                        {errors.cvc && (
                          <span className="field-error">{errors.cvc}</span>
                        )}
                      </div>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="field-error"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: 'rgba(180, 60, 50, 0.08)',
                          marginBottom: 12,
                        }}
                      >
                        {submitError}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setStep(1)}
                      >
                        <ArrowLeft size={15} /> Back
                      </button>
                      <button
                        type="submit"
                        className="btn-primary"
                        style={{ flex: 1 }}
                        disabled={isProcessing}
                      >
                        {isProcessing
                          ? 'Authorizing...'
                          : `Complete Order · ${formatCurrency(totals.grandTotal)}`}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="checkout-summary-box">
                <h3 style={{ margin: '0 0 12px', fontSize: '0.96rem' }}>
                  Order Summary ({totals.totalCount})
                </h3>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    maxHeight: 220,
                    overflowY: 'auto',
                    marginBottom: 14,
                  }}
                >
                  {items.map((item) => (
                    <div
                      key={item.itemKey}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: '0.83rem',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>
                          {item.quantity}× {item.name}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          {item.color.name} · {item.edition.name}
                        </div>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="summary-lines" style={{ marginBottom: 0 }}>
                  <div className="summary-line">
                    <span>Subtotal</span>
                    <span>{formatCurrency(totals.merchandiseSubtotal)}</span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="summary-line discount">
                      <span>Discount</span>
                      <span>-{formatCurrency(totals.discountAmount)}</span>
                    </div>
                  )}
                  <div className="summary-line">
                    <span>Shipping</span>
                    <span>
                      {totals.shippingCost === 0
                        ? 'Free'
                        : formatCurrency(totals.shippingCost)}
                    </span>
                  </div>
                  <div className="summary-line">
                    <span>Tax (8.25%)</span>
                    <span>{formatCurrency(totals.estimatedTax)}</span>
                  </div>
                  <div className="summary-line total">
                    <span>Total</span>
                    <span>{formatCurrency(totals.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
