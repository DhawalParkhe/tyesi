import express, { Router } from 'express'
import Stripe from 'stripe'

export const billingRouter = Router()

/**
 * POST /api/billing/checkout
 * Initiate a Stripe checkout session for PRO tier
 */
billingRouter.post('/checkout', async (req, res) => {
  try {
    const { userId, planId } = req.body
    
    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({ error: 'Billing is not configured' })
    }
    if (!userId || !planId) {
      return res.status(400).json({ error: 'userId and planId are required' })
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const priceId = planId === 'pro' ? process.env.STRIPE_PRO_PRICE_ID : process.env.STRIPE_STUDENT_PRICE_ID
    if (!priceId) {
      return res.status(503).json({ error: 'The selected billing plan is not configured' })
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.APP_URL || 'http://localhost:5173'}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL || 'http://localhost:5173'}/settings`,
      client_reference_id: userId,
    })

    res.json({ 
      sessionId: session.id,
      url: session.url,
    })
  } catch (err) {
    res.status(500).json({ error: 'Checkout initialization failed' })
  }
})

/**
 * POST /api/billing/webhook
 * Stripe webhook listener
 */
billingRouter.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Billing webhook is not configured' })
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  try {
    stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)
    res.json({ received: true })
  } catch (err) {
    res.status(400).json({ error: 'Invalid Stripe webhook signature' })
  }
})
