# GoFitnessAlex: PayPal → Stripe Multi-Payment Migration Guide

## 📦 Current State
- **Static site** on Vercel (no build step)
- **PayPal Subscriptions** directly in pricing cards (`index.html` lines 617-659)
- **Separate checkout page** (`checkout.html`) for plan details

---

## ✅ What's Been Created

| File | Purpose |
|------|---------|
| `package.json` | Dependencies for Vercel Functions |
| `api/create-checkout-session.js` | Creates Stripe Checkout Session (supports Card + PayPal) |
| `api/customer-portal.js` | Creates Stripe Customer Portal session |
| `api/webhook.js` | Handles Stripe events (grants access, manages subscriptions) |
| `checkout.html` | **Updated** - Now uses Stripe Checkout with multi-payment |
| `vercel.json` | Vercel configuration for serverless functions |
| `.env.example` | Environment variables template |
| `STRIPE_SETUP.md` | Complete setup instructions |

---

## 🔧 Required Changes to `index.html`

### Option A: Quick Fix (Recommended)
**Replace PayPal forms in pricing cards with buttons linking to `/checkout.html`**

Find the pricing section (lines 617-660) and replace the `<form>` block with:

```html
<!-- REPLACE lines 636-658 (the entire <form>...</form> block) WITH: -->
<a 
  href="/checkout.html?plan={{ tier.key }}" 
  class="cta-btn" 
  style="width:100%; text-align:center; text-decoration:none; background:{{ tier.btnBg }}; color:{{ tier.btnColor }}; border:1px solid #48dcff;"
  data-i18n="paypalCta"
>
  {{ t.paypalCta }}
</a>
```

### Option B: Full Integration (Advanced)
Embed Stripe.js directly in the pricing cards for inline checkout. More complex but seamless.

---

## 📝 Template Data Updates Needed

In the JavaScript data section (around line 968), update the tier objects to include `key`:

```javascript
tiers: [
  { 
    key: 'inicial',  // ADD THIS
    name: 'Starter', 
    freq: '1 session / week', 
    price: '$150', 
    amount: '150.00',
    paypalName: 'GoFitnessAlex Starter',  // Can remove
    paypalId: 'GFAX-1X-WEEKLY',           // Can remove
    btnBg: '#48dcff', 
    btnColor: '#031014', 
    bg: '#0d1012', 
    border: '#344047', 
    shadow: '0 8px 24px rgba(72,220,255,.15)', 
    badgeVis: 'hidden',
    feats: [...]
  },
  { 
    key: 'companero',  // ADD THIS
    name: 'Partner', 
    freq: '2 sessions / week', 
    price: '$300', 
    amount: '300.00',
    paypalName: 'GoFitnessAlex Partner',  // Can remove
    paypalId: 'GFAX-2X-WEEKLY',           // Can remove
    btnBg: '#48dcff', 
    btnColor: '#031014', 
    bg: '#0d1012', 
    border: '#344047', 
    shadow: '0 8px 24px rgba(72,220,255,.15)', 
    badgeVis: 'visible',
    feats: [...]
  },
  { 
    key: 'compromiso',  // ADD THIS
    name: 'Committed', 
    freq: '3 sessions / week', 
    price: '$450', 
    amount: '450.00',
    paypalName: 'GoFitnessAlex Committed',  // Can remove
    paypalId: 'GFAX-3X-WEEKLY',             // Can remove
    btnBg: '#48dcff', 
    btnColor: '#031014', 
    bg: '#0d1012', 
    border: '#344047', 
    shadow: '0 8px 24px rgba(72,220,255,.15)', 
    badgeVis: 'hidden',
    feats: [...]
  },
  { 
    key: 'sinlimites',  // ADD THIS
    name: 'All In', 
    freq: '4 sessions / week', 
    price: '$600', 
    amount: '600.00',
    paypalName: 'GoFitnessAlex All In',     // Can remove
    paypalId: 'GFAX-4X-WEEKLY',             // Can remove
    btnBg: '#48dcff', 
    btnColor: '#031014', 
    bg: '#0d1012', 
    border: '#344047', 
    shadow: '0 8px 24px rgba(72,220,255,.15)', 
    badgeVis: 'hidden',
    feats: [...]
  }
]
```

---

## 🚀 Deployment Steps

### 1. Install & Test Locally
```bash
cd ~/alexander-barrera-website
npm install
vercel dev
# In another terminal:
stripe listen --forward-to localhost:3000/api/webhook
```

### 2. Create Stripe Products (Dashboard)
| Plan | Price ID (copy to .env) |
|------|------------------------|
| Starter (Inicial) | `price_XXXX` |
| Partner (Compañero) | `price_XXXX` |
| Committed (Compromiso) | `price_XXXX` |
| All In (Sin Límites) | `price_XXXX` |

Settings: Monthly recurring, 14-day trial, Automatic tax

### 3. Enable Payment Methods (Dashboard)
Settings → Payment methods → Enable: **Card, PayPal, Apple Pay, Google Pay, Link**

### 4. Set Environment Variables
**Vercel Dashboard → Settings → Environment Variables** (all 3 environments):
- `STRIPE_SECRET_KEY`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_INICIAL`
- `STRIPE_PRICE_COMPANERO`
- `STRIPE_PRICE_COMPROMISO`
- `STRIPE_PRICE_SINLIMITES`
- `NEXT_PUBLIC_SITE_URL` = `https://gofitnessalex.com`

### 5. Deploy
```bash
vercel --prod
```

### 6. Configure Production Webhook
**Stripe Dashboard → Developers → Webhooks → Add endpoint:**
```
https://gofitnessalex.com/api/webhook
```
Select events: `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_*`

---

## 💳 Payment Methods Available

| Method | Regions | Setup |
|--------|---------|-------|
| **Card** | Global | Automatic |
| **PayPal** | US, EU, many more | Enable in Dashboard |
| **Apple Pay** | Safari/iOS | Automatic with domain verification |
| **Google Pay** | Chrome/Android | Automatic |
| **Link** | Global | Automatic |
| **SEPA Debit** | EU | Add to `payment_method_types` |
| **iDEAL** | Netherlands | Add to `payment_method_types` |

---

## 🎯 User Flow

```
Pricing Card → "Start free trial" → /checkout.html?plan=inicial
                                      │
                                      ▼
                            Stripe Checkout (Card/PayPal/Apple Pay)
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                   ▼
            Success (webhook)                     Cancel
                    │                                   │
                    ▼                                   ▼
            Grant access + trial              Back to pricing
            Send welcome email
```

---

## 🔄 Webhook Event Handling

The `api/webhook.js` handles:
- `checkout.session.completed` → Grant access, store subscription
- `customer.subscription.updated` → Sync status (active/past_due/canceled)
- `customer.subscription.deleted` → Revoke access
- `invoice.payment_failed` → Notify user (Stripe retries automatically)

**Implement your access logic in the handler functions** (marked with TODO comments).

---

## 🧪 Testing Checklist

- [ ] Local dev server starts (`vercel dev`)
- [ ] Stripe webhook forwarding works (`stripe listen`)
- [ ] Checkout loads for each plan (`/checkout.html?plan=inicial`)
- [ ] Test card works: `4242 4242 4242 4242`
- [ ] PayPal option appears in Checkout
- [ ] 14-day trial applies correctly
- [ ] Webhook receives `checkout.session.completed`
- [ ] Customer Portal accessible
- [ ] Production deploy works
- [ ] Production webhook configured

---

## 📞 Support

- Stripe Dashboard: https://dashboard.stripe.com/test
- Vercel Dashboard: https://vercel.com/dashboard
- Test webhook events: `stripe trigger checkout.session.completed`