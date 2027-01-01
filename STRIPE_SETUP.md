# Stripe + PayPal Integration Setup Guide

## 🎯 Overview
This integrates **Stripe Checkout** with **multiple payment methods** (Card, PayPal, Apple Pay, Google Pay, Link) for your 4 coaching plans, replacing the PayPal-only form.

---

## 📋 Step-by-Step Setup

### 1. Install Dependencies
```bash
cd ~/alexander-barrera-website
npm install
```

### 2. Create Stripe Products & Prices
Go to **Stripe Dashboard → Products** and create 4 products:

| Plan | Product Name | Price | Billing | Price ID (copy to .env) |
|------|-------------|-------|---------|------------------------|
| Inicial | Starter | $150.00 | Monthly recurring | `price_XXXX` |
| Compañero | Partner | $300.00 | Monthly recurring | `price_XXXX` |
| Compromiso | Committed | $450.00 | Monthly recurring | `price_XXXX` |
| Sin Límites | All In | $600.00 | Monthly recurring | `price_XXXX` |

**Settings for each price:**
- ✅ Recurring: Monthly
- ✅ Trial period: 14 days
- ✅ Tax behavior: Automatic (Stripe Tax)
- Metadata: `plan: inicial|companero|compromiso|sinlimites`

### 3. Enable Payment Methods
**Dashboard → Settings → Payment methods → Enable:**
- ✅ Cards
- ✅ PayPal
- ✅ Apple Pay
- ✅ Google Pay
- ✅ Link

### 4. Configure Stripe Tax
**Dashboard → Settings → Tax → Enable:**
- ✅ Automatic tax calculation
- Add your **head office address** (required for threshold monitoring)
- Set **product tax category**: "Digital services" or "Online educational services"

### 5. Enable Customer Portal
**Dashboard → Settings → Billing → Customer portal → Enable:**
- ✅ Allow customers to update payment methods
- ✅ Allow customers to cancel subscriptions
- ✅ Allow customers to switch plans
- ✅ Allow customers to view billing history

### 6. Enable Revenue Recovery
**Dashboard → Settings → Billing → Revenue recovery:**
- ✅ Smart Retries (ML-powered)
- ✅ Automated emails
- ✅ Automatic card updates

### 7. Set Up Webhooks
**Dashboard → Developers → Webhooks → Add endpoint:**

**Local development:**
```bash
stripe listen --forward-to localhost:3000/api/webhook
# Copy the whsec_... secret to .env
```

**Production (after deploy):**
```
https://gofitnessalex.com/api/webhook
```

**Events to select:**
- ✅ `checkout.session.completed`
- ✅ `customer.subscription.created`
- ✅ `customer.subscription.updated`
- ✅ `customer.subscription.deleted`
- ✅ `invoice.payment_succeeded`
- ✅ `invoice.payment_failed`

### 8. Configure Environment Variables

**Local (.env):**
```bash
cp .env.example .env
# Edit with your actual keys
```

**Vercel Dashboard → Settings → Environment Variables:**
Add all variables from `.env.example` for **Production**, **Preview**, and **Development**.

### 9. Test Locally
```bash
# Terminal 1: Start Vercel dev server
vercel dev

# Terminal 2: Start Stripe webhook forwarding
stripe listen --forward-to localhost:3000/api/webhook

# Terminal 3: Test checkout
# Open http://localhost:3000/checkout.html?plan=inicial
```

**Test cards:**
- Success: `4242 4242 4242 4242` (any future date, any CVC)
- Decline: `4000 0000 0000 9995`
- 3DS: `4000 0027 6000 3184`

### 10. Deploy to Vercel
```bash
vercel --prod
```

---

## 🔄 How It Works

```
User clicks "Start free trial"
        │
        ▼
┌───────────────────────┐
│  /api/create-checkout │  ← Creates Stripe Checkout Session
│      Session          │     with payment_method_types:
└───────────┬───────────┘     ['card', 'paypal']
            │
            ▼
┌───────────────────────┐
│   Stripe Checkout     │  ← User selects Card OR PayPal
│   (Hosted Page)       │     Completes payment + trial setup
└───────────┬───────────┘
            │
            ▼ (success)
┌───────────────────────┐
│   /api/webhook        │  ← checkout.session.completed
│   (Grants access)     │     Creates subscription + trial
└───────────┬───────────┘
            │
            ▼
    User gets access
    to coaching portal
```

---

## 🎨 Payment Methods in Checkout

Stripe Checkout automatically shows the best payment methods per customer:
- **US**: Card, PayPal, Apple Pay, Google Pay, Link
- **EU**: Card, PayPal, SEPA, Link, local methods
- **Global**: Adaptive Pricing shows local currency + methods

---

## 🔧 Customization Points

### Add More Payment Methods
In `api/create-checkout-session.js`:
```javascript
payment_method_types: ['card', 'paypal', 'sepa_debit', 'ideal'], // Add more
```

### Custom Trial Duration
Per plan in `PLANS` object:
```javascript
inicial: { trialDays: 14 },
```

### Collect Additional Info
Add to Checkout Session:
```javascript
custom_fields: [{
  key: 'fitness_goals',
  label: { type: 'custom', custom: 'What are your fitness goals?' },
  type: 'dropdown',
  dropdown: { options: ['Weight loss', 'Muscle gain', 'Endurance', 'General fitness'] }
}]
```

---

## 📊 Monitoring & Debugging

### Stripe Dashboard
- **Payments**: All transactions
- **Subscriptions**: Active/trialing/canceled
- **Customers**: View portal sessions
- **Webhooks**: Delivery logs, retry failed

### Vercel Logs
```bash
vercel logs --follow
```

### Local Testing
```bash
# Trigger test webhook
stripe trigger checkout.session.completed
```

---

## 🚨 Important Notes

1. **PayPal in Stripe** requires a **Stripe Business account** (not just a personal account)
2. **PayPal disputes** are handled through Stripe's dispute system
3. **Subscriptions** auto-renew monthly after 14-day trial
4. **Customer Portal** handles cancellations, payment updates, plan changes
5. **Stripe Tax** calculates VAT/GST automatically based on customer location
6. **Adaptive Pricing** shows prices in customer's local currency

---

## 🔗 Useful Links

- [Stripe Checkout Docs](https://docs.stripe.com/payments/checkout)
- [PayPal on Stripe](https://docs.stripe.com/payments/paypal)
- [Stripe Tax](https://docs.stripe.com/tax)
- [Customer Portal](https://docs.stripe.com/customer-management/customer-portal)
- [Webhook Testing](https://docs.stripe.com/webhooks/test)
- [Vercel Functions](https://vercel.com/docs/functions)