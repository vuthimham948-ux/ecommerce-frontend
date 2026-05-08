# Learn From Real Project - iPhone Store E-Commerce

This folder captures key learnings and patterns extracted from a production-quality vanilla JavaScript e-commerce application. The project is a fully-functional iPhone store with a dual-mode architecture (offline-first + API-driven backend).

## Contents

| File | Topic |
|---|---|
| [01-architecture-overview.md](01-architecture-overview.md) | Overall project structure and architectural decisions |
| [02-tech-stack.md](02-tech-stack.md) | Technologies used and coding conventions |
| [03-dual-mode-pattern.md](03-dual-mode-pattern.md) | Offline-first + API dual-mode architecture deep dive |
| [04-security-patterns.md](04-security-patterns.md) | Security practices (auth, validation, rate limiting) |
| [05-ux-performance-patterns.md](05-ux-performance-patterns.md) | UX patterns, PWA, responsive design, accessibility |
| [06-testing-patterns.md](06-testing-patterns.md) | Vitest + jsdom testing techniques |
| [07-state-management.md](07-state-management.md) | State management with global vars + localStorage |

## Project Stats
- **4,004 lines** of source code (excluding node_modules)
- **30+ unit tests** across 10 test suites
- **6 JavaScript files**, **5 CSS files**, **1 HTML** (SPA)
- **7 API route files** on the Express backend
- **2 deployment configs**: Netlify + Vercel

## Key Takeaway
The dual-mode architecture (offline-first + API) is the standout pattern - enabling the app to work fully standalone while seamlessly upgrading when the backend is available.
