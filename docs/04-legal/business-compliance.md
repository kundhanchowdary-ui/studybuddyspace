# Business & India Regulatory Compliance — Study Buddy (`studybuddyspace`)

> **Effective Date:** December 5, 2026
> _Informational template only — not legal advice. Obtain qualified Indian corporate/privacy legal and chartered accountant review before commercial operation._

## 1. Entity Structure, Tax & Commercial Records

- **Entity Structure & Incorporation:** Select sole proprietorship, LLP, or Private Limited Company (MCA SPICe+ incorporation); maintain Certificate of Incorporation / Udyam Registration in corporate records prior to paid monetization.
- **PAN / TAN / GST:** Obtain company PAN; register for GST if crossing statutory threshold or supplying taxable OIDAR/B2C SaaS subscriptions across states; register TAN if withholding TDS on contractor/vendor payouts.
- **Founder / Shareholder & Contractor Agreements:** Execute Founder Equity Vesting / IP Assignment Agreements and standard CIIAA (Confidentiality & Invention Assignment) contracts with every developer/designer so all codebase & trademark rights vest cleanly in the entity.
- **Payment Gateway Terms:** When activating Pro upgrades (`pricing_plans`), onboard RBI-licensed payment aggregators (Razorpay / Cashfree / Stripe India) and keep Pricing, Auto-Renewal, Cancellation, Refund, and Grievance pages linked cleanly (required for gateway KYC/underwriting).
- **Consumer Protection (E-Commerce) Rules, 2020:** Publish entity legal name, Grievance Officer contact (`/contact`), refund/cancellation policy (`/refunds`), clear total INR pricing (`₹99/mo`) without dark-pattern drip fees.

## 2. Digital Personal Data Protection (DPDP) Act, 2023 (India)

- **Applicability:** Applies directly to digital processing of personal data of individuals in India.
- **Notice & Consent:** Clear itemized Privacy Notice (`/privacy`) presented prior to/at collection; explicit un-ticked checkboxes on `/auth`; verifiable consent withdrawal + erasure (`/profile` -> Delete account).
- **Children's Data (Sec. 9):** DPDP defines a child strictly under **18 years** in India (unlike US COPPA `< 13`). Current `/auth` age gate blocks `< 13` per COPPA (`sb_age_lock`); **pre-launch India legal review MUST confirm whether parental consent workflow is required for Indian learners aged 13–17** under final DPDP Rules before opening commercial Indian K-12 tiers.

## 3. CERT-In Directions, 2022 Assessment

- **6-Hour Incident Reporting:** Applicable body corporates / service providers in India must report specified cybersecurity incidents (brute force on critical auth infra, unauthorized system/data access, malware/malicious uploads) to **CERT-In** within **6 hours** of noticing/being notified.
- **NTP & Log Retention (`>= 180 days` note):** While `purge_expired_security_events(90)` retains app audit rows for 90 days in hot Postgres tables, review whether CERT-In's **180-day ICT log retention rule** applies to your hosting tier and archive logs to cold S3/R2 storage before commercial launch.

## 4. Intellectual Property & Open-Source Licence Register

- **Trademark:** Run TM Class 9 (software), Class 41 (education), and Class 42 (SaaS) search on IP India Public Search before filing `Study Buddy`.
- **OSS License Register (from `package.json`):** React, TanStack, Vite, Tailwind CSS, Zod, Radix UI, Lucide Icons, KaTeX, Recharts (`MIT`); TypeScript (`Apache-2.0`); Pyodide WebAssembly (`MPL-2.0`). All permissible for commercial SaaS with standard copyright notices preserved.
