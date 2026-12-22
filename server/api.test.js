import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from './db.js';
import { createApp } from './index.js';

describe('Atelier Nord Backend API + SQLite Database', () => {
  let server;
  let baseUrl;
  let db;

  beforeAll(async () => {
    db = createDatabase(':memory:');
    const app = createApp(db);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db) db.close();
  });

  it('reports health and seeded product count', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe('ok');
    expect(data.productsCount).toBe(10);
    expect(data.ordersCount).toBe(0);
  });

  it('filters products via query parameters from SQLite', async () => {
    const res = await fetch(`${baseUrl}/api/products?category=Audio%20%26%20Tech`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.products).toHaveLength(2);

    const searchRes = await fetch(`${baseUrl}/api/products?search=stoneware`);
    const searchData = await searchRes.json();
    expect(searchData.products).toHaveLength(1);
    expect(searchData.products[0].id).toBe('kyoto-pour-over-carafe');
  });

  it('persists wishlist toggles in SQLite', async () => {
    const toggle1 = await fetch(`${baseUrl}/api/wishlist/klang-01-headphones`, {
      method: 'POST',
    });
    const d1 = await toggle1.json();
    expect(d1.saved).toBe(true);
    expect(d1.wishlist).toContain('klang-01-headphones');

    const toggle2 = await fetch(`${baseUrl}/api/wishlist/klang-01-headphones`, {
      method: 'POST',
    });
    const d2 = await toggle2.json();
    expect(d2.saved).toBe(false);
    expect(d2.wishlist).not.toContain('klang-01-headphones');
  });

  it('validates promo codes server-side', async () => {
    const failRes = await fetch(`${baseUrl}/api/promo/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'STUDIO25', subtotal: 80 }),
    });
    expect(failRes.status).toBe(400);

    const okRes = await fetch(`${baseUrl}/api/promo/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'STUDIO25', subtotal: 188 }),
    });
    expect(okRes.status).toBe(200);
    const okData = await okRes.json();
    expect(okData.ok).toBe(true);
    expect(okData.promo.code).toBe('STUDIO25');
  });

  it('creates an order, computes totals server-side, stores in SQLite, and decrements stock', async () => {
    const beforeProd = await fetch(`${baseUrl}/api/products/kyoto-pour-over-carafe`).then((r) =>
      r.json()
    );
    const initialStock = beforeProd.product.stockCount;

    const createRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: {
          fullName: 'Maja Lind',
          email: 'maja@nord.studio',
          address: '12 Harbor Way',
          city: 'Seattle',
          postalCode: '98101',
        },
        payment: { cardNumber: '4242 4242 4242 4242' },
        shippingMethodId: 'standard',
        promoCode: 'STUDIO25',
        globalAddonIds: ['gift-wrap'],
        items: [
          {
            productId: 'kyoto-pour-over-carafe',
            colorId: 'speckled-oat',
            editionId: 'carafe-dripper',
            addonIds: [],
            quantity: 2,
          },
        ],
      }),
    });

    expect(createRes.status).toBe(201);
    const { order } = await createRes.json();
    expect(order.orderNumber).toMatch(/^AN-\d{6}$/);
    expect(order.cardLast4).toBe('4242');
    // 2 * $88 = $176 + $12 gift-wrap = $188 merchandise - $25 STUDIO25 = $163
    // Shipping $12 (merchandise $188 < $200) + tax 8.25% of $163 ($13.45) = $188.45
    expect(order.totals.itemsSubtotal).toBe(176);
    expect(order.totals.globalAddonsCost).toBe(12);
    expect(order.totals.merchandiseSubtotal).toBe(188);
    expect(order.totals.discountAmount).toBe(25);
    expect(order.totals.shippingCost).toBe(12);
    expect(order.totals.estimatedTax).toBe(13.45);
    expect(order.totals.grandTotal).toBe(188.45);

    const afterProd = await fetch(`${baseUrl}/api/products/kyoto-pour-over-carafe`).then((r) =>
      r.json()
    );
    expect(afterProd.product.stockCount).toBe(initialStock - 2);

    const listOrders = await fetch(`${baseUrl}/api/orders`).then((r) => r.json());
    expect(listOrders.orders).toHaveLength(1);
    expect(listOrders.orders[0].orderNumber).toBe(order.orderNumber);

    const singleOrder = await fetch(`${baseUrl}/api/orders/${order.orderNumber}`).then((r) =>
      r.json()
    );
    expect(singleOrder.order.customerEmail).toBe('maja@nord.studio');
  });

  it('rejects orders exceeding available stock', async () => {
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: {
          fullName: 'Test Buyer',
          email: 'test@example.com',
          address: '1 Main St',
          city: 'NYC',
          postalCode: '10001',
        },
        payment: { cardNumber: '4242424242424242' },
        shippingMethodId: 'standard',
        items: [
          {
            productId: 'kronos-titanium-watch',
            quantity: 50,
          },
        ],
      }),
    });
    expect(res.status).toBe(409);
  });
});
