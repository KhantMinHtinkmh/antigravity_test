# Arcana MM — Modern Tarot Web App

A modern, celestial-editorial Tarot reading web application where seekers can ask questions about **Love**, **Education**, and **Business** for **10,000 MMK**, draw a 3-card Major Arcana spread, complete Myanmar local wallet payments (**KBZPay**, **WavePay**, **AYA Pay**) with receipt slip upload, and revisit their reading anytime using their unique `ARC-XXXXXX` code.

## Features

- **Three Reading Pillars**: Dedicated interpretations and spread positions for **Love & Relationships**, **Education & Growth**, and **Business & Wealth**.
- **Interactive 3-Card Tarot Experience**: Shuffle the deck, intuitively pick 3 cards, and flip each card in 3D with bespoke celestial SVG Major Arcana artwork.
- **10,000 MMK Myanmar Local Payment Flow**: KBZPay, WavePay, and AYA Pay wallet details with copy-to-clipboard, transaction reference input, and receipt image upload to Supabase Storage (`tarot-receipts`).
- **Supabase Persistence & Lookup**: Every reading is saved to `public.tarot_readings` with a unique code (`ARC-XXXXXX`) so seekers can re-open their spread anytime.
- **Studio Admin Dashboard (`/admin`)**: PIN-protected portal (default PIN `2026`, configurable via `NEXT_PUBLIC_ADMIN_PIN`) to inspect payment slips, verify/reject payments, track MMK revenue, and attach personal reader notes.

## Tech Stack

- **Next.js (App Router)** + **TypeScript** + **Tailwind CSS v4**
- **Supabase** (PostgreSQL + RLS + Storage)
- **Vercel** (Continuous deployment from GitHub)

## Local Development

```bash
npm install
npm run dev
```
