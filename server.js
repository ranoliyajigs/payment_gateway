require('dotenv').config();
const express = require('express');
const Stripe = require('stripe');
const axios = require("axios");
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// simple health-check
app.get('/', (req, res) => res.send('Stripe Express backend running'));

// your create-payment-intent route
app.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount } = req.body;

    // Basic validation
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount. Send amount as integer (in cents).' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
    //   automatic_payment_methods: { enabled: true },
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    console.error('Error creating PaymentIntent:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/generateToken", async (req, res) => {
  const { orderId, orderAmount, customerId } = req.body;

  try {
    const response = await axios.post(
      "https://sandbox.cashfree.com/pg/orders",
      {
        order_id: orderId,
        order_amount: orderAmount,
        order_currency: "INR",
        customer_details: {
          customer_id: customerId,
          customer_email: "test@cashfree.com",
          customer_phone: "9999999999",
        },
      },
      {
        headers: {
          "x-client-id": "TEST10865709a45df63e21de2d2c56ec90756801",
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2022-09-01",
          "Content-Type": "application/json",
        },
      }
    );

    const data = response.data;

    res.json({
      order_id: data.order_id,
      order_token: data.order_token, // optional
      payment_session_id: data.payment_session_id, // ✅ REQUIRED
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({
      error: "Error generating token",
      details: err.response?.data || err.message,
    });
  }
});

app.post("/getPaymentStatus", async (req, res) => {
  const { orderId } = req.body;

  try {
    const response = await axios.get(
      `https://sandbox.cashfree.com/pg/orders/${orderId}`,
      {
        headers: {
          "x-client-id": "TEST10865709a45df63e21de2d2c56ec90756801",
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2022-09-01",
        },
      }
    );

    const data = response.data;

    // Example response: { order_id, order_status: 'SUCCESS' | 'FAILED' | 'PENDING' }
    res.json({
      order_id: data.order_id,
      order_status: data.order_status,
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({
      error: "Error fetching payment status",
      details: err.response?.data || err.message,
    });
  }
});



const PORT = process.env.PORT || 4242;
// app.listen(PORT, () => {
//   console.log(`Server listening on http://localhost:${PORT}`);
// });
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server listening on http://0.0.0.0:${PORT}`);
});
