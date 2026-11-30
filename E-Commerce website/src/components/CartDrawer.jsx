import { useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { CartPanelContent } from './CartPanelContent';

export function CartDrawer() {
  const { isCartOpen, closeCart } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag drawer"
      onClick={closeCart}
    >
      <aside className="cart-drawer-panel" onClick={(e) => e.stopPropagation()}>
        <CartPanelContent onClose={closeCart} showCloseButton />
      </aside>
    </div>
  );
}
