// Central configuration: file locations, constants and default texts.
// Set TRIQAS_DATA_DIR to keep data.json, the login files and uploads/ somewhere else (the tests use this).
const path = require('path'), fs = require('fs');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.TRIQAS_DATA_DIR ? path.resolve(process.env.TRIQAS_DATA_DIR) : ROOT;
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const PRODUCT_IMG_DIR = path.join(UPLOAD_DIR, 'products');
fs.mkdirSync(PRODUCT_IMG_DIR, { recursive: true });

const MSG = {
  Placed: 'We have received your order.',
  Confirmed: 'Your order is confirmed. We will start work on it shortly.',
  'In production': 'Your order is now in production.',
  Shipped: 'Your order has been shipped.',
  Delivered: 'Your order has been delivered. Thank you for choosing TRIQAS!',
  Cancelled: 'Your order has been cancelled. Contact us on WhatsApp if this is a mistake.'
};

const DEFSET = {
  delivery: 'Delivery time and shipping cost depend on your quantity, design and destination. We confirm the exact delivery time and cost with you on WhatsApp before production starts.',
  payment: 'There is no online payment on this website. After you place an order we contact you to confirm the details and share payment instructions. Payment methods and any advance for custom orders are agreed with you directly.',
  confirm: 'Thank you! We will contact you on WhatsApp to confirm your order, usually within 24 hours.',
  business: 'TRIQAS Collections\nFashion Without Borders',
  sizeChart: 'Size,Chest (in),Length (in),Shoulder (in)\nS,36-38,26,16\nM,38-40,27,17\nL,40-42,28,18\nXL,42-44,29,19\nXXL,44-46,30,20\nNote: Measurements are approximate and may differ slightly by product. Tell us if you need a custom fit.',
  faq: 'How do I place an order?\nChoose a product, pick the size, colour and quantity, add it to your cart and check out. We then contact you to confirm the details.\n\nIs there a minimum order quantity?\nMany products have a minimum order, shown on the product page. For custom kits, tell us your quantity and we will advise.\n\nHow long does production take?\nIt depends on the quantity and design. We confirm the exact production and delivery time with you on WhatsApp before we start.\n\nDo you ship internationally?\nYes. We export to customers in other countries. Shipping cost and time depend on your country and are confirmed before you pay.\n\nHow can I pay?\nSee the Delivery & payment page. Payment details are shared with you when we confirm your order.\n\nCan I use my own design, logo and names or numbers?\nYes. We make teamwear and custom sportswear to your own design, logo and sublimation. Use the custom kit form to send us your details and photos.\n\nWhat if there is a problem with my order?\nPlease contact us on WhatsApp as soon as you receive it. We will agree the best solution with you.'
};

module.exports = {
  ROOT, DATA_DIR, UPLOAD_DIR, PRODUCT_IMG_DIR,
  PUBLIC_DIR: path.join(ROOT, 'public'),
  DATA_FILE: path.join(DATA_DIR, 'data.json'),
  ADMIN_FILE: path.join(DATA_DIR, 'admin-login.json'),   // admin email + password HASH (never the plain password)
  EMAIL_FILE: path.join(DATA_DIR, 'email-settings.json'),
  SEED_FILE: path.join(ROOT, 'seed-products.json'),
  OWNER: (process.env.OWNER_WHATSAPP || '923124198746').replace(/\D/g, ''), // number that receives new requests and orders
  STATUS: ['Placed', 'Confirmed', 'In production', 'Shipped', 'Delivered', 'Cancelled'],
  DEFSIZES: ['S', 'M', 'L', 'XL', '2XL'],
  MSG, DEFSET,
  MAX_FAILED_LOGINS: Number(process.env.MAX_FAILED_LOGINS) || 5, // wrong passwords allowed before sign-in is locked (SRS: lock after 5 failed logins)
  LOCK_MS: 15 * 60e3,            // how long the lock lasts
  SESSION_MS: 30 * 864e5
};
