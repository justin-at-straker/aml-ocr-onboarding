import type { OnboardingDraft } from "./aml-onboarding"

export type AlertSeverity = "critical" | "high" | "medium"

export type ComplianceAlertId =
  | "expired-id"
  | "pep-sanctions"
  | "high-risk-edd"
  | "doc-discrepancy"
  | "missing-poa"
  | "missing-sof"
  | "ocr-review"

export interface ComplianceAlert {
  id: ComplianceAlertId
  severity: AlertSeverity
  title: string
  detail: string
  action: string
  ackLabel: string
  fingerprint: string
}

const NEGATED_CLAUSE =
  /\b(?:no(?:\s+(?:visible|apparent|obvious|other))?|not|without)\b[^.;,\n]{0,40}\b(?:mismatch|discrepanc\w*|specimen|sample|blur\w*|unclear|illegible|tamper\w*|altered|forged|inconsistent|different name)\b/gi

const DISCREPANCY_PATTERN =
  /\b(mismatch|discrepanc|specimen|sample|blur|unclear|illegible|tamper|altered|forged|inconsistent|different name)\b/i

function hasPositiveDiscrepancy(notes: string): boolean {
  const scrubbed = notes.replace(NEGATED_CLAUSE, "")
  return DISCREPANCY_PATTERN.test(scrubbed)
}

export function isPastDate(iso: string | null): boolean {
  if (!iso) return false
  const parsed = Date.parse(`${iso}T00:00:00Z`)
  if (Number.isNaN(parsed)) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return parsed < today.getTime()
}

export function deriveComplianceAlerts(
  draft: OnboardingDraft,
  agentFilledCount: number
): ComplianceAlert[] {
  const alerts: ComplianceAlert[] = []
  const hasIdentity =
    draft.fullName.trim().length > 0 || draft.documentNumber.trim().length > 0

  if (isPastDate(draft.documentExpiryDate)) {
    alerts.push({
      id: "expired-id",
      severity: "critical",
      title: "Expired identity document",
      detail: `Document expiry date (${draft.documentExpiryDate}) is in the past. Expired ID cannot satisfy Standard CDD.`,
      action: "Request a current photo ID or escalate to Enhanced CDD before clearing.",
      ackLabel: "Acknowledge: Expired identity document",
      fingerprint: `expired:${draft.documentExpiryDate}`,
    })
  }

  if (draft.pepFlag) {
    alerts.push({
      id: "pep-sanctions",
      severity: "critical",
      title: "PEP or sanctions screening hit",
      detail:
        "Subject is flagged for Politically Exposed Person (PEP), sanctions, or adverse media screening.",
      action:
        "Initiate Enhanced CDD, verify Source of Wealth, and obtain senior management approval.",
      ackLabel: "Acknowledge: PEP or sanctions hit",
      fingerprint: "pep:true",
    })
  }

  if (draft.riskRating === "high") {
    alerts.push({
      id: "high-risk-edd",
      severity: "high",
      title: "High-risk rating requires Enhanced CDD",
      detail: "Case is rated High — Enhanced CDD. Standard verification is insufficient.",
      action: "Confirm Source of Funds / Wealth documentation and enhanced monitoring plan.",
      ackLabel: "Acknowledge: High-risk Enhanced CDD",
      fingerprint: "risk:high",
    })
  }

  if (hasPositiveDiscrepancy(draft.reviewNotes)) {
    alerts.push({
      id: "doc-discrepancy",
      severity: "high",
      title: "Document integrity or OCR discrepancy flagged",
      detail:
        "Compliance notes mention a specimen watermark, discrepancy, name mismatch, or legibility concern.",
      action: "Inspect the original scan(s) and confirm document authenticity before proceeding.",
      ackLabel: "Acknowledge: Document integrity or discrepancy",
      fingerprint: `notes:${draft.reviewNotes.slice(0, 80)}`,
    })
  }

  if (
    hasIdentity &&
    (!draft.residentialAddress.trim() ||
      !draft.proofOfAddressType ||
      draft.proofOfAddressType === "not-provided")
  ) {
    alerts.push({
      id: "missing-poa",
      severity: "medium",
      title: "Proof of residential address incomplete",
      detail:
        "Identity details are present, but a verified residential address and Proof of Address document type are missing.",
      action:
        "Confirm whether Proof of Address will be collected via the client onboarding portal prior to clearance.",
      ackLabel: "Acknowledge: Missing proof of address",
      fingerprint: `poa:${draft.proofOfAddressType ?? "none"}:${Boolean(draft.residentialAddress.trim())}`,
    })
  }

  if (hasIdentity && !draft.sourceOfFunds) {
    alerts.push({
      id: "missing-sof",
      severity: "medium",
      title: "Source of funds not yet recorded",
      detail:
        "No Source of Funds category has been selected from the scanned documents.",
      action:
        "Confirm Source of Funds directly with the client or confirm exemption under Standard CDD.",
      ackLabel: "Acknowledge: Source of funds unverified",
      fingerprint: "sof:none",
    })
  }

  if (agentFilledCount > 0) {
    alerts.push({
      id: "ocr-review",
      severity: "medium",
      title: `AI OCR populated ${agentFilledCount} field${agentFilledCount === 1 ? "" : "s"}`,
      detail:
        "Automated vision extraction can misread characters, MRZ digits, or dates on complex scans.",
      action:
        "Visually cross-check every Agent OCR badged field against the uploaded source document.",
      ackLabel: "Acknowledge: AI OCR visual cross-check",
      fingerprint: `ocr:${agentFilledCount}:${draft.fullName}:${draft.documentNumber}`,
    })
  }

  return alerts
}
