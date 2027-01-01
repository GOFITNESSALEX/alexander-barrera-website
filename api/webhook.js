import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const signature = req.headers['stripe-signature'];

  if (!signature) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  let event;

  try {
    // Use raw body for signature verification
    const rawBody = req.rawBody || JSON.stringify(req.body);
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        await handleCheckoutCompleted(session);
        break;
      }
      case 'customer.subscription.created': {
        const subscription = event.data.object;
        await handleSubscriptionCreated(subscription);
        break;
      }
      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        await handleSubscriptionUpdated(subscription);
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        await handleSubscriptionDeleted(subscription);
        break;
      }
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        await handlePaymentSucceeded(invoice);
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await handlePaymentFailed(invoice);
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return res.status(500).json({ error: 'Webhook handler failed' });
  }
}

// Event handlers - implement your business logic here
async function handleCheckoutCompleted(session) {
  console.log('Checkout completed:', session.id);

  // Get subscription details
  if (session.subscription) {
    const subscription = await stripe.subscriptions.retrieve(session.subscription);
    const customerId = subscription.customer;
    const plan = session.metadata?.plan;
    const planName = session.metadata?.plan_name;

    console.log(`Customer ${customerId} subscribed to ${planName} (${plan})`);

    // TODO: Grant access to your platform
    // - Create user account if not exists
    // - Set subscription status to 'active' or 'trialing'
    // - Store Stripe customer_id, subscription_id, price_id
    // - Send welcome email
  }
}

async function handleSubscriptionCreated(subscription) {
  console.log('Subscription created:', subscription.id);
  const customerId = subscription.customer;
  const priceId = subscription.items.data[0]?.price?.id;

  // TODO: Update user record with subscription details
}

async function handleSubscriptionUpdated(subscription) {
  console.log('Subscription updated:', subscription.id, 'status:', subscription.status);
  const customerId = subscription.customer;
  const status = subscription.status; // active, trialing, past_due, canceled, unpaid
  const priceId = subscription.items.data[0]?.price?.id;
  const cancelAtPeriodEnd = subscription.cancel_at_period_end;

  // TODO: Update user access based on status
  // - active/trialing = grant access
  // - past_due = restrict access, send reminder
  // - canceled/unpaid = revoke access
}

async function handleSubscriptionDeleted(subscription) {
  console.log('Subscription deleted:', subscription.id);
  const customerId = subscription.customer;

  // TODO: Revoke access, send cancellation confirmation
}

async function handlePaymentSucceeded(invoice) {
  console.log('Payment succeeded:', invoice.id, 'amount:', invoice.amount_paid);

  // TODO: Send receipt, update payment history
}

async function handlePaymentFailed(invoice) {
  console.log('Payment failed:', invoice.id);

  // TODO: Notify user, trigger dunning (Stripe handles retries automatically)
}