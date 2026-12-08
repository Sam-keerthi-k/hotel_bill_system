# Hotel Sumathi – Billing & Management
```
npm install
npm run dev
```
First login: admin / admin123 (change it in Settings). Add food photos in Menu, and the UPI ID + Google Pay QR photo in Settings.
Login is browser-only: passwords are salted+hashed (PBKDF2) but this is not production-grade security.

## Automatic UPI payment (optional)
1. Razorpay dashboard: get API keys and enable UPI QR Codes (test mode first).
2. `cd server && cp .env.example .env` (fill keys) `&& npm install && npm start`
3. In the project root: `cp .env.example .env`, then restart `npm run dev`.
Works with GPay, PhonePe, Paytm and other UPI apps. If the server is off, the app falls back to the static QR + manual Paid buttons.
