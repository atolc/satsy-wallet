# Wallet Notifications

## Delivery channels
- Browser alerts use the Web Notifications API from the client.
- Email-based options depend on SMTP server configuration.

## SMTP environment variables
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `SMTP_FROM_EMAIL`
- Optional: `SMTP_FROM_NAME`, `SMTP_SECURE`

## Capability rules
- If SMTP is missing, `email` and `marketing` stay disabled and are forced off.
- If browser notifications are unavailable or blocked, `push`, `transactions`, and `priceAlerts` stay disabled.
- `marketing` also depends on `email` being enabled.

## Current client behaviors
- `push` requests browser notification permission.
- `transactions` shows browser alerts for new wallet transactions.
- `priceAlerts` shows browser alerts when BTC moves by at least 2% from the last alert baseline.