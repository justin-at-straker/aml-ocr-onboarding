# ClearCDD — AML Document OCR & Onboarding

An AI-assisted Anti-Money Laundering (AML) and Customer Due Diligence (CDD) onboarding workspace built with **React 19**, **Tailwind CSS v4**, **COSS UI / Base UI**, **Vercel AI SDK**, and **`@ui-sdk/react`**.

Compliance officers can upload passports, driver licences, or proof-of-address documents directly in the onboarding form or through the assistant chat. Vision OCR extracts visible fields into the form while enforcing human-only sign-off and alert-acknowledgement guardrails before case submission.

**Live deployment:** https://aml-ocr-onboarding.vercel.app

---

## Screenshots

### Document OCR Extraction & Compliance Assistant
Uploading or dropping an identity document in the chat automatically attaches it to the case's **Scanned documents** list, runs multimodal OCR extraction, populates matching form controls via `@ui-sdk/react` agent tools, and marks agent-filled fields for visual verification.

![ClearCDD AML Document OCR and Compliance Assistant](docs/screenshots/onboarding-ocr.png)

### Human-Only Compliance Alerts
Dynamic AML/CDD checks (AI OCR visual cross-check, missing proof of address, unverified source of funds, expired IDs, PEP hits, and document discrepancies) surface in the **Compliance Alerts** sidebar. Agents can inspect active alerts in `snapshot()`, but every acknowledgement checkbox cancels programmatic agent ticks so a human officer must review and confirm each risk.

![ClearCDD Compliance Alerts Sidebar](docs/screenshots/compliance-alerts.png)

### Submitted Cases & Chronological Audit Trail
Manage submitted cases (`Mark CDD cleared`, `Escalate to Enhanced CDD`, `Request additional documents`) directly or via the assistant, with every `Auto-OCR` and `Officer` event recorded chronologically in the **Audit Trail** sidebar.

![ClearCDD Submitted Cases and Audit Trail](docs/screenshots/submitted-cases-audit.png)

---

## Key Features

- **Multimodal Vision OCR (`@ai-sdk/openai` + `ai`)**: Reads passport MRZ lines, driver licences, issue/expiry dates, document numbers, nationalities, and residential addresses, populating form fields in a single batched `act` call.
- **Chat-to-Case Document Sync**: Attaching, dragging and dropping, or pasting files in the Compliance Assistant immediately syncs them into the case's `Scanned documents` list (deduplicated, up to 4 files).
- **Agent-Operable UI (`@ui-sdk/react` + WebMCP)**: Every interactive form control is exposed to `agent.snapshot()`, `agent.query()`, and `agent.act()`, and registered via `registerTools()` for browser WebMCP agents.
- **Human-in-the-Loop Compliance Guardrails**:
  - Compliance alert acknowledgements and pre-submission officer sign-off checkboxes explicitly cancel `source === "agent"` events.
  - Stale acknowledgements automatically reset if underlying risk data changes (fingerprint-tracked).
  - Case submission confirmation uses `data-agent-confirm` so high-impact actions require explicit approval.
- **Collapsible 3-Tab Right Sidebar**: VS Code–style Activity Bar switching smoothly between **Compliance Assistant**, **Compliance Alerts**, and **Audit Trail**, with transcript Markdown export and stacked/anchored Base UI toasts.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, TypeScript, Vite |
| Styling & Design System | Tailwind CSS v4, COSS UI (`@base-ui/react`, `class-variance-authority`, `lucide-react`) |
| Agent-Operable Controls | `@ui-sdk/react`, `@ui-sdk/core` |
| AI & Streaming Chat | Vercel AI SDK (`ai`, `@ai-sdk/react`, `@ai-sdk/openai`), `streamdown`, `use-stick-to-bottom` |
| Backend / Deployment | Vite dev middleware (`vite.config.ts`) + Vercel Function (`api/chat.ts`) |
| Testing | Vitest, Testing Library (`@testing-library/react`, `@testing-library/user-event`) |

---

## Getting Started

### Prerequisites

- Node.js 20+
- `pnpm`
- An OpenAI API key

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-6-luna
```

### 3. Run locally

```bash
pnpm dev
```

Open http://localhost:5173 in your browser.

---

## Scripts

```bash
pnpm dev        # Start Vite dev server with local /api/chat middleware
pnpm build      # Typecheck (tsc -b) and build production bundle to dist/
pnpm typecheck  # Run TypeScript project references check
pnpm test       # Run Vitest unit & @ui-sdk/react agent tests
pnpm preview    # Preview production build locally
```

---

## Project Structure

```text
├── api/
│   └── chat.ts                    # Vercel serverless POST /api/chat handler
├── server/
│   └── chat.ts                    # Shared AI SDK streamText + ui-sdk tool definitions
├── src/
│   ├── App.tsx                    # Topbar, main workspace, 3-tab sidebar & Activity Bar
│   ├── aml-onboarding.tsx         # AML onboarding form, FileInput, Submitted Cases & submit guard
│   ├── chat-panel.tsx             # AI Elements chat UI + client-side tool execution bridge
│   ├── compliance-alerts.ts       # Dynamic AML risk rules & fingerprint invalidation
│   ├── compliance-alerts-panel.tsx# Compliance alerts review panel
│   ├── agent.ts                   # createAgent + WebMCP registerTools setup
│   ├── sample-docs.ts             # Image resizing & file preparation for OCR
│   └── components/
│       ├── ai-elements/           # Conversation, Message, PromptInput, Tool, Attachments, CodeBlock
│       └── ui/                    # COSS UI / Base UI primitives (Button, Alert, Toast, Tooltip, etc.)
├── docs/screenshots/              # Application screenshots
└── vercel.json                    # Vercel Function duration config
```

---

## Deploying to Vercel

1. Connect the repository to Vercel (framework preset: **Vite**).
2. Add the environment variables in Project Settings:
   - `OPENAI_API_KEY` (encrypted)
   - `OPENAI_MODEL` (optional, defaults to `gpt-6-luna`)
3. Deploy — static assets are served from `dist/` and `POST /api/chat` runs via [api/chat.ts](api/chat.ts).
