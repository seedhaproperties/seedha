# Seedha Properties — Web Frontend

A production-ready Next.js App Router + TypeScript + Tailwind CSS v4 web application for **Seedha Properties**.

## Project Overview

Seedha Properties brings property discovery (Buy, Rent, Sharing Flat, Commercial), side-by-side property comparison, owner verification previews, rental agreement builders, home loan guides, property management applications, and a 12-section user workspace into one cohesive web experience.

## Technology Stack

- **Framework:** Next.js 15 (App Router, Static & SSG prerendering)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4 (`src/app/globals.css`) with `Poppins` font (`next/font/google`)
- **State Management:** React state, `useSyncExternalStore`, and `sessionStorage` stores

## Folder Architecture

```text
web-frontend/
├── docs/
│   └── PROJECT_ARCHITECTURE.md
├── public/
│   ├── brand/                # Brand logos & PWA icons
│   ├── images/               # Hero, owner, and profile imagery
│   ├── favicon.svg
│   └── seedha.webmanifest
├── src/
│   ├── app/                  # 20 Next.js App Router routes + layout, globals.css, not-found
│   ├── components/
│   │   ├── common/           # PropertyImage, FlowCompletion, ServiceGuide
│   │   ├── forms/            # AccountAccess
│   │   ├── home/             # PropertyHome, LandingExtras
│   │   ├── layout/           # SiteShell, CompanyPage
│   │   ├── profile/          # ProfileWorkspace
│   │   ├── properties/       # ListingExplorer, PropertyDetail, OwnerChat, PropertyComparison, PropertyListingFlow
│   │   └── services/         # ServiceFlows, HomeLoanFlow, RentalAgreementFlow, PropertyManagementFlow, OwnerVerification, VerificationReport
│   ├── constants/            # Navigation links & route constants
│   ├── data/                 # Static sample datasets
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Client-side session & preview stores
│   ├── types/                # Shared TypeScript type exports
│   └── utils/                # Formatting helpers
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

## Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npx tsc --noEmit
npm run build
npm run start
```

## Route Documentation (20 Routes)

| Route | Purpose |
| :--- | :--- |
| `/` | Landing page with search panel, featured listings, service stories, testimonials, and FAQ |
| `/buy`, `/rent`, `/flatmates`, `/commercial` | Filterable, sortable property explorers with bookmarking and comparison |
| `/property/sunridge-residences` | Property detail view with gallery, disclosures, owner chat dialog, and visit request |
| `/compare/[slug]` | Statically generated side-by-side property comparison pages |
| `/services` | Services hub |
| `/home-loans` | 3-step home loan preference flow |
| `/rental-agreement` | 5-step rental agreement builder with live cost calculation |
| `/property-management`, `/visit-guide` | Property management application and tenant viewing guide |
| `/verification` | Owner background verification flow and interactive report |
| `/post-property` | Multi-step property listing wizard (`sell`, `rent`, `commercial`, `share`) |
| `/login`, `/signup` | Account sign-in and registration UI |
| `/profile` | 12-section user workspace (saved, activity, properties, services, agreements, settings) |
| `/about`, `/careers`, `/contact` | Company informational pages |

## Frontend-Only Architecture & Local Sample Data

This application runs **100% frontend-only** with zero backend API calls, database connections, or external authentication/payment integrations. Static sample data is isolated under `src/data/` (`comparison-properties.ts`, `workspace-agreements.ts`) and component-local sample lists, while interactive bookmarks, recent views, verification previews, and workspace state persist locally via `sessionStorage` and `useSyncExternalStore` in `src/lib/`.
