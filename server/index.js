import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import {
  CATEGORIES,
  createDatabase,
  mapOrderRow,
  mapProductRow,
  mapPromoRow,
  mapShippingRow,
} from './db.js';
import { calculateOrderTotals, calculateUnitPrice } from './pricing.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(db = createDatabase()) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  const getProductStmt = db.prepare('SELECT * FROM products WHERE id = ?');
  const getPromoStmt = db.prepare(
    'SELECT * FROM promo_codes WHERE UPPER(code) = ? AND active = 1'
  );
  const getShippingStmt = db.prepare('SELECT * FROM shipping_methods WHERE id = ?');
  const listShippingStmt = db.prepare(
    'SELECT * FROM shipping_methods ORDER BY sort_order ASC'
  );
  const listGlobalAddonsStmt = db.prepare('SELECT * FROM global_addons');
  const listPromosStmt = db.prepare(
    'SELECT code, type, value, min_subtotal, label FROM promo_codes WHERE active = 1'
  );
  const listWishlistStmt = db.prepare(
    'SELECT product_id FROM wishlist_items ORDER BY created_at DESC'
  );

  app.get('/api/health', (_req, res) => {
    const productsCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
    const ordersCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
    res.json({
      status: 'ok',
      backend: 'Node.js + Express',
      database: 'SQLite (node:sqlite)',
      productsCount,
      ordersCount,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/catalog-meta', (_req, res) => {
    const shippingMethods = listShippingStmt.all().map(mapShippingRow);
    const globalAddons = listGlobalAddonsStmt.all();
    const promoCodes = listPromosStmt.all().map(mapPromoRow);
    res.json({
      categories: CATEGORIES,
      shippingMethods,
      globalAddons,
      promoCodes,
    });
  });

  app.get('/api/products', (req, res) => {
    const { category, search, maxPrice, sort = 'featured' } = req.query;
    const clauses = [];
    const params = [];

    if (category && category !== 'All') {
      clauses.push('category = ?');
      params.push(String(category));
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const parsedMax = Number(maxPrice);
      if (Number.isFinite(parsedMax)) {
        clauses.push('base_price <= ?');
        params.push(parsedMax);
      }
    }

    if (search && String(search).trim() !== '') {
      const like = `%${String(search).trim().toLowerCase()}%`;
      clauses.push(
        '(LOWER(name) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)'
      );
      params.push(like, like, like, like);
    }

    let orderBy = 'featured DESC, rowid ASC';
    if (sort === 'price-asc') orderBy = 'base_price ASC';
    else if (sort === 'price-desc') orderBy = 'base_price DESC';
    else if (sort === 'rating') orderBy = 'rating DESC, review_count DESC';

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM products ${whereSql} ORDER BY ${orderBy}`)
      .all(...params);

    res.json({ products: rows.map(mapProductRow) });
  });

  app.get('/api/products/:id', (req, res) => {
    const row = getProductStmt.get(req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ product: mapProductRow(row) });
  });

  app.get('/api/wishlist', (_req, res) => {
    const rows = listWishlistStmt.all();
    res.json({ wishlist: rows.map((r) => r.product_id) });
  });

  app.post('/api/wishlist/:productId', (req, res) => {
    const { productId } = req.params;
    const product = getProductStmt.get(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const existing = db
      .prepare('SELECT product_id FROM wishlist_items WHERE product_id = ?')
      .get(productId);

    let saved;
    if (existing) {
      db.prepare('DELETE FROM wishlist_items WHERE product_id = ?').run(productId);
      saved = false;
    } else {
      db.prepare('INSERT INTO wishlist_items (product_id) VALUES (?)').run(productId);
      saved = true;
    }

    const wishlist = listWishlistStmt.all().map((r) => r.product_id);
    return res.json({ saved, wishlist });
  });

  app.post('/api/promo/validate', (req, res) => {
    const rawCode = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal ?? 0);

    if (!rawCode) {
      return res.status(400).json({ ok: false, message: 'Enter a promo code.' });
    }

    const row = getPromoStmt.get(rawCode);
    if (!row) {
      return res.status(404).json({
        ok: false,
        message: `Code "${rawCode}" is invalid. Try NORD15 or STUDIO25.`,
      });
    }

    const promo = mapPromoRow(row);
    if (!Number.isFinite(subtotal) || subtotal < promo.minSubtotal) {
      return res.status(400).json({
        ok: false,
        message: `${promo.code} requires a minimum subtotal of $${promo.minSubtotal}.`,
      });
    }

    return res.json({
      ok: true,
      promo,
      message: `Applied: ${promo.label}`,
    });
  });

  app.get('/api/orders', (_req, res) => {
    const orderRows = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50')
      .all();
    const getItemsStmt = db.prepare(
      'SELECT * FROM order_items WHERE order_number = ? ORDER BY id ASC'
    );
    const orders = orderRows.map((row) =>
      mapOrderRow(row, getItemsStmt.all(row.order_number))
    );
    res.json({ orders });
  });

  app.get('/api/orders/:orderNumber', (req, res) => {
    const row = db
      .prepare('SELECT * FROM orders WHERE order_number = ?')
      .get(req.params.orderNumber);
    if (!row) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const items = db
      .prepare('SELECT * FROM order_items WHERE order_number = ? ORDER BY id ASC')
      .all(row.order_number);
    return res.json({ order: mapOrderRow(row, items) });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const customer = body.customer || {};
    const fullName = String(customer.fullName || '').trim();
    const email = String(customer.email || '').trim();
    const address = String(customer.address || '').trim();
    const city = String(customer.city || '').trim();
    const postalCode = String(customer.postalCode || '').trim();
    const cardDigits = String(body.payment?.cardNumber || '').replace(/\s+/g, '');
    const shippingMethodId = String(body.shippingMethodId || 'standard');
    const promoCodeRaw = body.promoCode
      ? String(body.promoCode).trim().toUpperCase()
      : null;
    const requestedGlobalAddonIds = Array.isArray(body.globalAddonIds)
      ? body.globalAddonIds.map(String)
      : [];
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (!fullName) return res.status(400).json({ error: 'Full name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (!address || !city || !postalCode) {
      return res.status(400).json({ error: 'Complete shipping address is required.' });
    }
    if (requestedItems.length === 0) {
      return res.status(400).json({ error: 'Order must include at least one item.' });
    }
    if (cardDigits.length < 12) {
      return res.status(400).json({ error: 'Enter a valid card number (12-16 digits).' });
    }

    const shippingRow = getShippingStmt.get(shippingMethodId);
    if (!shippingRow) {
      return res.status(400).json({ error: 'Invalid shipping method selected.' });
    }
    const shippingMethod = mapShippingRow(shippingRow);

    const allGlobalAddons = listGlobalAddonsStmt.all();
    const activeGlobalAddons = allGlobalAddons.filter((a) =>
      requestedGlobalAddonIds.includes(a.id)
    );

    const promoRow = promoCodeRaw ? getPromoStmt.get(promoCodeRaw) : null;
    const promo = mapPromoRow(promoRow);
    const cardLast4 = cardDigits.slice(-4);
    const orderNumber = `AN-${crypto.randomInt(100000, 999999)}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      const normalizedItems = [];
      let itemsSubtotal = 0;
      const requestedQtyByProduct = new Map();

      for (const item of requestedItems) {
        const productId = String(item.productId || '');
        const quantity = Number(item.quantity);
        if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
          throw Object.assign(new Error('Invalid order item quantity.'), { status: 400 });
        }

        const productRow = getProductStmt.get(productId);
        if (!productRow) {
          throw Object.assign(new Error(`Product "${productId}" not found.`), {
            status: 404,
          });
        }

        const product = mapProductRow(productRow);
        const totalRequested = (requestedQtyByProduct.get(product.id) || 0) + quantity;
        if (totalRequested > product.stockCount) {
          throw Object.assign(
            new Error(
              `Insufficient stock for ${product.name}. Only ${product.stockCount} available.`
            ),
            { status: 409 }
          );
        }
        requestedQtyByProduct.set(product.id, totalRequested);

        const color =
          product.colors.find((c) => c.id === item.colorId) || product.colors[0];
        const addonIds = Array.isArray(item.addonIds) ? item.addonIds.map(String) : [];
        const { edition, selectedAddons, unitPrice } = calculateUnitPrice(
          product,
          item.editionId,
          addonIds
        );
        const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
        itemsSubtotal += lineTotal;

        normalizedItems.push({
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          image: product.image,
          colorId: color.id,
          colorName: color.name,
          editionId: edition.id,
          editionName: edition.name,
          addons: selectedAddons,
          unitPrice,
          quantity,
          lineTotal,
        });
      }

      const totals = calculateOrderTotals({
        itemsSubtotal,
        globalAddons: activeGlobalAddons,
        promo,
        shippingMethod,
      });

      const appliedPromoCode = totals.appliedPromo?.code || null;

      db.prepare(`
        INSERT INTO orders (
          order_number, customer_name, customer_email, shipping_address, city, postal_code,
          shipping_method_id, shipping_method_name, shipping_method_eta,
          promo_code, global_addons_json,
          items_subtotal, global_addons_cost, merchandise_subtotal, discount_amount,
          shipping_cost, estimated_tax, grand_total, card_last4, payment_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderNumber,
        fullName,
        email,
        address,
        city,
        postalCode,
        shippingMethod.id,
        shippingMethod.name,
        shippingMethod.eta,
        appliedPromoCode,
        JSON.stringify(activeGlobalAddons),
        totals.itemsSubtotal,
        totals.globalAddonsCost,
        totals.merchandiseSubtotal,
        totals.discountAmount,
        totals.shippingCost,
        totals.estimatedTax,
        totals.grandTotal,
        cardLast4,
        'paid_simulated',
        'confirmed'
      );

      const insertItemStmt = db.prepare(`
        INSERT INTO order_items (
          order_number, product_id, sku, product_name, image,
          color_id, color_name, edition_id, edition_name, addons_json,
          unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of normalizedItems) {
        insertItemStmt.run(
          orderNumber,
          item.productId,
          item.sku,
          item.productName,
          item.image,
          item.colorId,
          item.colorName,
          item.editionId,
          item.editionName,
          JSON.stringify(item.addons),
          item.unitPrice,
          item.quantity,
          item.lineTotal
        );
      }

      const updateStockStmt = db.prepare(`
        UPDATE products
        SET stock_count = stock_count - ?,
            in_stock = CASE WHEN stock_count - ? > 0 THEN 1 ELSE 0 END
        WHERE id = ?
      `);

      for (const [productId, qty] of requestedQtyByProduct.entries()) {
        updateStockStmt.run(qty, qty, productId);
      }

      db.exec('COMMIT');

      const createdOrderRow = db
        .prepare('SELECT * FROM orders WHERE order_number = ?')
        .get(orderNumber);
      const createdItems = db
        .prepare('SELECT * FROM order_items WHERE order_number = ? ORDER BY id ASC')
        .all(orderNumber);

      return res.status(201).json({
        order: mapOrderRow(createdOrderRow, createdItems),
      });
    } catch (err) {
      db.exec('ROLLBACK');
      const status = err.status || 500;
      return res.status(status).json({
        error: status < 500 ? err.message : 'Failed to process order.',
      });
    }
  });

  // Serve production frontend build locally (Vercel serves static files via CDN)
  if (!process.env.VERCEL) {
    const distDir = path.join(__dirname, '..', 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const port = Number(process.env.PORT) || 5000;
  const db = createDatabase();
  const app = createApp(db);

  app.listen(port, () => {
    console.log(`Atelier Nord API running at http://localhost:${port}`);
    console.log('Database: SQLite (server/data/ecommerce.db)');
  });
}
