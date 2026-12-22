import { describe, expect, it, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { PRODUCTS } from '../data/products';
import App from '../App';

describe('Atelier Nord E-Commerce Storefront', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options = {}) => {
        if (String(url).startsWith('/api/products')) {
          return { ok: true, json: async () => ({ products: PRODUCTS }) };
        }
        if (String(url) === '/api/wishlist') {
          return { ok: true, json: async () => ({ wishlist: [] }) };
        }
        if (String(url) === '/api/orders' && options.method === 'POST') {
          const body = JSON.parse(options.body);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              order: {
                orderNumber: 'AN-123456',
                placedAt: new Date().toISOString(),
                customerName: body.customer.fullName,
                customerEmail: body.customer.email,
                shippingAddress: `${body.customer.address}, ${body.customer.city} ${body.customer.postalCode}`,
                shippingMethod: { id: 'standard', name: 'Standard Ground', eta: '4–6 business days' },
                items: [
                  {
                    itemKey: 'kyoto-pour-over-carafe__speckled-oat__carafe-dripper__',
                    name: 'Sora Stoneware Pour-Over Set',
                    edition: { name: 'Dripper + Carafe (2 pc)' },
                    unitPrice: 88,
                    quantity: 2,
                  },
                ],
                totals: { grandTotal: 188.45 },
              },
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) };
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('filters catalog by category and search query', () => {
    render(<App />);

    expect(screen.getAllByTestId(/product-card-/)).toHaveLength(10);

    const searchInput = screen.getByLabelText(/search products/i);
    fireEvent.change(searchInput, { target: { value: 'stoneware' } });

    expect(screen.getAllByTestId(/product-card-/)).toHaveLength(1);
    expect(screen.getByText('Sora Stoneware Pour-Over Set')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear search/i }));
    expect(screen.getAllByTestId(/product-card-/)).toHaveLength(10);

    const categoryTabs = screen.getByRole('tablist', { name: /filter by category/i });
    fireEvent.click(within(categoryTabs).getByRole('tab', { name: 'Audio & Tech' }));
    expect(screen.getAllByTestId(/product-card-/)).toHaveLength(2);
  });

  it('supports product detail configuration with edition & addon price modifiers', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Klang 01 Reference Headphones'));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Klang 01 Reference Headphones')).toBeInTheDocument();

    // Base $340 + Studio DAC Bundle (+$65) + Monogram Laser Etching (+$18) = $423
    fireEvent.click(within(dialog).getByText('Studio DAC Bundle'));
    fireEvent.click(within(dialog).getByText('Monogram Laser Etching'));

    const addBtn = within(dialog).getByRole('button', { name: /Add to Bag · \$423/i });
    expect(addBtn).toBeInTheDocument();
    fireEvent.click(addBtn);

    expect(screen.getByTestId('header-cart-count')).toHaveTextContent('1');
    const stickyRail = screen.getByLabelText('Sticky shopping cart');
    expect(
      within(stickyRail).getByText('Studio DAC Bundle', { exact: false })
    ).toBeInTheDocument();
    expect(
      within(stickyRail).getByText('+Monogram Laser Etching ($18)')
    ).toBeInTheDocument();
  });

  it('applies promo codes, global price modifiers, and completes simulated checkout', async () => {
    render(<App />);

    // Quick add Sora Pour-Over ($88)
    const carafeCard = screen.getByTestId('product-card-kyoto-pour-over-carafe');
    fireEvent.click(within(carafeCard).getByRole('button', { name: /Add/i }));

    const stickyRail = screen.getByLabelText('Sticky shopping cart');
    // Quantity -> 2 ($176)
    fireEvent.click(
      within(stickyRail).getByLabelText(/Increase quantity of Sora Stoneware/i)
    );

    // Toggle global addon: Linen Gift Wrap (+$12) -> Merchandise $188
    fireEvent.click(within(stickyRail).getByText('Linen Gift Wrap & Wax Seal'));

    // Apply STUDIO25 ($25 off $150+)
    const promoInput = within(stickyRail).getByLabelText('Promo code');
    fireEvent.change(promoInput, { target: { value: 'STUDIO25' } });
    fireEvent.click(within(stickyRail).getByRole('button', { name: 'Apply' }));

    expect(within(stickyRail).getByText('STUDIO25')).toBeInTheDocument();
    expect(within(stickyRail).getByText('-$25')).toBeInTheDocument();

    // Proceed to Checkout
    fireEvent.click(
      within(stickyRail).getByRole('button', { name: /Proceed to Checkout/i })
    );

    const checkout = screen.getByRole('dialog', { name: /Simulated checkout/i });
    fireEvent.change(within(checkout).getByLabelText('Full Name'), {
      target: { value: 'Maja Lind' },
    });
    fireEvent.change(within(checkout).getByLabelText('Email'), {
      target: { value: 'maja@nord.studio' },
    });
    fireEvent.change(within(checkout).getByLabelText('Street Address'), {
      target: { value: '12 Harbor Way' },
    });
    fireEvent.change(within(checkout).getByLabelText('City'), {
      target: { value: 'Seattle' },
    });
    fireEvent.change(within(checkout).getByLabelText('Postal Code'), {
      target: { value: '98101' },
    });
    fireEvent.click(
      within(checkout).getByRole('button', { name: /Continue to Payment/i })
    );

    fireEvent.change(within(checkout).getByLabelText('Card Number'), {
      target: { value: '4242424242424242' },
    });
    fireEvent.change(within(checkout).getByLabelText('Expiry (MM/YY)'), {
      target: { value: '09/28' },
    });
    fireEvent.change(within(checkout).getByLabelText('CVC'), {
      target: { value: '123' },
    });
    fireEvent.click(within(checkout).getByRole('button', { name: /Complete Order/i }));

    expect(
      await within(checkout).findByText(/Thank you, Maja Lind/i, {}, { timeout: 2000 })
    ).toBeInTheDocument();
    expect(screen.getByTestId('header-cart-count')).toHaveTextContent('0');
  });

  it('filters by max price slider', () => {
    render(<App />);
    const slider = screen.getByLabelText('Maximum base price');
    fireEvent.change(slider, { target: { value: '100' } });

    // Products <= $100: Sora ($88), Walnut Valet ($95), Terra Tumbler ($44)
    expect(screen.getAllByTestId(/product-card-/)).toHaveLength(3);
  });
});
