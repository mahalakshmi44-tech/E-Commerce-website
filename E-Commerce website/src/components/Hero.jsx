import { ArrowRight, Sparkles } from 'lucide-react';

export function Hero({ onExploreCatalog, onInspectFeatured }) {
  return (
    <section className="hero-section" aria-label="Featured collection">
      <div className="hero-copy-card">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> Autumn Studio Edition · 2026
          </span>
          <h1 className="hero-title">
            Quiet objects built for <em>considered</em> daily work.
          </h1>
          <p className="hero-subtitle">
            Architectural acoustics, tactile input instruments, and wheel-thrown
            ceramics milled from honest materials—anodized aluminum, solid brass,
            and Japanese stoneware.
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn-primary"
              onClick={onExploreCatalog}
            >
              Browse Catalog <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={onInspectFeatured}
            >
              Inspect Klang 01
            </button>
          </div>
        </div>

        <div className="hero-metrics">
          <div>
            <div className="metric-value">10 Objects</div>
            <div className="metric-label">Small-batch studio goods</div>
          </div>
          <div>
            <div className="metric-value">2-Day Dispatch</div>
            <div className="metric-label">Free shipping $200+</div>
          </div>
          <div>
            <div className="metric-value">3-Yr Warranty</div>
            <div className="metric-label">Modular repairable parts</div>
          </div>
        </div>
      </div>

      <div className="hero-visual-card">
        <img
          src="/images/hero-studio.jpg"
          alt="Minimalist Scandinavian oak desk setup with aluminum speaker, task lamp, ceramic carafe, and mechanical keyboard"
        />
        <div className="hero-floating-tag">
          <div>
            <div className="hero-tag-title">The Complete Studio Desk</div>
            <div className="hero-tag-sub">
              Customize editions, finishes & bespoke engraving
            </div>
          </div>
          <button
            type="button"
            className="quick-add-btn"
            onClick={onExploreCatalog}
          >
            Shop All
          </button>
        </div>
      </div>
    </section>
  );
}
