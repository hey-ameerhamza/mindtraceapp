# MindTrace

**Tagline:** Don't just learn it. Prove you understand it.

MindTrace is a local-first, Bring Your Own Key (BYOK) academic comprehension platform. Rather than encouraging passive reading or rote memorization, MindTrace extracts concepts from students' uploaded PDFs and challenges them to explain topics in their own words through the **ExplainBack** evaluation workflow.

## Core Features
- **Local Multi-Profile Workspace:** Create isolated browser profiles (`IndexedDB` namespaced by username) with zero email or password friction.
- **Client-Side PDF Extraction:** Uses `PDF.js` directly in the browser to extract readable text and page numbers without uploading private study documents to an external database.
- **ExplainBack Comprehension Engine:** Evaluates a student's own-words explanation against bounded source material, returning structured `Zod`-validated feedback on accuracy, missing concepts, misconceptions, and a follow-up check question.
- **Source-Grounded Study Assistant & Adaptive Quizzes:** Ask questions with page citations or generate multiple-choice, true/false, and short-answer quizzes.
- **Knowledge Map & Real Progress Tracking:** Expandable concept trees and `Recharts` visualizations backed strictly by real local study history.

## Technology Stack
- **Framework:** Next.js (App Router) & TypeScript
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Validation & State:** Zod, Zustand
- **Local Storage & PDF:** Browser IndexedDB, `pdfjs-dist`
- **Analytics:** Recharts

## Installation & Local Development
1. Install dependencies:
   ```bash
   npm install
   