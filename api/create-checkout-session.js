import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
});

// Plan configuration matching your current PayPal setup
const PLANS = {
  inicial: {
    name: 'Starter',
    priceId: process.env.STRIPE_PRICE_INICIAL,
    trialDays: 14,
  },
  companero: {
    name: 'Partner',
    priceId: process.env.STRIPE_PRICE_COMPANERO,
    trialDays: 14,
  },
  compromiso: {
    name: 'Committed',
    priceId: process.env.STRIPE_PRICE_COMPROMISO,
    trialDays: 14,
  },
  sinlimites: {
    name: 'All In',
    priceId: process.env.STRIPE_PRICE_SINLIMITES,
    trialDays: 14,
  },
};

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { plan, customerEmail, locale = 'en' } = req.body;

    if (!plan || !PLANS[plan]) {
      return res.status(400).json({ error: 'Invalid plan' });
    }

    const planConfig = PLANS[plan];

    if (!planConfig.priceId) {
      return res.status(500).json({ error: 'Price ID not configured for this plan' });
    }

    // Determine success/cancel URLs based on locale
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://gofitnessalex.com';
    const successUrl = `${baseUrl}/?payment=success&plan=${plan}&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${baseUrl}/#coaching`;

    // Create Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card', 'paypal'], // Enable both Card and PayPal
      line_items: [
        {
          price: planConfig.priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: planConfig.trialDays,
        metadata: {
          plan: plan,
          plan_name: planConfig.name,
        },
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: customerEmail,
      allow_promotion_codes: true,
      automatic_tax: { enabled: true },
      adaptive_pricing: { enabled: true },
      billing_address_collection: 'auto',
      locale: locale === 'es' ? 'es' : 'en',
      metadata: {
        plan: plan,
        plan_name: planConfig.name,
        source: 'website',
      },
    });

    return res.status(200).json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Checkout session error:', error);
    return res.status(500).json({
      error: 'Failed to create checkout session',
      message: error.message
    });
  }
}