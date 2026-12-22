import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  CATEGORIES,
  GLOBAL_ADDONS,
  PRODUCTS,
  PROMO_CODES,
  SHIPPING_METHODS,
} from '../src/data/products.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_DB_PATH =
  process.env.DB_PATH ||
  (process.env.VERCEL
    ? path.join('/tmp', 'ecommerce.db')
    : path.join(__dirname, 'data', 'ecommerce.db'));

export function createDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  initSchema(db);
  seedDatabase(db);
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      base_price REAL NOT NULL,
      compare_at_price REAL,
      rating REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      in_stock INTEGER NOT NULL DEFAULT 1,
      stock_count INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      colors_json TEXT NOT NULL,
      editions_json TEXT NOT NULL,
      addons_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('percent', 'fixed', 'shipping')),
      value REAL NOT NULL,
      min_subtotal REAL NOT NULL DEFAULT 0,
      label TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS shipping_methods (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      eta TEXT NOT NULL,
      price REAL NOT NULL,
      free_threshold REAL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS global_addons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_number TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      shipping_method_id TEXT NOT NULL,
      shipping_method_name TEXT NOT NULL,
      shipping_method_eta TEXT NOT NULL,
      promo_code TEXT,
      global_addons_json TEXT NOT NULL,
      items_subtotal REAL NOT NULL,
      global_addons_cost REAL NOT NULL,
      merchandise_subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL,
      shipping_cost REAL NOT NULL,
      estimated_tax REAL NOT NULL,
      grand_total REAL NOT NULL,
      card_last4 TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'paid_simulated',
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (shipping_method_id) REFERENCES shipping_methods(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL,
      product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      product_name TEXT NOT NULL,
      image TEXT NOT NULL,
      color_id TEXT NOT NULL,
      color_name TEXT NOT NULL,
      edition_id TEXT NOT NULL,
      edition_name TEXT NOT NULL,
      addons_json TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_number) REFERENCES orders(order_number) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      product_id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_number ON order_items(order_number);
  `);
}

function seedDatabase(db) {
  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (
      id, sku, name, subtitle, category, base_price, compare_at_price,
      rating, review_count, badge, in_stock, stock_count, image, featured,
      description, specs_json, colors_json, editions_json, addons_json
    ) VALUES (
      @id, @sku, @name, @subtitle, @category, @base_price, @compare_at_price,
      @rating, @review_count, @badge, @in_stock, @stock_count, @image, @featured,
      @description, @specs_json, @colors_json, @editions_json, @addons_json
    )
  `);

  const insertPromo = db.prepare(`
    INSERT OR IGNORE INTO promo_codes (code, type, value, min_subtotal, label, active)
    VALUES (@code, @type, @value, @min_subtotal, @label, 1)
  `);

  const insertShipping = db.prepare(`
    INSERT OR IGNORE INTO shipping_methods (id, name, eta, price, free_threshold, sort_order)
    VALUES (@id, @name, @eta, @price, @free_threshold, @sort_order)
  `);

  const insertAddon = db.prepare(`
    INSERT OR IGNORE INTO global_addons (id, name, description, price)
    VALUES (@id, @name, @description, @price)
  `);

  db.exec('BEGIN');
  try {
    for (const p of PRODUCTS) {
      insertProduct.run({
        id: p.id,
        sku: p.sku,
        name: p.name,
        subtitle: p.subtitle,
        category: p.category,
        base_price: p.basePrice,
        compare_at_price: p.compareAtPrice ?? null,
        rating: p.rating,
        review_count: p.reviewCount,
        badge: p.badge ?? null,
        in_stock: p.inStock ? 1 : 0,
        stock_count: p.stockCount,
        image: p.image,
        featured: p.featured ? 1 : 0,
        description: p.description,
        specs_json: JSON.stringify(p.specs || []),
        colors_json: JSON.stringify(p.colors || []),
        editions_json: JSON.stringify(p.editions || []),
        addons_json: JSON.stringify(p.productAddons || []),
      });
    }

    for (const promo of Object.values(PROMO_CODES)) {
      insertPromo.run({
        code: promo.code,
        type: promo.type,
        value: promo.value,
        min_subtotal: promo.minSubtotal,
        label: promo.label,
      });
    }

    SHIPPING_METHODS.forEach((method, idx) => {
      insertShipping.run({
        id: method.id,
        name: method.name,
        eta: method.eta,
        price: method.price,
        free_threshold: method.freeThreshold ?? null,
        sort_order: idx,
      });
    });

    for (const addon of GLOBAL_ADDONS) {
      insertAddon.run({
        id: addon.id,
        name: addon.name,
        description: addon.description,
        price: addon.price,
      });
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function mapProductRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category,
    basePrice: row.base_price,
    compareAtPrice: row.compare_at_price,
    rating: row.rating,
    reviewCount: row.review_count,
    badge: row.badge,
    inStock: Boolean(row.in_stock) && row.stock_count > 0,
    stockCount: row.stock_count,
    image: row.image,
    featured: Boolean(row.featured),
    description: row.description,
    specs: JSON.parse(row.specs_json),
    colors: JSON.parse(row.colors_json),
    editions: JSON.parse(row.editions_json),
    productAddons: JSON.parse(row.addons_json),
  };
}

export function mapShippingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    eta: row.eta,
    price: row.price,
    freeThreshold: row.free_threshold,
  };
}

export function mapPromoRow(row) {
  if (!row) return null;
  return {
    code: row.code,
    type: row.type,
    value: row.value,
    minSubtotal: row.min_subtotal,
    label: row.label,
  };
}

export function mapOrderRow(row, itemRows = []) {
  return {
    orderNumber: row.order_number,
    placedAt: row.created_at,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    shippingAddress: `${row.shipping_address}, ${row.city} ${row.postal_code}`,
    shippingMethod: {
      id: row.shipping_method_id,
      name: row.shipping_method_name,
      eta: row.shipping_method_eta,
    },
    promoCode: row.promo_code,
    globalAddons: JSON.parse(row.global_addons_json),
    cardLast4: row.card_last4,
    paymentStatus: row.payment_status,
    status: row.status,
    items: itemRows.map((item) => ({
      id: item.id,
      itemKey: `${item.product_id}__${item.color_id}__${item.edition_id}__${JSON.parse(item.addons_json)
        .map((a) => a.id)
        .sort()
        .join(',')}`,
      productId: item.product_id,
      sku: item.sku,
      name: item.product_name,
      image: item.image,
      color: { id: item.color_id, name: item.color_name },
      edition: { id: item.edition_id, name: item.edition_name },
      addons: JSON.parse(item.addons_json),
      unitPrice: item.unit_price,
      quantity: item.quantity,
      lineTotal: item.line_total,
    })),
    totals: {
      itemsSubtotal: row.items_subtotal,
      globalAddonsCost: row.global_addons_cost,
      merchandiseSubtotal: row.merchandise_subtotal,
      discountAmount: row.discount_amount,
      shippingCost: row.shipping_cost,
      estimatedTax: row.estimated_tax,
      grandTotal: row.grand_total,
    },
  };
}

export { CATEGORIES };
