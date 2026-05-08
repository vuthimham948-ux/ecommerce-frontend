const { Router } = require('express');

const router = Router();

var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: '10% Off' },
    SAVE20: { type: 'fixed', value: 20, label: '$20 Off' },
    FREESHIP: { type: 'freeshipping', value: 0, label: 'Free Shipping' }
};

router.get('/', (req, res) => {
    res.json({ coupons: Object.keys(COUPONS) });
});

router.post('/validate', (req, res) => {
    var { code, subtotal } = req.body;
    if (!code) return res.status(400).json({ success: false, error: 'Coupon code required.' });
    var coupon = COUPONS[code.toUpperCase().trim()];
    if (!coupon) return res.status(404).json({ success: false, error: 'Invalid coupon code.' });
    var discount = 0;
    if (coupon.type === 'percent') discount = parseFloat(subtotal || 0) * (coupon.value / 100);
    else if (coupon.type === 'fixed') discount = Math.min(coupon.value, parseFloat(subtotal || 0));
    return res.json({
        success: true,
        code: code.toUpperCase().trim(),
        coupon: coupon,
        discount: Math.round(discount * 100) / 100
    });
});

module.exports = router;
