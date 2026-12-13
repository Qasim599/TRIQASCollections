# TRIQAS backend (MVC)

## Project structure (MVC)
```
server.js            entry point: starts the app
app.js               builds the Express app (middleware, static files, routes)
config/              file locations, constants, default texts
models/    (M)       data + business rules: product, order, user, quote, review, settings, work, admin, store (data.json)
controllers/ (C)     one file per area: receives the request, calls the models, sends the response
views/     (V)       e-mail templates (emailViews.js)
public/    (V)       the web pages: index.html (shop), admin.html (admin), logo and icons
routes/              URL -> controller (catalog, customer, order, admin)
middleware/          admin login check, 5-attempt lockout/rate limits, security headers
services/            e-mail (Nodemailer), WhatsApp alerts, photo saving
utils/               small shared helpers, password hashing
tests/               automated tests (npm test)
```
Request flow: `route -> middleware (e.g. admin check) -> controller -> model -> (view / JSON response)`.

## Tests
`npm install` then `npm test` (46 tests, built-in Node test runner). `npm run coverage` shows code coverage. Tests use a temporary data folder, so your real `data.json` is never touched.

1. `npm install`
2. `npm start`  (set `ADMIN_TOKEN` to change the admin password; Windows PowerShell: `$env:ADMIN_TOKEN="yourpassword"; npm start`)
3. Site: http://localhost:3000   Admin: http://localhost:3000/admin.html
Data is stored in `data.json` (orders, requests, products). Set `TRIQAS_DATA_DIR` to keep data.json, the login files and `uploads/` in another folder. Customers must register and log in (with a confirmed email) before they can check out. Admin sign-in uses an **email and a password**, saved in `admin-login.json` (created on first start). Change them any time in Admin > Settings > Admin login. On a host, set the `ADMIN_EMAIL` and `ADMIN_TOKEN` environment variables instead; they override the file. After **5** wrong attempts the sign-in is locked for 15 minutes (the same rule applies to customer login, per e-mail address). The admin password is stored only as a salted hash in `admin-login.json`; an old plain-text file is converted automatically on first start. On the very first start (no admin file) a random password is printed once in the console.

## Custom-kit photos
Photos attached to a custom kit request are stored in the `uploads` folder and shown on the admin page (click a photo to enlarge).

## Automatic WhatsApp alerts (new custom kit requests and orders)
Alerts go to OWNER_WHATSAPP (default 923124198746). Choose ONE setup and start the server with the variables set:
- Easiest, free: message the CallMeBot WhatsApp bot (see callmebot.com) to get a key, then set `CALLMEBOT_KEY=yourkey`.
- Official: Meta WhatsApp Cloud API. Set `WA_TOKEN` and `WA_PHONE_ID`. Business-started messages may need an approved template.
Without either, requests are still saved on the admin page, and the customer is offered a WhatsApp button instead. Needs Node 18 or newer.


## Products
Add, edit and delete products on the admin page (Products tab). Each product can have up to 8 photos and an optional discount %; photos are stored in `uploads/products` and customers swipe through them on the product tile.

## Customer updates
- Admin > Orders has a **Message customer** button that opens WhatsApp with a ready message for the order's current status. (A phone starting with 0 is treated as a Pakistan number; numbers entered with +country code are used as is.)
- Automatic emails (order received, and every status change) go to the email the customer enters at checkout (now required). You also get a copy of each new order.
- Easiest setup: Admin > Settings > Email setup. Type your Gmail address and the App Password, press Save, then Send test email (no restart needed).
- Or edit by hand: open `email-settings.json`, put your Gmail address in `user` and a Gmail App Password in `pass` (Google Account > Security > 2-Step Verification > App passwords), save, and restart. Then press **Send test email** on the admin page to check. Keep this file private.

## Selling tools
- **Products** (admin): minimum order quantity, bulk prices (`10:28, 50:25` means 28 per piece from 10 pieces, 25 from 50), colour suggestions, and up to 8 photos. The minimum applies to the total across sizes. Customers pick or type a colour and a quantity on the product page.
- **Our work** (admin): upload photos of kits you made; they appear as a gallery on the home page.
- **Settings** (admin): edit the Delivery & payment page and the message customers see after checkout. Check the default wording and change it to match how you really work.

## Customer accounts and messages
- Customers can **register / log in** (the 👤 button or menu), keep a **profile** (name, phone, address) that pre-fills checkout, change their password, and see **My orders**. Passwords are stored hashed, never in plain text.
- Admin > Settings > **status messages**: write the message customers receive for each order status (Placed, Confirmed, In production, Shipped, Delivered, Cancelled). It is used in the email, on the customer's Track page and in the Message customer button.
- Colour inputs suggest colour names only while the customer types (no always-visible swatch list). Product search also matches colours.
- The favicon is the TRIQAS Collections logo (`public/favicon.png`, `favicon.ico`); the admin page uses the same TRIQAS letter-by-letter opening animation as the storefront. The favicon is also embedded in both pages, so it shows even when the page is not served from this server.

## Admin login and automatic customer emails
- The admin login page is a centred card (email, password with show/hide, **Log In Now**, **Forgot Password? Click to Reset**). The reset link is emailed to the admin email and works once for 30 minutes (needs Email setup and an admin email). On a host, set `BASE_URL=https://yourdomain.com` so links in emails use your domain.
- When you change an order's status (for example to **Confirmed**) the customer is emailed automatically with your status message, their items and total, and a Track button. The admin page shows right away whether the email was sent, and each order shows its last email result with a **Resend email** button. Customers who gave no email address cannot be emailed.

## More selling tools
- **Custom kit alerts:** every custom kit request emails you (admin email) at once, and emails the customer a "we received your request" message if they gave an email address.
- **Product details:** the admin product form has Fabric weight (GSM) and Printing type; the product page shows them and a **Size chart** button. Edit the chart in Admin > Settings.
- **FAQ page:** edit the questions in Admin > Settings (question on the first line, answer below, blank line between questions).
- **Reviews:** customers rate and review products. Reviews appear only after you approve them in Admin > reviews. You get an email for each new review.
- **Invoice / Quotation:** on each order in admin, press Invoice or Quotation to open a branded page and choose **Save as PDF** in the print window. Business details on it come from Admin > Settings.
- The floating WhatsApp button sits above the bottom bar on every page.

## Accounts, email confirmation and password reset
- **Login is required to check out.** A visitor who presses Checkout is asked to log in or register first and then continues to checkout. The server also refuses orders without a valid login.
- **Email confirmation on register.** New accounts get a "confirm your email" message with a link (valid 24 hours, works once). The account cannot log in or order until it is confirmed. To finish, the customer opens the link and enters the password they chose, so a stranger who signs up with someone else's email cannot get that person to activate the account. If someone registers again with an email that was never confirmed, the new sign-up replaces the old one. The log-in dialog and the confirmation page offer **Resend email**.
- **Forgot password.** The log-in dialog has **Forgot password?**. The customer enters their email and gets a reset link (valid 30 minutes, works once). The answer is the same whether or not the email has an account. Using the link also confirms the email, and signs the account out on all devices. Changing the password in the profile signs out the other devices too.
- **Needs Email setup.** Confirmation and reset emails use the same Gmail setup as order emails (Admin > Settings > Email setup). Set `BASE_URL=https://yourdomain.com` on your host so the links use your domain. **Until email is set up, new accounts are activated immediately** (otherwise nobody could confirm); set up email before going live. Accounts created before this update count as confirmed.

## Required product details
- **Customers:** a product can only be added to the cart with a size, a colour and a quantity (at least 1, and at least the minimum order). The server checks this again at checkout, and the size must be one the product offers. Old cart lines without a colour show a colour box in the cart.
- **Admin:** a product cannot be saved without at least one size and a main colour; the minimum order quantity is always at least 1.

## Recent fixes (Defect Report 5.8)
- **Custom kit form:** no more false "not saved" error after sending a request (removed the undefined `loadMP()` call).
- **Product price:** text, empty, zero or negative prices are rejected ("Please enter a valid product price.") instead of being saved as $0.
- **Admin dashboard:** order summary (pending, in progress, completed, cancelled, sales total); `GET /api/orders/summary` for the admin.
- **Lockout:** 5 wrong sign-in attempts lock admin and customer login for 15 minutes (`MAX_FAILED_LOGINS` can change it).
- **MVC:** the single 361-line `server.js` was split into models, controllers, views, routes, middleware and services.
- **Admin password:** stored as a hash, never as plain text.
- **Checkout:** the server now also requires name, phone, a valid e-mail, address, city and country.
- **Order history:** every status change is saved with its time; customers see it on the Track page and the admin sees it on each order.

## Keep these files private (they are in `.gitignore`)
`data.json` (customers and orders), `admin-login.json`, `email-settings.json` (Gmail App Password) and `uploads/`. Copy `email-settings.example.json` to `email-settings.json`, or use Admin > Settings > Email setup.
