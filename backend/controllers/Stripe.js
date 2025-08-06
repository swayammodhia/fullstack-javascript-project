const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Order = require('../models/Order');

exports.createCheckoutSession = async (req, res) => {
  try {
    const { user, cartItems, address, paymentMode, total } = req.body;

    // Save order first
    const order = await Order.create({
      user,
      item: cartItems,
      address,
      paymentMode,
      total,
    });

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: cartItems.map(item => ({
        price_data: {
          currency: 'usd',
          product_data: {
            name: item.product.title,
          },
          unit_amount: item.product.price * 100,
        },
        quantity: item.quantity,
      })),
      success_url: `${process.env.ORIGIN}/order-success/${order._id}`,
      cancel_url: `${process.env.ORIGIN}/checkout`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe session creation failed:', err);
    res.status(500).json({ error: 'Failed to create Stripe session' });
  }
};
