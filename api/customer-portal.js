import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
});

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
    const { customerId, locale = 'en' } = req.body;

    if (!customerId) {
      return res.status(400).json({ error: 'Customer ID required' });
    }

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://gofitnessalex.com';
    const returnUrl = `${baseUrl}/#coaching`;

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
      locale: locale === 'es' ? 'es' : 'en',
    });

    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error('Customer portal error:', error);
    return res.status(500).json({
      error: 'Failed to create portal session',
      message: error.message
    });
  }
}