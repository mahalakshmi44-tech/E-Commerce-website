import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { GLOBAL_ADDONS, PROMO_CODES, SHIPPING_METHODS } from '../data/products';

const CartContext = createContext(null);

const STORAGE_KEY = 'atelier_nord_cart_v1';
const TAX_RATE = 0.0825;

const initialState = {
  items: [],
  promoCode: null,
  shippingMethodId: 'standard',
  globalAddons: [],
  isCartOpen: false,
  isCheckoutOpen: false,
  lastOrder: null,
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    return {
      ...initialState,
      items: Array.isArray(parsed.items) ? parsed.items : [],
      promoCode: parsed.promoCode || null,
      shippingMethodId: parsed.shippingMethodId || 'standard',
      globalAddons: Array.isArray(parsed.globalAddons) ? parsed.globalAddons : [],
    };
  } catch {
    return initialState;
  }
}

export function buildCartItemKey(productId, colorId, editionId, addonIds = []) {
  const sortedAddons = [...addonIds].sort().join(',');
  return `${productId}__${colorId}__${editionId}__${sortedAddons}`;
}

export function calculateUnitPrice(product, editionId, addonIds = []) {
  const edition =
    product.editions.find((e) => e.id === editionId) || product.editions[0];
  const addonSum = (product.productAddons || [])
    .filter((a) => addonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  return product.basePrice + (edition?.priceDelta || 0) + addonSum;
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const {
        product,
        colorId,
        editionId,
        addonIds = [],
        quantity = 1,
        openDrawer = false,
      } = action.payload;
      const color = product.colors.find((c) => c.id === colorId) || product.colors[0];
      const edition =
        product.editions.find((e) => e.id === editionId) || product.editions[0];
      const selectedAddons = (product.productAddons || []).filter((a) =>
        addonIds.includes(a.id)
      );
      const itemKey = buildCartItemKey(
        product.id,
        color.id,
        edition.id,
        selectedAddons.map((a) => a.id)
      );
      const unitPrice = calculateUnitPrice(
        product,
        edition.id,
        selectedAddons.map((a) => a.id)
      );

      const existingIndex = state.items.findIndex((item) => item.itemKey === itemKey);
      let nextItems;
      if (existingIndex > -1) {
        nextItems = state.items.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
            : item
        );
      } else {
        nextItems = [
          ...state.items,
          {
            itemKey,
            productId: product.id,
            sku: product.sku,
            name: product.name,
            image: product.image,
            category: product.category,
            basePrice: product.basePrice,
            unitPrice,
            color,
            edition,
            addons: selectedAddons,
            quantity,
          },
        ];
      }

      return {
        ...state,
        items: nextItems,
        isCartOpen: openDrawer ? true : state.isCartOpen,
      };
    }

    case 'UPDATE_QUANTITY': {
      const { itemKey, delta } = action.payload;
      const nextItems = state.items
        .map((item) =>
          item.itemKey === itemKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0);
      return { ...state, items: nextItems };
    }

    case 'REMOVE_ITEM': {
      return {
        ...state,
        items: state.items.filter((item) => item.itemKey !== action.payload),
      };
    }

    case 'TOGGLE_GLOBAL_ADDON': {
      const addonId = action.payload;
      const exists = state.globalAddons.includes(addonId);
      return {
        ...state,
        globalAddons: exists
          ? state.globalAddons.filter((id) => id !== addonId)
          : [...state.globalAddons, addonId],
      };
    }

    case 'SET_PROMO_CODE': {
      return { ...state, promoCode: action.payload };
    }

    case 'SET_SHIPPING_METHOD': {
      return { ...state, shippingMethodId: action.payload };
    }

    case 'SET_CART_OPEN': {
      return { ...state, isCartOpen: action.payload };
    }

    case 'SET_CHECKOUT_OPEN': {
      return {
        ...state,
        isCheckoutOpen: action.payload,
        isCartOpen: action.payload ? false : state.isCartOpen,
      };
    }

    case 'COMPLETE_ORDER': {
      return {
        ...state,
        items: [],
        promoCode: null,
        globalAddons: [],
        shippingMethodId: 'standard',
        isCartOpen: false,
        lastOrder: action.payload,
      };
    }

    case 'CLEAR_LAST_ORDER': {
      return { ...state, lastOrder: null, isCheckoutOpen: false };
    }

    case 'CLEAR_CART': {
      return {
        ...state,
        items: [],
        promoCode: null,
        globalAddons: [],
      };
    }

    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          items: state.items,
          promoCode: state.promoCode,
          shippingMethodId: state.shippingMethodId,
          globalAddons: state.globalAddons,
        })
      );
    } catch {
      // Ignore storage write restrictions
    }
  }, [state.items, state.promoCode, state.shippingMethodId, state.globalAddons]);

  const totals = useMemo(() => {
    const itemsSubtotal = state.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const totalCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

    const activeGlobalAddons = GLOBAL_ADDONS.filter((a) =>
      state.globalAddons.includes(a.id)
    );
    const globalAddonsCost =
      state.items.length > 0
        ? activeGlobalAddons.reduce((sum, a) => sum + a.price, 0)
        : 0;

    const merchandiseSubtotal = itemsSubtotal + globalAddonsCost;

    const promo = state.promoCode ? PROMO_CODES[state.promoCode] : null;
    let discountAmount = 0;
    if (promo && merchandiseSubtotal >= promo.minSubtotal) {
      if (promo.type === 'percent') {
        discountAmount = +(merchandiseSubtotal * (promo.value / 100)).toFixed(2);
      } else if (promo.type === 'fixed') {
        discountAmount = Math.min(merchandiseSubtotal, promo.value);
      }
    }

    const discountedSubtotal = Math.max(0, merchandiseSubtotal - discountAmount);

    const selectedShipping =
      SHIPPING_METHODS.find((m) => m.id === state.shippingMethodId) ||
      SHIPPING_METHODS[0];

    let shippingCost = 0;
    if (state.items.length > 0) {
      const qualifiesFreeStandard =
        selectedShipping.freeThreshold !== null &&
        merchandiseSubtotal >= selectedShipping.freeThreshold;
      const hasFreeShipPromo =
        promo?.type === 'shipping' && selectedShipping.id === 'standard';
      shippingCost =
        qualifiesFreeStandard || hasFreeShipPromo ? 0 : selectedShipping.price;
    }

    const estimatedTax = +(discountedSubtotal * TAX_RATE).toFixed(2);
    const grandTotal = +(discountedSubtotal + shippingCost + estimatedTax).toFixed(2);

    const freeShippingThreshold = 200;
    const freeShippingRemaining = Math.max(0, freeShippingThreshold - merchandiseSubtotal);
    const freeShippingProgress = Math.min(
      100,
      Math.round((merchandiseSubtotal / freeShippingThreshold) * 100)
    );

    return {
      totalCount,
      itemsSubtotal,
      globalAddonsCost,
      merchandiseSubtotal,
      promo,
      discountAmount,
      discountedSubtotal,
      selectedShipping,
      shippingCost,
      estimatedTax,
      grandTotal,
      freeShippingThreshold,
      freeShippingRemaining,
      freeShippingProgress,
    };
  }, [state.items, state.promoCode, state.shippingMethodId, state.globalAddons]);

  const applyPromoCode = (rawCode) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Enter a promo code.' };
    }
    const found = PROMO_CODES[normalized];
    if (!found) {
      return { ok: false, message: `Code "${normalized}" is invalid. Try NORD15 or STUDIO25.` };
    }
    if (totals.merchandiseSubtotal < found.minSubtotal) {
      return {
        ok: false,
        message: `${normalized} requires a minimum subtotal of $${found.minSubtotal}.`,
      };
    }
    dispatch({ type: 'SET_PROMO_CODE', payload: normalized });
    return { ok: true, message: `Applied: ${found.label}` };
  };

  const value = {
    ...state,
    totals,
    addItem: (payload) => dispatch({ type: 'ADD_ITEM', payload }),
    updateQuantity: (itemKey, delta) =>
      dispatch({ type: 'UPDATE_QUANTITY', payload: { itemKey, delta } }),
    removeItem: (itemKey) => dispatch({ type: 'REMOVE_ITEM', payload: itemKey }),
    toggleGlobalAddon: (addonId) =>
      dispatch({ type: 'TOGGLE_GLOBAL_ADDON', payload: addonId }),
    applyPromoCode,
    removePromoCode: () => dispatch({ type: 'SET_PROMO_CODE', payload: null }),
    setShippingMethod: (id) => dispatch({ type: 'SET_SHIPPING_METHOD', payload: id }),
    openCart: () => dispatch({ type: 'SET_CART_OPEN', payload: true }),
    closeCart: () => dispatch({ type: 'SET_CART_OPEN', payload: false }),
    openCheckout: () => dispatch({ type: 'SET_CHECKOUT_OPEN', payload: true }),
    closeCheckout: () => dispatch({ type: 'SET_CHECKOUT_OPEN', payload: false }),
    completeOrder: (order) => dispatch({ type: 'COMPLETE_ORDER', payload: order }),
    clearLastOrder: () => dispatch({ type: 'CLEAR_LAST_ORDER' }),
    clearCart: () => dispatch({ type: 'CLEAR_CART' }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
