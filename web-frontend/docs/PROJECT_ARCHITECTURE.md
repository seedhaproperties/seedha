# Seedha Properties — Frontend Architecture

## Overview

`web-frontend` is a standalone, frontend-only Next.js 15 App Router application written in TypeScript and styled with Tailwind CSS v4. It operates entirely with local React state, `useSyncExternalStore`, `sessionStorage`, and static sample datasets—without any backend API, database, or external auth/payment dependencies.

## Directory Responsibilities

| Directory | Responsibility |
| :--- | :--- |
| `src/app/` | Next.js App Router pages (20 public routes), root `layout.tsx`, `globals.css`, and `not-found.tsx`. |
| `src/components/layout/` | Shared page chrome (`SiteShell.tsx`: header, footer, page shell) and company informational layout (`CompanyPage.tsx`). |
| `src/components/common/` | Cross-feature UI primitives (`PropertyImage.tsx`, `FlowCompletion.tsx`, `ServiceGuide.tsx`). |
| `src/components/home/` | Landing page sections (`PropertyHome.tsx`, `LandingExtras.tsx`). |
| `src/components/properties/` | Discovery, detail, chat, comparison, and listing wizard (`ListingExplorer.tsx`, `PropertyDetail.tsx`, `OwnerChat.tsx`, `PropertyComparison.tsx`, `PropertyListingFlow.tsx`). |
| `src/components/services/` | Guided service flows (`ServiceFlows.tsx`, `HomeLoanFlow.tsx`, `RentalAgreementFlow.tsx`, `PropertyManagementFlow.tsx`, `OwnerVerification.tsx`, `VerificationReport.tsx`). |
| `src/components/profile/` | 12-section user workspace (`ProfileWorkspace.tsx`). |
| `src/components/forms/` | Authentication access forms (`AccountAccess.tsx`). |
| `src/data/` | Static sample datasets (`comparison-properties.ts`, `workspace-agreements.ts`). |
| `src/hooks/` | Reusable React hooks (`usePropertySession.ts`, `useServicePreviews.ts`, `useWorkspaceSession.ts`). |
| `src/lib/` | Client-side state stores and `sessionStorage` adapters. |
| `src/constants/` | Navigation links and route constants (`navigation.ts`). |
| `src/types/` | Shared TypeScript type re-exports (`index.ts`). |
| `src/utils/` | Formatting utilities (`format.ts`). |
| `public/` | Static assets (`brand/`, `images/`, `favicon.svg`, `seedha.webmanifest`). |

## Future Backend Integration

Because all sample datasets live in `src/data/` and state stores live in `src/lib/` and `src/hooks/`, future backend API integration can be introduced by replacing the `src/lib/` store implementations without rewriting page or UI components.
