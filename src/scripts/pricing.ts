/**
 * Hostamble V2 Interactive Pricing Switcher & Checkout Synchronizer
 * - Supports 3 billing cycles: monthly, semiannual (6 Months), annual (12 Months)
 * - 12 Months (annual) selected by default
 * - Dynamic WHMCS direct-checkout billingcycle & currency synchronization
 * - Collapsible "Show all features" drawer support
 */

import { WHMCS_CONFIG } from '../data/pricing';
import { getCurrency, type Currency } from './currency';

const WHMCS_CYCLE_MAP: Record<string, string> = {
  monthly: 'monthly',
  semiannual: 'semiannually',
  annual: 'annually',
};

let currentActiveCycle: 'monthly' | 'semiannual' | 'annual' = 'annual';

function normalizeCycle(plan: string): 'monthly' | 'semiannual' | 'annual' {
  if (plan === 'semiannual' || plan === 'semiannually') return 'semiannual';
  if (plan === 'annual' || plan === 'annually') return 'annual';
  return 'monthly';
}

function syncCheckoutLinks(cycle: 'monthly' | 'semiannual' | 'annual', currency: Currency): void {
  const whmcsCycle = WHMCS_CYCLE_MAP[cycle] || 'monthly';
  const currencyId = WHMCS_CONFIG.currencyIds[currency];

  document.querySelectorAll<HTMLAnchorElement>('.pricing-btn a, .plan-cta-btn').forEach((btn) => {
    const rawHref = btn.getAttribute('data-base-url') || btn.href;
    if (!rawHref) return;

    if (rawHref.includes('cart.php')) {
      try {
        const url = new URL(rawHref, window.location.origin);
        url.searchParams.set('billingcycle', whmcsCycle);
        if (typeof currencyId === 'number') {
          url.searchParams.set('currency', String(currencyId));
        } else {
          url.searchParams.delete('currency');
        }
        btn.href = url.toString();
      } catch {
        const cleanUrl = rawHref
          .replace(/([?&])billingcycle=[^&]*/i, '')
          .replace(/([?&])currency=[^&]*/i, '');
        const sep = cleanUrl.includes('?') ? '&' : '?';
        const currParam = typeof currencyId === 'number' ? `&currency=${currencyId}` : '';
        btn.href = `${cleanUrl}${sep}billingcycle=${whmcsCycle}${currParam}`;
      }
    }
  });
}

export function updatePricing(plan: 'monthly' | 'semiannual' | 'annual' | string): void {
  const normalized = normalizeCycle(plan);
  currentActiveCycle = normalized;

  // 1. Update data-cycle attribute on all pricing grids/wrappers
  const grids = document.querySelectorAll<HTMLElement>('.pricing-grid, #hosting-pricing-grid, .pricing-table-wrapper');
  grids.forEach((g) => {
    g.setAttribute('data-cycle', normalized);
  });

  // 2. Update active highlight & aria-pressed on all duration switcher tabs
  const allNavLinks = document.querySelectorAll<HTMLElement>('.pricing-billing-duration .nav-link, .pricing-duration-toggle button');
  allNavLinks.forEach((btn) => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  });

  const targetBtn = document.getElementById(`${normalized}-plan-btn`);
  if (targetBtn) {
    targetBtn.classList.add('active');
    targetBtn.setAttribute('aria-pressed', 'true');
  }

  allNavLinks.forEach((btn) => {
    const cycleAttr = btn.getAttribute('data-cycle');
    const onclickAttr = btn.getAttribute('onclick') || '';
    if (
      cycleAttr === normalized ||
      onclickAttr.includes(`'${normalized}'`) ||
      onclickAttr.includes(`"${normalized}"`)
    ) {
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
    }
  });

  // 3. Toggle pricing visibility across the 3 supported cycles
  const plans: Array<'monthly' | 'semiannual' | 'annual'> = ['monthly', 'semiannual', 'annual'];
  plans.forEach((p) => {
    document.querySelectorAll<HTMLElement>(`.${p}-pricing`).forEach((el) => {
      el.style.display = p === normalized ? 'block' : 'none';
    });
    document.querySelectorAll<HTMLElement>(`.cta-${p}`).forEach((el) => {
      el.style.display = p === normalized ? 'inline-flex' : 'none';
    });
  });

  // 4. Update WHMCS direct order links for active cycle and currency
  syncCheckoutLinks(normalized, getCurrency());
}

/**
 * Initialize Collapsible "Show all features" Drawers
 */
export function initFeatureDrawers(): void {
  document.querySelectorAll<HTMLButtonElement>('.plan-features-drawer-btn').forEach((btn) => {
    if (btn.hasAttribute('data-bound')) return;
    btn.setAttribute('data-bound', 'true');

    btn.addEventListener('click', function () {
      const isExpanded = this.getAttribute('aria-expanded') === 'true';
      const newExpanded = !isExpanded;
      this.setAttribute('aria-expanded', String(newExpanded));

      const card = this.closest('.pricing-table, .pricing-card');
      if (card) {
        card.querySelectorAll<HTMLElement>('.extra-feature').forEach((li) => {
          li.hidden = !newExpanded;
        });
      }

      const textSpan = this.querySelector('.drawer-text');
      const moreText = this.getAttribute('data-more') || 'Show all features';
      const lessText = this.getAttribute('data-less') || 'Show fewer features';
      if (textSpan) {
        textSpan.textContent = newExpanded ? lessText : moreText;
      }

      const icon = this.querySelector('i');
      if (icon) {
        icon.className = newExpanded ? 'ri-arrow-up-s-line ms-1' : 'ri-arrow-down-s-line ms-1';
      }
    });
  });
}

if (typeof window !== 'undefined') {
  (window as any).updatePricing = updatePricing;
  (window as any).initFeatureDrawers = initFeatureDrawers;

  const initAll = () => {
    initFeatureDrawers();

    const navButtons = document.querySelectorAll<HTMLElement>('.pricing-billing-duration .nav-link, .pricing-duration-toggle button');
    navButtons.forEach((btn) => {
      if (btn.hasAttribute('data-pricing-bound')) return;
      btn.setAttribute('data-pricing-bound', 'true');
      btn.addEventListener('click', function () {
        const cycle = this.getAttribute('data-cycle');
        if (cycle) {
          updatePricing(cycle);
        }
      });
    });

    const activeBtn = document.querySelector<HTMLElement>('.pricing-billing-duration .nav-link.active, .pricing-duration-toggle button.active');
    const initialCycle = activeBtn?.getAttribute('data-cycle') || 'annual';
    updatePricing(initialCycle);
  };

  window.addEventListener('currencychange', ((e: CustomEvent<{ currency: Currency }>) => {
    syncCheckoutLinks(currentActiveCycle, e.detail?.currency || getCurrency());
  }) as EventListener);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
}
