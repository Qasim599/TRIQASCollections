// TRIQAS backend (MVC): Express + JSON-file storage. Run: npm install && npm start
//   models/       data and business rules        controllers/  handle each request
//   views/        e-mail templates               public/       the web pages (index.html, admin.html)
//   routes/       URL -> controller              middleware/   admin login, lockout, security headers
//   services/     e-mail, WhatsApp, images       config/       settings and constants
const createApp = require('./app');
const port = process.env.PORT || 3000;
createApp().listen(port, () => console.log('TRIQAS running on port ' + port));
