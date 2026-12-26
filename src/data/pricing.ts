/**
 * ==============================================================================
 * HOSTAMBLE CENTRAL PRICING CONFIGURATION (ORIGIN FILE)
 * ==============================================================================
 * Manage all plan prices, domain rates, durations, and currency mappings from this
 * single file. Any update here reflects across the entire website automatically.
 * 
 * Rules:
 * - Every price has both `inr` (e.g. "₹59") and `usd` (e.g. "$0.79")
 * - Formats can include duration suffixes when needed (e.g. "₹49 /mo")
 * ==============================================================================
 */

export interface PricePair {
  inr: string;
  usd: string;
}

export interface PlanPeriodDetail extends PricePair {
  months: number;
  whmcsCycle: 'monthly' | 'semiannually' | 'annually';
  amountInr: number;
  amountUsd: number;
  monthlyEqInr: number;
  monthlyEqUsd: number;
  totalInr: string;
  totalUsd: string;
  periodLabel: string;
  discountInrPct: number;
  discountUsdPct: number;
  discountInr: string;
  discountUsd: string;
  discount?: string;
  renewalInr: string;
  renewalUsd: string;
  cartUrl: string;
}

export interface PlanResourceLimits {
  websites: string;
  storage: string;
  bandwidth: string;
  emailAccounts: string;
  emailStorage: string;
  databases: string;
  subdomains: string;
  ftpAccounts: string;
  addonDomains: string;
  parkedDomains: string;
}

export interface HostingPlan {
  id: string;
  productId: number;
  category: 'shared' | 'wordpress';
  name: string;
  tagline: string;
  description: string;
  badge?: string;
  isPopular?: boolean;
  orderUrl: string;
  limits: PlanResourceLimits;
  features: string[];
  pricing: {
    monthly: PlanPeriodDetail;
    semiannual: PlanPeriodDetail;
    annual: PlanPeriodDetail;
  };
}

export const WHMCS_CONFIG = {
  checkoutBaseUrl: 'https://hostamble.com/dash/cart.php?a=add',
  currencyIds: {
    INR: 1 as number | null,
    USD: 2 as number | null,
  },
  transactionFeePercent: 1.99,
  pricingDisclosure:
    'Prices shown are base hosting charges. A 1.99% transaction fee and applicable taxes may apply at checkout.',
  feeNoticeShort: 'Applicable fees and taxes may apply.',
};

export type SupportedBillingCycle = 'monthly' | 'semiannual' | 'annual';
export type WhmcsBillingCycle = 'monthly' | 'semiannually' | 'annually';

export const BILLING_CYCLE_TO_WHMCS: Record<SupportedBillingCycle, WhmcsBillingCycle> = {
  monthly: 'monthly',
  semiannual: 'semiannually',
  annual: 'annually',
};

export function buildWhmcsCheckoutUrl(
  productId: number,
  cycle: SupportedBillingCycle | WhmcsBillingCycle,
  currency: 'INR' | 'USD' = 'INR'
): string {
  const whmcsCycle =
    cycle in BILLING_CYCLE_TO_WHMCS
      ? BILLING_CYCLE_TO_WHMCS[cycle as SupportedBillingCycle]
      : (cycle as WhmcsBillingCycle);

  const url = new URL(WHMCS_CONFIG.checkoutBaseUrl);
  url.searchParams.set('pid', String(productId));
  url.searchParams.set('billingcycle', whmcsCycle);

  if (currency) {
    const currencyId = WHMCS_CONFIG.currencyIds[currency];
    if (typeof currencyId === 'number') {
      url.searchParams.set('currency', String(currencyId));
    }
  }

  return url.toString();
}

export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function calcSavingsPct(monthlyBase: number, total: number, months: number): number {
  const baseline = monthlyBase * months;
  if (baseline <= 0 || total >= baseline) return 0;
  return Math.round(((baseline - total) / baseline) * 100);
}

function buildPeriodDetail(
  productId: number,
  cycle: SupportedBillingCycle,
  monthlyInr: number,
  totalInr: number,
  monthlyUsd: number,
  totalUsd: number
): PlanPeriodDetail {
  const months = cycle === 'monthly' ? 1 : cycle === 'semiannual' ? 6 : 12;
  const whmcsCycle = BILLING_CYCLE_TO_WHMCS[cycle];

  const monthlyEqInr = Math.round(totalInr / months);
  const monthlyEqUsd = Number((totalUsd / months).toFixed(2));

  const discountInrPct = calcSavingsPct(monthlyInr, totalInr, months);
  const discountUsdPct = calcSavingsPct(monthlyUsd, totalUsd, months);

  const totalInrStr = formatInr(totalInr);
  const totalUsdStr = formatUsd(totalUsd);

  let totalLabelInr = `${totalInrStr} billed monthly`;
  let totalLabelUsd = `${totalUsdStr} billed monthly`;
  let renewalInr = `Renews at ${totalInrStr}/month at current renewal pricing.`;
  let renewalUsd = `Renews at ${totalUsdStr}/month at current renewal pricing.`;
  let periodLabel = 'each month';

  if (cycle === 'semiannual') {
    totalLabelInr = `${totalInrStr} billed semi-annually`;
    totalLabelUsd = `${totalUsdStr} billed semi-annually`;
    renewalInr = `Renews at ${totalInrStr}/6 months at current renewal pricing.`;
    renewalUsd = `Renews at ${totalUsdStr}/6 months at current renewal pricing.`;
    periodLabel = 'every 6 months';
  } else if (cycle === 'annual') {
    totalLabelInr = `${totalInrStr} billed annually`;
    totalLabelUsd = `${totalUsdStr} billed annually`;
    renewalInr = `Renews at ${totalInrStr}/year at current renewal pricing.`;
    renewalUsd = `Renews at ${totalUsdStr}/year at current renewal pricing.`;
    periodLabel = 'every year';
  }

  return {
    inr: formatInr(monthlyEqInr),
    usd: formatUsd(monthlyEqUsd),
    months,
    whmcsCycle,
    amountInr: totalInr,
    amountUsd: totalUsd,
    monthlyEqInr,
    monthlyEqUsd,
    totalInr: totalLabelInr,
    totalUsd: totalLabelUsd,
    periodLabel,
    discountInrPct,
    discountUsdPct,
    discountInr: discountInrPct > 0 ? `Save ${discountInrPct}%` : '',
    discountUsd: discountUsdPct > 0 ? `Save ${discountUsdPct}%` : '',
    discount: discountInrPct > 0 ? `Save ${discountInrPct}%` : '',
    renewalInr,
    renewalUsd,
    cartUrl: buildWhmcsCheckoutUrl(productId, cycle),
  };
}

export interface WordPressPlan {
  id: string;
  name: string;
  isPopular?: boolean;
  pricing: {
    monthly: PricePair;
    yearly: PricePair;
  };
}

export interface SslPlan {
  id: string;
  name: string;
  subtitle: string;
  isPopular?: boolean;
  price: PricePair;
  warranty: string;
  subdomains: string;
  validation: string;
  issuance: string;
}

export interface EmailPlan {
  id: string;
  name: string;
  subtitle: string;
  isPopular?: boolean;
  pricing: {
    monthly: PricePair;
    annual: PricePair;
  };
}

export interface DomainTld {
  tld: string;
  category: string;
  badge?: string;
  register: PricePair;
  originalRegister?: PricePair;
  renew: PricePair;
  transfer: PricePair;
}

/* ==============================================================================
 * 1. SHARED HOSTING PRICING
 * ============================================================================== */
export const sharedHosting: {
  heroStartPrice: PricePair;
  plans: {
    basic: HostingPlan;
    starter: HostingPlan;
    elite: HostingPlan;
  };
} = {
  heroStartPrice: { inr: '₹59/mo', usd: '$1.25/mo' },
  plans: {
    basic: {
      id: 'basic',
      productId: 32,
      category: 'shared',
      name: 'Shared Basic',
      tagline: 'Perfect for getting started',
      description: 'Ideal for a first website, personal portfolio, or small blog.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=32',
      limits: {
        websites: '1',
        storage: '10 GB',
        bandwidth: '1 TB',
        emailAccounts: '1',
        emailStorage: '500 MB',
        databases: '5',
        subdomains: '3',
        ftpAccounts: '2',
        addonDomains: '0',
        parkedDomains: '0',
      },
      features: [
        '1 website',
        '10 GB storage',
        '1 TB monthly bandwidth',
        '1 email account',
        '5 MySQL databases & 3 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(32, 'monthly', 79, 79, 1.99, 1.99),
        semiannual: buildPeriodDetail(32, 'semiannual', 79, 414, 1.99, 8.99),
        annual: buildPeriodDetail(32, 'annual', 79, 708, 1.99, 14.99),
      },
    },
    starter: {
      id: 'starter',
      productId: 33,
      category: 'shared',
      name: 'Shared Starter',
      badge: 'Most Popular',
      isPopular: true,
      tagline: 'Most Popular',
      description: 'For customers managing several websites with room to grow.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=33',
      limits: {
        websites: '5',
        storage: '30 GB',
        bandwidth: '3 TB',
        emailAccounts: '5',
        emailStorage: '1 GB',
        databases: '20',
        subdomains: '15',
        ftpAccounts: '5',
        addonDomains: '4',
        parkedDomains: '2',
      },
      features: [
        '5 websites',
        '30 GB storage',
        '3 TB monthly bandwidth',
        '5 email accounts',
        '20 MySQL databases & 15 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(33, 'monthly', 129, 129, 3.49, 3.49),
        semiannual: buildPeriodDetail(33, 'semiannual', 129, 594, 3.49, 15.99),
        annual: buildPeriodDetail(33, 'annual', 129, 1068, 3.49, 29.99),
      },
    },
    elite: {
      id: 'elite',
      productId: 35,
      category: 'shared',
      name: 'Shared Elite',
      tagline: 'Best for growing businesses',
      description: 'For growing businesses and agencies managing multiple websites.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=35',
      limits: {
        websites: '20',
        storage: '70 GB',
        bandwidth: '5 TB',
        emailAccounts: '20',
        emailStorage: '1 GB',
        databases: '50',
        subdomains: '50',
        ftpAccounts: '20',
        addonDomains: '19',
        parkedDomains: '5',
      },
      features: [
        '20 websites',
        '70 GB storage',
        '5 TB monthly bandwidth',
        '20 email accounts',
        '50 MySQL databases & 50 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(35, 'monthly', 179, 179, 4.99, 4.99),
        semiannual: buildPeriodDetail(35, 'semiannual', 179, 834, 4.99, 23.99),
        annual: buildPeriodDetail(35, 'annual', 179, 1428, 4.99, 44.99),
      },
    },
  },
};

/* ==============================================================================
 * 2. WORDPRESS HOSTING PRICING
 * ============================================================================== */
export const wordpressHosting: {
  heroStartPrice: PricePair;
  plans: {
    starter: HostingPlan;
    essential: HostingPlan;
    growth: HostingPlan;
    prime: HostingPlan;
  };
} = {
  heroStartPrice: { inr: '₹69/mo', usd: '$1.67/mo' },
  plans: {
    starter: {
      id: 'starter',
      productId: 36,
      category: 'wordpress',
      name: 'WordPress Starter',
      tagline: 'For your first WordPress website',
      description: 'Built for a single WordPress website with cPanel and Imunify360.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=36',
      limits: {
        websites: '1',
        storage: '5 GB',
        bandwidth: '100 GB',
        emailAccounts: '1',
        emailStorage: '500 MB',
        databases: '5',
        subdomains: '3',
        ftpAccounts: '2',
        addonDomains: '0',
        parkedDomains: '0',
      },
      features: [
        '1 website',
        '5 GB storage',
        '100 GB monthly bandwidth',
        '1 email account',
        '5 MySQL databases & 3 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(36, 'monthly', 99, 99, 2.49, 2.49),
        semiannual: buildPeriodDetail(36, 'semiannual', 99, 534, 2.49, 11.99),
        annual: buildPeriodDetail(36, 'annual', 99, 828, 2.49, 19.99),
      },
    },
    essential: {
      id: 'essential',
      productId: 37,
      category: 'wordpress',
      name: 'WordPress Essential',
      badge: 'Most Popular',
      isPopular: true,
      tagline: 'Most Popular',
      description: 'For customers managing up to three WordPress websites.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=37',
      limits: {
        websites: '3',
        storage: '15 GB',
        bandwidth: '500 GB',
        emailAccounts: '3',
        emailStorage: '1 GB',
        databases: '10',
        subdomains: '10',
        ftpAccounts: '3',
        addonDomains: '2',
        parkedDomains: '1',
      },
      features: [
        '3 websites',
        '15 GB storage',
        '500 GB monthly bandwidth',
        '3 email accounts',
        '10 MySQL databases & 10 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(37, 'monthly', 129, 129, 3.49, 3.49),
        semiannual: buildPeriodDetail(37, 'semiannual', 129, 654, 3.49, 15.99),
        annual: buildPeriodDetail(37, 'annual', 129, 1068, 3.49, 29.99),
      },
    },
    growth: {
      id: 'growth',
      productId: 38,
      category: 'wordpress',
      name: 'WordPress Growth',
      tagline: 'For growing WordPress websites',
      description: 'For growing WordPress websites with up to ten sites.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=38',
      limits: {
        websites: '10',
        storage: '30 GB',
        bandwidth: '1 TB',
        emailAccounts: '10',
        emailStorage: '1 GB',
        databases: '25',
        subdomains: '15',
        ftpAccounts: '10',
        addonDomains: '9',
        parkedDomains: '3',
      },
      features: [
        '10 websites',
        '30 GB storage',
        '1 TB monthly bandwidth',
        '10 email accounts',
        '25 MySQL databases & 15 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(38, 'monthly', 169, 169, 4.49, 4.49),
        semiannual: buildPeriodDetail(38, 'semiannual', 169, 894, 4.49, 21.99),
        annual: buildPeriodDetail(38, 'annual', 169, 1428, 4.49, 39.99),
      },
    },
    prime: {
      id: 'prime',
      productId: 39,
      category: 'wordpress',
      name: 'WordPress Prime',
      tagline: 'For multiple WordPress projects',
      description: 'For multiple WordPress projects with 70 GB storage and 3 TB bandwidth.',
      orderUrl: 'https://hostamble.com/dash/cart.php?a=add&pid=39',
      limits: {
        websites: '20',
        storage: '70 GB',
        bandwidth: '3 TB',
        emailAccounts: '20',
        emailStorage: '1 GB',
        databases: '50',
        subdomains: '20',
        ftpAccounts: '20',
        addonDomains: '19',
        parkedDomains: '5',
      },
      features: [
        '20 websites',
        '70 GB storage',
        '3 TB monthly bandwidth',
        '20 email accounts',
        '50 MySQL databases & 20 subdomains',
        'cPanel control panel',
        'Imunify360 security',
      ],
      pricing: {
        monthly: buildPeriodDetail(39, 'monthly', 219, 219, 5.49, 5.49),
        semiannual: buildPeriodDetail(39, 'semiannual', 219, 1134, 5.49, 26.99),
        annual: buildPeriodDetail(39, 'annual', 219, 1788, 5.49, 49.99),
      },
    },
  },
};

// Aliases for any legacy references
(wordpressHosting.plans as any).personal = wordpressHosting.plans.starter;
(wordpressHosting.plans as any).plus = wordpressHosting.plans.essential;
(wordpressHosting.plans as any).expert = wordpressHosting.plans.growth;
(wordpressHosting.plans as any).ultimate = wordpressHosting.plans.prime;

/* ==============================================================================
 * TECHNICAL SPECIFICATIONS COMPARISON DATA
 * (Kept in separate comparison table below cards)
 * ============================================================================== */
export interface PlanSpecDetail extends PlanResourceLimits {
  planName: string;
  planId: string;
  isPopular?: boolean;
  emailHourlyLimit: string;
}

export const sharedPlanSpecs: PlanSpecDetail[] = [
  {
    planName: 'Shared Basic',
    planId: 'basic',
    ...sharedHosting.plans.basic.limits,
    emailHourlyLimit: '50/domain',
  },
  {
    planName: 'Shared Starter',
    planId: 'starter',
    isPopular: true,
    ...sharedHosting.plans.starter.limits,
    emailHourlyLimit: '50/domain',
  },
  {
    planName: 'Shared Elite',
    planId: 'elite',
    ...sharedHosting.plans.elite.limits,
    emailHourlyLimit: '50/domain',
  },
];

export const wordpressPlanSpecs: PlanSpecDetail[] = [
  {
    planName: 'WordPress Starter',
    planId: 'starter',
    ...wordpressHosting.plans.starter.limits,
    emailHourlyLimit: '50/domain',
  },
  {
    planName: 'WordPress Essential',
    planId: 'essential',
    isPopular: true,
    ...wordpressHosting.plans.essential.limits,
    emailHourlyLimit: '50/domain',
  },
  {
    planName: 'WordPress Growth',
    planId: 'growth',
    ...wordpressHosting.plans.growth.limits,
    emailHourlyLimit: '50/domain',
  },
  {
    planName: 'WordPress Prime',
    planId: 'prime',
    ...wordpressHosting.plans.prime.limits,
    emailHourlyLimit: '50/domain',
  },
];

/* ==============================================================================
 * 3. VPS SERVERS PRICING
 * ============================================================================== */
export const vpsHosting = {
  heroStartPrice: { inr: "₹499 /mo", usd: "$5.99 /mo" },
  plans: {
    starter: {
      id: "vps-starter",
      name: "VPS Starter",
      pricing: {
        monthly: { inr: "₹499", usd: "$5.99" },
        quarterly: { inr: "₹1425", usd: "$17.10" },
        semiannual: { inr: "₹2695", usd: "$32.35" },
        annual: { inr: "₹4990", usd: "$59.90" }
      }
    },
    growth: {
      id: "vps-growth",
      name: "VPS Growth",
      isPopular: true,
      pricing: {
        monthly: { inr: "₹899", usd: "$10.79" },
        quarterly: { inr: "₹2560", usd: "$30.70" },
        semiannual: { inr: "₹4850", usd: "$58.20" },
        annual: { inr: "₹8990", usd: "$107.90" }
      }
    },
    pro: {
      id: "vps-pro",
      name: "VPS Pro",
      pricing: {
        monthly: { inr: "₹1699", usd: "$20.39" },
        quarterly: { inr: "₹4840", usd: "$58.10" },
        semiannual: { inr: "₹9170", usd: "$110.10" },
        annual: { inr: "₹16990", usd: "$203.90" }
      }
    },
    enterprise: {
      id: "vps-enterprise",
      name: "VPS Enterprise",
      pricing: {
        monthly: { inr: "₹3199", usd: "$38.39" },
        quarterly: { inr: "₹9115", usd: "$109.40" },
        semiannual: { inr: "₹17275", usd: "$207.30" },
        annual: { inr: "₹31990", usd: "$383.90" }
      }
    }
  }
};

/* ==============================================================================
 * 4. N8N AUTOMATION SERVERS PRICING
 * ============================================================================== */
export const n8nHosting = {
  heroStartPrice: { inr: "₹399 /mo", usd: "$4.79 /mo" },
  savingsHeadline: { inr: "₹65,000+ /yr", usd: "$800+ /yr" },
  plans: {
    starter: {
      id: "n8n-starter",
      name: "n8n Starter",
      pricing: {
        monthly: { inr: "₹399", usd: "$4.79" },
        quarterly: { inr: "₹1140", usd: "$13.65" },
        semiannual: { inr: "₹2150", usd: "$25.80" },
        annual: { inr: "₹3990", usd: "$47.90" }
      }
    },
    pro: {
      id: "n8n-pro",
      name: "n8n Pro",
      isPopular: true,
      pricing: {
        monthly: { inr: "₹799", usd: "$9.59" },
        quarterly: { inr: "₹2275", usd: "$27.30" },
        semiannual: { inr: "₹4315", usd: "$51.75" },
        annual: { inr: "₹7990", usd: "$95.90" }
      }
    },
    enterprise: {
      id: "n8n-enterprise",
      name: "n8n Enterprise",
      pricing: {
        monthly: { inr: "₹1499", usd: "$17.99" },
        quarterly: { inr: "₹4270", usd: "$51.25" },
        semiannual: { inr: "₹8095", usd: "$97.15" },
        annual: { inr: "₹14990", usd: "$179.90" }
      }
    }
  }
};

/* ==============================================================================
 * 5. BUSINESS EMAIL PRICING
 * ============================================================================== */
export const businessEmail = {
  heroStartPrice: { inr: "₹39 /mo", usd: "$0.49 /mo" },
  plans: {
    starter: {
      id: "email-starter",
      name: "Email Starter",
      subtitle: "For solo entrepreneurs & freelancers",
      pricing: {
        monthly: { inr: "₹39", usd: "$0.49" },
        annual: { inr: "₹390", usd: "$4.90" }
      }
    },
    pro: {
      id: "email-pro",
      name: "Email Pro",
      subtitle: "For growing businesses & active teams",
      isPopular: true,
      pricing: {
        monthly: { inr: "₹79", usd: "$0.99" },
        annual: { inr: "₹790", usd: "$9.90" }
      }
    },
    enterprise: {
      id: "email-enterprise",
      name: "Email Enterprise",
      subtitle: "For high-volume corporate inboxes",
      pricing: {
        monthly: { inr: "₹149", usd: "$1.79" },
        annual: { inr: "₹1490", usd: "$17.90" }
      }
    }
  }
};

/* ==============================================================================
 * 6. GOOGLE WORKSPACE PRICING
 * ============================================================================== */
export const googleWorkspace = {
  heroStartPrice: { inr: "₹149 /mo", usd: "$1.79 /mo" },
  plans: {
    starter: {
      id: "gw-starter",
      name: "Business Starter",
      pricing: {
        monthly: { inr: "₹149", usd: "$1.79" },
        annual: { inr: "₹1788", usd: "$21.45" }
      }
    },
    standard: {
      id: "gw-standard",
      name: "Business Standard",
      isPopular: true,
      pricing: {
        monthly: { inr: "₹699", usd: "$8.39" },
        annual: { inr: "₹8388", usd: "$100.65" }
      }
    },
    plus: {
      id: "gw-plus",
      name: "Business Plus",
      pricing: {
        monthly: { inr: "₹1299", usd: "$15.59" },
        annual: { inr: "₹15588", usd: "$187.05" }
      }
    }
  }
};

/* ==============================================================================
 * 7. SSL CERTIFICATES PRICING
 * ============================================================================== */
export const sslCertificates = {
  heroStartPrice: { inr: "₹599 /yr", usd: "$7.19 /yr" },
  plans: {
    positiveSsl: {
      id: "positive-ssl",
      name: "PositiveSSL (DV)",
      subtitle: "Standard Domain Validation",
      price: { inr: "₹599", usd: "$7.19" },
      warranty: "$10,000",
      subdomains: "1 Domain",
      validation: "Domain Validation",
      issuance: "< 10 Mins"
    },
    wildcardSsl: {
      id: "wildcard-ssl",
      name: "Wildcard SSL (DV)",
      subtitle: "1 Domain + Unlimited Subdomains",
      isPopular: true,
      price: { inr: "₹2499", usd: "$29.99" },
      warranty: "$250,000",
      subdomains: "Unlimited (*.domain)",
      validation: "Domain Validation",
      issuance: "< 15 Mins"
    },
    evSsl: {
      id: "ev-ssl",
      name: "EV Business SSL",
      subtitle: "Extended Business Verification",
      price: { inr: "₹5999", usd: "$71.99" },
      warranty: "$1,750,000",
      subdomains: "1 Domain (Multi available)",
      validation: "Full Legal Business Vetting",
      issuance: "1 - 3 Days"
    }
  }
};

/* ==============================================================================
 * 8. DOMAINS & TLD PRICING
 * ============================================================================== */
export const domainPricing = {
  heroStartPrice: { inr: "₹139 /yr", usd: "$1.65 /yr" },

  // Featured TLDs displayed on Homepage hero pill bar
  homepageTlds: [
    { name: ".com", original: { inr: "₹1999", usd: "$23.99" }, discount: { inr: "₹1299", usd: "$15.49" } },
    { name: ".online", original: { inr: "₹1679", usd: "$19.99" }, discount: { inr: "₹299", usd: "$3.59" } },
    { name: ".site", original: { inr: "₹643", usd: "$7.69" }, discount: { inr: "₹199", usd: "$2.39" } },
    { name: ".xyz", original: { inr: "₹883", usd: "$10.59" }, discount: { inr: "₹338", usd: "$4.09" } },
    { name: ".shop", original: { inr: "₹867", usd: "$10.39" }, discount: { inr: "₹266", usd: "$3.19" } }
  ],

  // Featured TLDs on Domain Search page
  searchTlds: [
    { name: ".Com", original: { inr: "₹1265", usd: "$14.99" }, discount: { inr: "₹999", usd: "$11.99" } },
    { name: ".Net", original: { inr: "₹1679", usd: "$19.99" }, discount: { inr: "₹1399", usd: "$16.65" } },
    { name: ".Org", original: { inr: "₹643", usd: "$7.65" }, discount: { inr: "₹139", usd: "$1.65" } },
    { name: ".Xyz", original: { inr: "₹883", usd: "$10.50" }, discount: { inr: "₹699", usd: "$8.30" } },
    { name: ".Co.in", original: { inr: "₹723", usd: "$8.60" }, discount: { inr: "₹499", usd: "$5.95" } }
  ],

  // Featured TLDs on Domain Transfer page
  transferTlds: [
    { name: ".Com", original: { inr: "₹1794", usd: "$21.35" }, discount: { inr: "₹986", usd: "$11.75" } },
    { name: ".Net", original: { inr: "₹1899", usd: "$22.60" }, discount: { inr: "₹599", usd: "$7.15" } },
    { name: ".Org", original: { inr: "₹1299", usd: "$15.45" }, discount: { inr: "₹499", usd: "$5.95" } },
    { name: ".in", original: { inr: "₹867", usd: "$10.30" }, discount: { inr: "₹699", usd: "$8.30" } },
    { name: ".Co.in", original: { inr: "₹987", usd: "$11.75" }, discount: { inr: "₹699", usd: "$8.30" } }
  ],

  // Complete TLD rate card displayed on /tld-pricing
  allTlds: [
    {
      tld: ".com",
      category: "popular business",
      badge: "Hot",
      register: { inr: "₹999 /yr", usd: "$11.99 /yr" },
      originalRegister: { inr: "₹1265", usd: "$14.99" },
      renew: { inr: "₹1265 /yr", usd: "$14.99 /yr" },
      transfer: { inr: "₹986", usd: "$11.75" }
    },
    {
      tld: ".in",
      category: "popular india",
      badge: "India",
      register: { inr: "₹499 /yr", usd: "$5.95 /yr" },
      originalRegister: { inr: "₹723", usd: "$8.60" },
      renew: { inr: "₹699 /yr", usd: "$8.30 /yr" },
      transfer: { inr: "₹599", usd: "$7.15" }
    },
    {
      tld: ".co.in",
      category: "india business",
      register: { inr: "₹399 /yr", usd: "$4.75 /yr" },
      originalRegister: { inr: "₹599", usd: "$7.15" },
      renew: { inr: "₹549 /yr", usd: "$6.55 /yr" },
      transfer: { inr: "₹499", usd: "$5.95" }
    },
    {
      tld: ".net",
      category: "popular tech",
      register: { inr: "₹1399 /yr", usd: "$16.65 /yr" },
      originalRegister: { inr: "₹1679", usd: "$19.99" },
      renew: { inr: "₹1679 /yr", usd: "$19.99 /yr" },
      transfer: { inr: "₹1399", usd: "$16.65" }
    },
    {
      tld: ".org",
      category: "popular business",
      register: { inr: "₹1199 /yr", usd: "$14.30 /yr" },
      originalRegister: { inr: "₹1499", usd: "$17.90" },
      renew: { inr: "₹1499 /yr", usd: "$17.90 /yr" },
      transfer: { inr: "₹1199", usd: "$14.30" }
    },
    {
      tld: ".io",
      category: "popular tech",
      badge: "Startup",
      register: { inr: "₹3499 /yr", usd: "$41.99 /yr" },
      originalRegister: { inr: "₹4199", usd: "$50.00" },
      renew: { inr: "₹4199 /yr", usd: "$50.00 /yr" },
      transfer: { inr: "₹3499", usd: "$41.99" }
    },
    {
      tld: ".ai",
      category: "popular tech",
      badge: "AI Trending",
      register: { inr: "₹6499 /yr", usd: "$77.99 /yr" },
      originalRegister: { inr: "₹7999", usd: "$95.50" },
      renew: { inr: "₹7999 /yr", usd: "$95.50 /yr" },
      transfer: { inr: "₹6499", usd: "$77.99" }
    },
    {
      tld: ".store",
      category: "business",
      register: { inr: "₹299 /yr", usd: "$3.59 /yr" },
      originalRegister: { inr: "₹3499", usd: "$41.99" },
      renew: { inr: "₹3499 /yr", usd: "$41.99 /yr" },
      transfer: { inr: "₹299", usd: "$3.59" }
    },
    {
      tld: ".shop",
      category: "business",
      register: { inr: "₹266 /yr", usd: "$3.19 /yr" },
      originalRegister: { inr: "₹867", usd: "$10.39" },
      renew: { inr: "₹2499 /yr", usd: "$29.90 /yr" },
      transfer: { inr: "₹266", usd: "$3.19" }
    },
    {
      tld: ".tech",
      category: "tech",
      register: { inr: "₹399 /yr", usd: "$4.79 /yr" },
      originalRegister: { inr: "₹3899", usd: "$46.50" },
      renew: { inr: "₹3899 /yr", usd: "$46.50 /yr" },
      transfer: { inr: "₹399", usd: "$4.79" }
    },
    {
      tld: ".online",
      category: "popular",
      register: { inr: "₹299 /yr", usd: "$3.59 /yr" },
      originalRegister: { inr: "₹1679", usd: "$19.99" },
      renew: { inr: "₹2699 /yr", usd: "$32.20 /yr" },
      transfer: { inr: "₹299", usd: "$3.59" }
    },
    {
      tld: ".site",
      category: "popular",
      register: { inr: "₹199 /yr", usd: "$2.39 /yr" },
      originalRegister: { inr: "₹643", usd: "$7.69" },
      renew: { inr: "₹1999 /yr", usd: "$23.90 /yr" },
      transfer: { inr: "₹199", usd: "$2.39" }
    },
    {
      tld: ".xyz",
      category: "popular tech",
      register: { inr: "₹338 /yr", usd: "$4.09 /yr" },
      originalRegister: { inr: "₹883", usd: "$10.59" },
      renew: { inr: "₹999 /yr", usd: "$11.95 /yr" },
      transfer: { inr: "₹338", usd: "$4.09" }
    },
    {
      tld: ".app",
      category: "tech",
      register: { inr: "₹1299 /yr", usd: "$15.55 /yr" },
      originalRegister: { inr: "₹1599", usd: "$19.10" },
      renew: { inr: "₹1599 /yr", usd: "$19.10 /yr" },
      transfer: { inr: "₹1299", usd: "$15.55" }
    },
    {
      tld: ".dev",
      category: "tech",
      register: { inr: "₹1199 /yr", usd: "$14.35 /yr" },
      originalRegister: { inr: "₹1499", usd: "$17.90" },
      renew: { inr: "₹1499 /yr", usd: "$17.90 /yr" },
      transfer: { inr: "₹1199", usd: "$14.35" }
    },
    {
      tld: ".co",
      category: "popular business",
      register: { inr: "₹699 /yr", usd: "$8.30 /yr" },
      originalRegister: { inr: "₹2499", usd: "$29.90" },
      renew: { inr: "₹2499 /yr", usd: "$29.90 /yr" },
      transfer: { inr: "₹699", usd: "$8.30" }
    },
    {
      tld: ".biz",
      category: "business",
      register: { inr: "₹499 /yr", usd: "$5.95 /yr" },
      originalRegister: { inr: "₹1299", usd: "$15.50" },
      renew: { inr: "₹1299 /yr", usd: "$15.50 /yr" },
      transfer: { inr: "₹499", usd: "$5.95" }
    }
  ]
};

