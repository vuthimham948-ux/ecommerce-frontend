const { Router } = require('express');
const { getDB } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = Router();

router.post('/create-payment-intent', authMiddleware, async (req, res) => {
    const { items, total } = req.body;
    if (!items || !items.length) return res.status(400).json({ error: 'Cart is empty' });

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey || stripeKey.startsWith('sk_test_')) {
        try {
            const stripe = require('stripe')(stripeKey);
            const paymentIntent = await stripe.paymentIntents.create({
                amount: Math.round(parseFloat(total) * 100),
                currency: 'usd',
                metadata: { userId: String(req.user.id) }
            });
            return res.json({ clientSecret: paymentIntent.client_secret });
        } catch (err) {
            return res.status(500).json({ error: 'Stripe error: ' + err.message });
        }
    }

    res.json({ clientSecret: null, testMode: true, message: 'Set STRIPE_SECRET_KEY in .env for real payments. Using mock mode.' });
});

module.exports = router;
