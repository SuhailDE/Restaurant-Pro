import crypto from 'crypto';
import Stripe from 'stripe';
import { config } from '../config/env.js';

const stripeClient = config.stripeSecretKey ? new Stripe(config.stripeSecretKey) : null;

// Ephemeral server-side registry for Stripe test intents when STRIPE_SECRET_KEY is not configured
const testIntents = new Map();

export async function createPaymentIntent({ amountUsd, userId, metadata = {} }) {
  const amountCents = Math.round(Number(amountUsd) * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    throw new Error('Invalid payment amount');
  }

  if (stripeClient) {
    const intent = await stripeClient.paymentIntents.create({
      amount: amountCents,
      currency: 'usd',
      metadata: {
        userId: String(userId),
        ...metadata,
      },
      automatic_payment_methods: { enabled: true },
    });
    return {
      mode: 'stripe_live_test',
      paymentIntentId: intent.id,
      clientSecret: intent.client_secret,
      amount: amountUsd,
    };
  }

  const intentId = `pi_test_${crypto.randomBytes(12).toString('hex')}`;
  const clientSecret = `${intentId}_secret_${crypto.randomBytes(8).toString('hex')}`;
  testIntents.set(intentId, {
    id: intentId,
    amountCents,
    userId: String(userId),
    status: 'requires_confirmation',
    createdAt: Date.now(),
  });

  return {
    mode: 'stripe_sandbox_sim',
    paymentIntentId: intentId,
    clientSecret,
    amount: amountUsd,
  };
}

export async function verifyStripePayment({ paymentIntentId, expectedAmountUsd, cardLast4 }) {
  if (!paymentIntentId) {
    return { verified: false, reason: 'Missing payment intent identifier' };
  }

  const expectedCents = Math.round(Number(expectedAmountUsd) * 100);

  if (stripeClient && !paymentIntentId.startsWith('pi_test_')) {
    const intent = await stripeClient.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') {
      return { verified: false, reason: `Stripe payment status is ${intent.status}` };
    }
    if (intent.amount_received < expectedCents) {
      return { verified: false, reason: 'Paid amount does not match order total' };
    }
    return {
      verified: true,
      transactionId: intent.id,
      status: 'paid',
    };
  }

  const sim = testIntents.get(paymentIntentId);
  if (!sim) {
    return { verified: false, reason: 'Invalid or expired Stripe test payment intent' };
  }
  if (Math.abs(sim.amountCents - expectedCents) > 1) {
    return { verified: false, reason: 'Order total changed; payment amount mismatch' };
  }
  if (cardLast4 === '0002') {
    sim.status = 'failed';
    return { verified: false, reason: 'Test card declined (0002 simulated decline)' };
  }

  sim.status = 'succeeded';
  testIntents.delete(paymentIntentId);

  return {
    verified: true,
    transactionId: sim.id,
    status: 'paid',
  };
}
