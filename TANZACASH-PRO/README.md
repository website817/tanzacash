# TANZACASH — Professional website starter 🇹🇿

A responsive, polished fintech landing page and Cloudflare Workers + D1 starter.

## Preview
Open `public/index.html` in a browser. The page includes responsive navigation, loan product cards, feature section, amount slider, FAQ accordions and demo notices.

## Deploy with Cloudflare
1. Create a D1 database named `tanzacash-db`.
2. Replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` in `wrangler.toml`.
3. Install Wrangler: `npm install -D wrangler`
4. Apply schema: `npx wrangler d1 migrations apply tanzacash-db --remote`
5. Deploy: `npx wrangler deploy`

## Important
This is a demonstration site, not a lender or loan offer. The application and payment flows are deliberately not activated. Before any real lending activity, obtain applicable Bank of Tanzania licensing/approvals and complete legal, privacy, consumer-protection, AML/KYC, security and operational reviews. Do not collect real customer information or money through this demo.


## Proposed 15% charge preview
The amount slider now shows an illustrative 15% service-charge calculation in three views:
- the proposed charge amount;
- estimated net disbursement if lawfully deducted from principal; and
- illustrative total if lawfully paid separately.

This is display-only. No charge is collected and no Pesapal payment is initiated. Do not activate or advertise a real 15% fee until Tanzanian legal/regulatory review confirms that the pricing, timing and disclosure are permitted.


## Dashboard language control
Open `/dashboard.html`, choose English or Kiswahili, then press **Save language**. The selection is stored in browser localStorage and applied to the public homepage on the same browser/device. This is a front-end demo setting, not a secure multi-user admin feature. Add authenticated admin access and persist the setting server-side before production. Some less prominent content may still need a full professional Kiswahili copy-edit.
