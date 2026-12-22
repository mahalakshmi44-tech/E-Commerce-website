export const TAX_RATE = 0.0825;

export function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateUnitPrice(product, editionId, addonIds = []) {
  const edition =
    product.editions.find((e) => e.id === editionId) || product.editions[0];
  const selectedAddons = (product.productAddons || []).filter((a) =>
    addonIds.includes(a.id)
  );
  const addonSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  return {
    edition,
    selectedAddons,
    unitPrice: roundMoney(product.basePrice + (edition?.priceDelta || 0) + addonSum),
  };
}

export function calculateOrderTotals({
  itemsSubtotal,
  globalAddons = [],
  promo = null,
  shippingMethod,
}) {
  const globalAddonsCost = roundMoney(
    globalAddons.reduce((sum, addon) => sum + addon.price, 0)
  );
  const merchandiseSubtotal = roundMoney(itemsSubtotal + globalAddonsCost);

  let discountAmount = 0;
  let appliedPromo = null;
  if (promo && merchandiseSubtotal >= promo.minSubtotal) {
    appliedPromo = promo;
    if (promo.type === 'percent') {
      discountAmount = roundMoney(merchandiseSubtotal * (promo.value / 100));
    } else if (promo.type === 'fixed') {
      discountAmount = Math.min(merchandiseSubtotal, promo.value);
    }
  }

  const discountedSubtotal = roundMoney(
    Math.max(0, merchandiseSubtotal - discountAmount)
  );

  const qualifiesFreeStandard =
    shippingMethod.freeThreshold !== null &&
    merchandiseSubtotal >= shippingMethod.freeThreshold;
  const hasFreeShipPromo =
    appliedPromo?.type === 'shipping' && shippingMethod.id === 'standard';
  const shippingCost =
    qualifiesFreeStandard || hasFreeShipPromo ? 0 : shippingMethod.price;

  const estimatedTax = roundMoney(discountedSubtotal * TAX_RATE);
  const grandTotal = roundMoney(
    discountedSubtotal + shippingCost + estimatedTax
  );

  return {
    itemsSubtotal: roundMoney(itemsSubtotal),
    globalAddonsCost,
    merchandiseSubtotal,
    appliedPromo,
    discountAmount,
    discountedSubtotal,
    shippingCost,
    estimatedTax,
    grandTotal,
  };
}
