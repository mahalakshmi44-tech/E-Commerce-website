export function Footer({ onSelectCategory }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <div className="brand-name" style={{ marginBottom: 10 }}>
            Atelier Nord
          </div>
          <p style={{ margin: 0, maxWidth: '34ch' }}>
            Architectural studio objects, tactile desk tools, and small-batch
            ceramics designed for longevity and repairability.
          </p>
        </div>

        <div>
          <h3 className="footer-heading">Collections</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              'Audio & Tech',
              'Desk & Studio',
              'Home & Ceramics',
              'Carry & Timepieces',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onSelectCategory(cat);
                  document
                    .getElementById('catalog-section')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  color: 'inherit',
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="footer-heading">Promo Codes</h3>
          <p style={{ margin: '0 0 6px' }}>
            <code>NORD15</code> — 15% off all orders
          </p>
          <p style={{ margin: '0 0 6px' }}>
            <code>STUDIO25</code> — $25 off orders $150+
          </p>
          <p style={{ margin: 0 }}>
            <code>FREESHIP</code> — Free standard shipping
          </p>
        </div>

        <div>
          <h3 className="footer-heading">Studio Promise</h3>
          <p style={{ margin: '0 0 6px' }}>Free standard shipping over $200</p>
          <p style={{ margin: '0 0 6px' }}>30-day studio trial</p>
          <p style={{ margin: 0 }}>3-year modular warranty</p>
        </div>
      </div>
    </footer>
  );
}
