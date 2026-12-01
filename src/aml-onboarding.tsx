import { useEffect, useMemo, useState } from "react"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { DateInput } from "@ui-sdk/react/date-input"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
} from "@ui-sdk/react/file-input"
import { Input } from "@ui-sdk/react/input"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import { Textarea } from "@ui-sdk/react/textarea"
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  EllipsisIcon,
  FileTextIcon,
  ScanLineIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UploadCloudIcon,
  XIcon,
} from "lucide-react"
import {
  deriveComplianceAlerts,
  isPastDate,
  type ComplianceAlert,
  type ComplianceAlertId,
} from "./compliance-alerts"
import {
  ComplianceAlertsPanel,
  type AckRecord,
} from "./compliance-alerts-panel"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "./components/ui/alert"
import { Badge } from "./components/ui/badge"
import { Button as CossButton, buttonVariants } from "./components/ui/button"
import { Card } from "./components/ui/card"
import { Frame, FramePanel } from "./components/ui/frame"
import { toastManager } from "./components/ui/toast"
import { cn } from "./lib/utils"

export type OnboardingType = "individual" | "company-trust" | "sole-trader"
export type DocumentType = "passport" | "driver-licence" | "national-id" | "birth-certificate"
export type ProofOfAddressType =
  | "utility-bill"
  | "bank-statement"
  | "government-letter"
  | "tenancy-agreement"
  | "not-provided"
export type SourceOfFunds =
  | "employment-salary"
  | "business-revenue"
  | "investment-returns"
  | "property-sale"
  | "inheritance-trust"
  | "other"
export type RiskRating = "low" | "medium" | "high"

export interface OnboardingDraft {
  onboardingType: OnboardingType
  fullName: string
  dateOfBirth: string | null
  nationality: string | null
  email: string
  documentType: DocumentType | null
  documentNumber: string
  issuingCountry: string | null
  documentExpiryDate: string | null
  residentialAddress: string
  cityAndPostcode: string
  proofOfAddressType: ProofOfAddressType | null
  sourceOfFunds: SourceOfFunds | null
  riskRating: RiskRating | null
  pepFlag: boolean
  reviewNotes: string
  verifiedIdentity: boolean
  verifiedAddress: boolean
}

export interface SubmittedCase {
  id: string
  reference: string
  fullName: string
  onboardingType: OnboardingType
  documentSummary: string
  riskRating: RiskRating
  pepFlag: boolean
  status: "Cleared" | "Pending Enhanced CDD" | "Docs Requested"
  submittedAt: string
  agentFilledCount: number
  acknowledgedAlertsCount: number
}

const ONBOARDING_TYPES: { value: OnboardingType; label: string; detail: string }[] = [
  { value: "individual", label: "Individual", detail: "Standard natural person CDD" },
  { value: "company-trust", label: "Company or Trust", detail: "Entity & UBO structure" },
  { value: "sole-trader", label: "Sole Trader", detail: "Individual trading entity" },
]

const COUNTRIES = [
  { value: "NZ", label: "New Zealand" },
  { value: "AU", label: "Australia" },
  { value: "GB", label: "United Kingdom" },
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "SG", label: "Singapore" },
  { value: "IE", label: "Ireland" },
  { value: "ZA", label: "South Africa" },
  { value: "OTHER", label: "Other" },
]

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: "passport", label: "Passport" },
  { value: "driver-licence", label: "Driver Licence" },
  { value: "national-id", label: "National ID Card" },
  { value: "birth-certificate", label: "Birth Certificate" },
]

const POA_TYPES: { value: ProofOfAddressType; label: string }[] = [
  { value: "utility-bill", label: "Utility Bill" },
  { value: "bank-statement", label: "Bank Statement" },
  { value: "government-letter", label: "Government Letter" },
  { value: "tenancy-agreement", label: "Tenancy Agreement" },
  { value: "not-provided", label: "Not Provided" },
]

const SOURCE_OF_FUNDS: { value: SourceOfFunds; label: string }[] = [
  { value: "employment-salary", label: "Employment Salary" },
  { value: "business-revenue", label: "Business Revenue" },
  { value: "investment-returns", label: "Investment Returns" },
  { value: "property-sale", label: "Property Sale" },
  { value: "inheritance-trust", label: "Inheritance or Trust" },
  { value: "other", label: "Other" },
]

const RISK_RATINGS: { value: RiskRating; label: string }[] = [
  { value: "low", label: "Low — Standard CDD" },
  { value: "medium", label: "Medium — Standard CDD" },
  { value: "high", label: "High — Enhanced CDD" },
]

const INITIAL_DRAFT: OnboardingDraft = {
  onboardingType: "individual",
  fullName: "",
  dateOfBirth: null,
  nationality: null,
  email: "",
  documentType: null,
  documentNumber: "",
  issuingCountry: null,
  documentExpiryDate: null,
  residentialAddress: "",
  cityAndPostcode: "",
  proofOfAddressType: null,
  sourceOfFunds: null,
  riskRating: "low",
  pepFlag: false,
  reviewNotes: "",
  verifiedIdentity: false,
  verifiedAddress: false,
}

const INITIAL_CASES: SubmittedCase[] = [
  {
    id: "case-1",
    reference: "CDD-2026-0839",
    fullName: "Hemi Rawiri Ngata",
    onboardingType: "individual",
    documentSummary: "NZ Passport · LA9023114",
    riskRating: "low",
    pepFlag: false,
    status: "Cleared",
    submittedAt: "Today, 09:42",
    agentFilledCount: 11,
    acknowledgedAlertsCount: 1,
  },
  {
    id: "case-2",
    reference: "CDD-2026-0841",
    fullName: "Eleanor Maeve Gallagher",
    onboardingType: "company-trust",
    documentSummary: "UK Passport · 548290112",
    riskRating: "high",
    pepFlag: true,
    status: "Pending Enhanced CDD",
    submittedAt: "Today, 13:18",
    agentFilledCount: 12,
    acknowledgedAlertsCount: 4,
  },
]

const PRIMARY_BTN = buttonVariants({ variant: "default", size: "lg" })
const SECONDARY_BTN = buttonVariants({ variant: "outline", size: "default" })
const GHOST_BTN = buttonVariants({ variant: "ghost", size: "default" })

type FieldSource = "agent" | "reviewer"

export interface AlertsBridgeState {
  alerts: ComplianceAlert[]
  unacknowledgedCount: number
  getAck: (alert: ComplianceAlert) => AckRecord | null
  onAckChange: (
    alert: ComplianceAlert,
    checked: boolean,
    details: { source: string; cancel: () => void }
  ) => void
}

function DocumentThumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!file.type.startsWith("image/") || typeof URL.createObjectURL !== "function") {
      setUrl(null)
      return
    }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => {
      if (typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(next)
    }
  }, [file])

  if (!url) {
    return (
      <div
        className="grid h-9 w-13 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground"
        aria-hidden="true"
      >
        <FileTextIcon className="size-4.5" />
      </div>
    )
  }

  return (
    <img
      className="h-9 w-13 shrink-0 rounded-md border object-cover"
      src={url}
      alt=""
    />
  )
}

function SourceBadge({ source }: { source?: FieldSource }) {
  if (!source) return null
  return (
    <Badge
      variant={source === "agent" ? "info" : "success"}
      size="sm"
      className="animate-card-in font-mono uppercase tracking-wider"
    >
      {source === "agent" ? "Auto-extracted" : "Verified"}
    </Badge>
  )
}

export interface AmlOnboardingProps {
  files: File[]
  onFilesChange: (files: File[]) => void
  onScanDocuments: (files: File[]) => Promise<void> | void
  isScanning: boolean
  onLog: (entry: string) => void
  renderAlertsInSidebar?: boolean
  onAlertsBridgeChange?: (state: AlertsBridgeState) => void
  onOpenAlertsSidebar?: () => void
}

function AmlOnboarding({
  files,
  onFilesChange,
  onScanDocuments,
  isScanning,
  onLog,
  renderAlertsInSidebar = false,
  onAlertsBridgeChange,
  onOpenAlertsSidebar,
}: AmlOnboardingProps) {
  const [tab, setTab] = useState<string>("onboarding")
  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL_DRAFT)
  const [sources, setSources] = useState<Partial<Record<keyof OnboardingDraft, FieldSource>>>({})
  const [ackMap, setAckMap] = useState<Partial<Record<ComplianceAlertId, AckRecord>>>({})
  const [cases, setCases] = useState<SubmittedCase[]>(INITIAL_CASES)
  const [fileError, setFileError] = useState<string | null>(null)
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [caseCounter, setCaseCounter] = useState(842)

  const caseReference = `CDD-2026-0${caseCounter}`

  function updateField<K extends keyof OnboardingDraft>(
    key: K,
    value: OnboardingDraft[K],
    source: string
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
    const tag: FieldSource = source === "agent" ? "agent" : "reviewer"
    setSources((current) => ({ ...current, [key]: tag }))
    onLog(`${String(key)} → ${JSON.stringify(value)} (by ${source})`)
  }

  const expiryInvalid = isPastDate(draft.documentExpiryDate)

  const agentFilledCount = useMemo(
    () => Object.values(sources).filter((value) => value === "agent").length,
    [sources]
  )

  const activeAlerts = useMemo(
    () => deriveComplianceAlerts(draft, agentFilledCount),
    [draft, agentFilledCount]
  )

  function getAck(alert: ComplianceAlert): AckRecord | null {
    const record = ackMap[alert.id]
    if (!record || record.fingerprint !== alert.fingerprint) return null
    return record
  }

  const unacknowledgedAlerts = useMemo(
    () => activeAlerts.filter((alert) => !getAck(alert)),
    [activeAlerts, ackMap]
  )

  const acknowledgedCount = activeAlerts.length - unacknowledgedAlerts.length

  useEffect(() => {
    onAlertsBridgeChange?.({
      alerts: activeAlerts,
      unacknowledgedCount: unacknowledgedAlerts.length,
      getAck,
      onAckChange: handleAlertAckChange,
    })
  }, [activeAlerts, unacknowledgedAlerts.length, ackMap, onAlertsBridgeChange])

  function handleAlertAckChange(
    alert: ComplianceAlert,
    checked: boolean,
    details: { source: string; cancel: () => void }
  ) {
    // Agents can inspect alerts in snapshot(), but only a human compliance officer may acknowledge them.
    if (details.source === "agent") {
      details.cancel()
      onLog(`blocked agent attempt to acknowledge alert: ${alert.title}`)
      toastManager.add({
        title: "Human acknowledgement required",
        description: "Compliance alerts must be reviewed and acknowledged by a person.",
        type: "error",
      })
      return
    }

    if (checked) {
      const at = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
      setAckMap((current) => ({
        ...current,
        [alert.id]: { fingerprint: alert.fingerprint, at },
      }))
      onLog(`acknowledged alert "${alert.title}" (by ${details.source})`)
    } else {
      setAckMap((current) => {
        const next = { ...current }
        delete next[alert.id]
        return next
      })
      onLog(`cleared acknowledgement for "${alert.title}" (by ${details.source})`)
    }
  }

  const readiness = useMemo(() => {
    const checks = [
      draft.fullName.trim().length > 0,
      Boolean(draft.dateOfBirth),
      Boolean(draft.nationality),
      Boolean(draft.documentType),
      draft.documentNumber.trim().length > 0,
      Boolean(draft.issuingCountry),
      Boolean(draft.documentExpiryDate) && !expiryInvalid,
      draft.residentialAddress.trim().length > 0,
      Boolean(draft.riskRating),
      draft.verifiedIdentity,
      draft.verifiedAddress,
      ...activeAlerts.map((alert) => Boolean(getAck(alert))),
    ]
    const completed = checks.filter(Boolean).length
    return Math.round((completed / checks.length) * 100)
  }, [draft, expiryInvalid, activeAlerts, ackMap])

  const missingRequired = useMemo(() => {
    const missing: string[] = []
    if (!draft.fullName.trim()) missing.push("Full legal name")
    if (!draft.dateOfBirth) missing.push("Date of birth")
    if (!draft.documentType) missing.push("Identity document type")
    if (!draft.documentNumber.trim()) missing.push("Document number")
    if (!draft.residentialAddress.trim()) missing.push("Residential address")
    if (!draft.verifiedIdentity) missing.push("Identity verification sign-off")
    if (!draft.verifiedAddress) missing.push("Address & expiry sign-off")
    if (unacknowledgedAlerts.length > 0) {
      missing.push(
        `${unacknowledgedAlerts.length} unacknowledged compliance alert${unacknowledgedAlerts.length === 1 ? "" : "s"}`
      )
    }
    return missing
  }, [draft, unacknowledgedAlerts])

  async function handleScanClick() {
    if (files.length === 0) {
      setFileError("Upload at least one identity or address document to extract details.")
      return
    }
    setFileError(null)
    onLog(`started document extraction (${files.length} document${files.length === 1 ? "" : "s"})`)
    await onScanDocuments(files)
  }

  function handleResetDraft() {
    setDraft(INITIAL_DRAFT)
    setSources({})
    setAckMap({})
    setSubmitAttempted(false)
    setFileError(null)
    onFilesChange([])
    onLog("onboarding draft reset")
    toastManager.add({
      title: "Draft cleared",
      description: "Ready for a new AML onboarding case.",
      type: "info",
    })
  }

  function handleConfirmSubmission() {
    setSubmitAttempted(true)
    if (!draft.fullName.trim() || !draft.documentNumber.trim()) {
      toastManager.add({
        title: "Incomplete onboarding record",
        description: "Full legal name and document number are required before submission.",
        type: "error",
      })
      onLog("submission blocked: missing required identity fields")
      return
    }
    if (unacknowledgedAlerts.length > 0) {
      toastManager.add({
        title: "Unacknowledged compliance alerts",
        description: `Acknowledge all ${unacknowledgedAlerts.length} active compliance alert${unacknowledgedAlerts.length === 1 ? "" : "s"} before submitting.`,
        type: "error",
      })
      onLog(
        `submission blocked: ${unacknowledgedAlerts.length} unacknowledged compliance alert${unacknowledgedAlerts.length === 1 ? "" : "s"}`
      )
      return
    }

    const docLabel =
      DOCUMENT_TYPES.find((item) => item.value === draft.documentType)?.label ?? "ID Document"
    const risk = draft.riskRating ?? "medium"
    const needsEdd = risk === "high" || draft.pepFlag || expiryInvalid

    const submitted: SubmittedCase = {
      id: `case-${Date.now()}`,
      reference: caseReference,
      fullName: draft.fullName.trim(),
      onboardingType: draft.onboardingType,
      documentSummary: `${docLabel} · ${draft.documentNumber.trim()}`,
      riskRating: risk,
      pepFlag: draft.pepFlag,
      status: needsEdd ? "Pending Enhanced CDD" : "Cleared",
      submittedAt: "Just now",
      agentFilledCount,
      acknowledgedAlertsCount: activeAlerts.length,
    }

    setCases((current) => [submitted, ...current])
    setCaseCounter((current) => current + 1)
    setDraft(INITIAL_DRAFT)
    setSources({})
    setAckMap({})
    setSubmitAttempted(false)
    onFilesChange([])
    setTab("cases")
    onLog(
      `case submitted: ${submitted.reference} (${submitted.fullName}, ${submitted.acknowledgedAlertsCount} alerts acknowledged)`
    )
    toastManager.add({
      title: `Submitted ${submitted.reference}`,
      description: `${submitted.fullName} queued as ${submitted.status}.`,
      type: "success",
    })
  }

  function handleCaseAction(caseItem: SubmittedCase, action: string) {
    if (action === "clear") {
      setCases((current) =>
        current.map((item) =>
          item.id === caseItem.id ? { ...item, status: "Cleared" } : item
        )
      )
      onLog(`marked ${caseItem.reference} CDD cleared`)
      toastManager.add({
        title: "CDD status updated",
        description: `${caseItem.fullName} marked as Cleared.`,
        type: "success",
      })
    } else if (action === "escalate") {
      setCases((current) =>
        current.map((item) =>
          item.id === caseItem.id
            ? { ...item, riskRating: "high", status: "Pending Enhanced CDD" }
            : item
        )
      )
      onLog(`escalated ${caseItem.reference} to Enhanced CDD`)
      toastManager.add({
        title: "Escalated to Enhanced CDD",
        description: `${caseItem.fullName} requires senior compliance sign-off.`,
        type: "warning",
      })
    } else if (action === "request-docs") {
      setCases((current) =>
        current.map((item) =>
          item.id === caseItem.id ? { ...item, status: "Docs Requested" } : item
        )
      )
      onLog(`requested additional documents for ${caseItem.reference}`)
      toastManager.add({
        title: "Additional documents requested",
        description: `Outbound client upload link prepared for ${caseItem.fullName}.`,
        type: "info",
      })
    }
  }

  return (
    <Card className="p-6.5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="mb-1 inline-block font-mono text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Case {caseReference}
          </span>
          <h1 className="m-0 text-2xl font-semibold text-foreground">
            AML Document OCR &amp; Onboarding
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unacknowledgedAlerts.length > 0 &&
            (renderAlertsInSidebar && onOpenAlertsSidebar ? (
              <CossButton
                variant="destructive-outline"
                size="xs"
                onClick={onOpenAlertsSidebar}
              >
                <ShieldAlertIcon aria-hidden="true" />
                {unacknowledgedAlerts.length} alert
                {unacknowledgedAlerts.length === 1 ? "" : "s"} to acknowledge
              </CossButton>
            ) : (
              <Badge variant="error">
                <ShieldAlertIcon aria-hidden="true" />
                {unacknowledgedAlerts.length} alert
                {unacknowledgedAlerts.length === 1 ? "" : "s"} to acknowledge
              </Badge>
            ))}
          {agentFilledCount > 0 && (
            <Badge variant="info" className="animate-card-in">
              <SparklesIcon aria-hidden="true" />
              {agentFilledCount} fields extracted
            </Badge>
          )}
          <Badge
            variant={
              readiness === 100 && unacknowledgedAlerts.length === 0 ? "success" : "outline"
            }
          >
            {readiness === 100 && unacknowledgedAlerts.length === 0
              ? "Ready for submission"
              : "Pending compliance check"}
          </Badge>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(next) => next && setTab(next)}>
        <TabsList aria-label="Onboarding workspace">
          <TabsTab value="onboarding">New Onboarding</TabsTab>
          <TabsTab value="cases">Submitted Cases</TabsTab>
        </TabsList>

        <TabsPanel value="onboarding" className="pt-5.5">
          <div className="flex flex-col gap-6">
            <Frame>
              <FramePanel
                className={cn(
                  "relative flex flex-col gap-4 overflow-hidden",
                  isScanning && "scanner-scanning"
                )}
              >
                <div>
                  <h2 className="m-0 mb-1 text-base font-semibold text-foreground">
                    1. Upload Identity &amp; Address Documents
                  </h2>
                  <p className="m-0 text-sm leading-relaxed text-muted-foreground">
                    Upload passports, driver licences, or proof of address documents. Document
                    details are automatically extracted into the verification form below.
                  </p>
                </div>

                <Field invalid={fileError ? true : undefined}>
                  <FieldLabel>Scanned documents</FieldLabel>
                  <FileInput
                    multiple
                    maxFiles={4}
                    maxSize={12_000_000}
                    accept={["image/*", ".pdf", ".txt"]}
                    value={files}
                    onValueChange={(next, details) => {
                      onFilesChange(next)
                      setFileError(null)
                      onLog(
                        `documents → ${next.length} file${next.length === 1 ? "" : "s"} (${details.reason})`
                      )
                    }}
                    onReject={(rejected) => {
                      const first = rejected[0]
                      setFileError(
                        `Could not attach ${first.file.name}: ${first.reasons.join(", ")}.`
                      )
                    }}
                  >
                    <FileInputDropzone className="flex w-full max-w-none flex-row flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-input bg-muted/32 px-4.5 py-4 text-left transition-colors data-dragging:border-info data-dragging:bg-info/4 data-drag-reject:border-destructive data-drag-reject:bg-destructive/4">
                      <div
                        className="grid size-10 shrink-0 place-items-center rounded-lg border bg-card text-foreground shadow-xs/5"
                        aria-hidden="true"
                      >
                        <UploadCloudIcon className="size-5 opacity-80" />
                      </div>
                      <div className="flex min-w-48 flex-1 flex-col gap-0.5">
                        <strong className="text-sm font-medium text-foreground">
                          Drop or paste KYC documents here
                        </strong>
                        <span className="text-xs text-muted-foreground">
                          PNG, JPG, WebP, PDF or text · up to 4 documents (12 MB each)
                        </span>
                      </div>
                      <FileInputTrigger className={SECONDARY_BTN}>
                        Browse documents
                      </FileInputTrigger>
                    </FileInputDropzone>

                    {files.length > 0 && (
                      <FileInputList
                        aria-label="Uploaded scans"
                        className="mt-3 grid w-full max-w-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2.5"
                      >
                        <FileInputItem className="animate-card-in flex items-center gap-2.5 rounded-xl border bg-card px-2.5 py-2 shadow-xs/5 transition-colors hover:bg-accent/40">
                          {({ file }) => (
                            <>
                              <DocumentThumbnail file={file} />
                              <div className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-[13px] font-medium text-foreground">
                                  {file.name}
                                </span>
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {formatFileSize(file.size)}
                                </span>
                              </div>
                              <FileInputItemRemove className="grid size-7 place-items-center rounded-md p-0">
                                <XIcon className="size-4" aria-hidden="true" />
                              </FileInputItemRemove>
                            </>
                          )}
                        </FileInputItem>
                      </FileInputList>
                    )}
                  </FileInput>
                  {fileError && <FieldError match>{fileError}</FieldError>}
                </Field>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Button
                    data-variant="solid"
                    className={PRIMARY_BTN}
                    disabled={isScanning}
                    onClick={handleScanClick}
                    pendingAnnouncement="Extracting document details"
                  >
                    <ScanLineIcon className="size-4" aria-hidden="true" />
                    {isScanning ? "Extracting document details…" : "Extract document details"}
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Extracted fields require compliance officer review prior to submission.
                  </span>
                </div>
              </FramePanel>
            </Frame>

            <Frame>
              <FramePanel className="px-4 py-3.5">
                <Progress value={readiness} className="flex w-full min-w-0 flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <ProgressLabel className="text-xs font-medium text-foreground">
                      Onboarding readiness
                    </ProgressLabel>
                    <ProgressValue className="font-mono text-xs font-medium text-muted-foreground" />
                  </div>
                  <ProgressTrack className="h-2 rounded-full bg-muted">
                    <ProgressIndicator className="rounded-full bg-primary in-data-complete:bg-success" />
                  </ProgressTrack>
                </Progress>
              </FramePanel>
            </Frame>

            {activeAlerts.length > 0 &&
              (renderAlertsInSidebar ? (
                <Alert variant={unacknowledgedAlerts.length === 0 ? "success" : "warning"}>
                  {unacknowledgedAlerts.length === 0 ? (
                    <CheckCircle2Icon aria-hidden="true" />
                  ) : (
                    <ShieldAlertIcon aria-hidden="true" />
                  )}
                  <AlertTitle>
                    {unacknowledgedAlerts.length === 0
                      ? "Compliance alerts cleared"
                      : `${unacknowledgedAlerts.length} of ${activeAlerts.length} compliance alerts require acknowledgement`}
                  </AlertTitle>
                  <AlertDescription>
                    {unacknowledgedAlerts.length === 0
                      ? `All ${activeAlerts.length} compliance alerts have been reviewed and acknowledged.`
                      : "Review and acknowledge each flagged item in the Alerts sidebar before submitting."}
                  </AlertDescription>
                  {onOpenAlertsSidebar && (
                    <AlertAction>
                      <CossButton
                        variant="outline"
                        size="xs"
                        onClick={onOpenAlertsSidebar}
                      >
                        <span>Review alerts</span>
                        <ArrowRightIcon aria-hidden="true" />
                      </CossButton>
                    </AlertAction>
                  )}
                </Alert>
              ) : (
                <ComplianceAlertsPanel
                  alerts={activeAlerts}
                  getAck={getAck}
                  onAckChange={handleAlertAckChange}
                />
              ))}

            <form
              className="flex flex-col gap-6"
              onSubmit={(event) => {
                event.preventDefault()
              }}
            >
              <div className="border-t pt-5">
                <h2 className="m-0 mb-3.5 text-base font-semibold text-foreground">
                  2. Entity &amp; Personal Identity
                </h2>

                <div className="flex flex-col gap-4">
                  <Field>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel>Onboarding type</FieldLabel>
                      <SourceBadge source={sources.onboardingType} />
                    </div>
                    <RadioGroup
                      name="onboardingType"
                      value={draft.onboardingType}
                      onValueChange={(next, details) => {
                        if (next) {
                          updateField("onboardingType", next as OnboardingType, details.source)
                        }
                      }}
                      className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                    >
                      {ONBOARDING_TYPES.map((option) => (
                        <Field
                          className="flex cursor-pointer flex-row items-start gap-2.5 rounded-xl border border-input bg-card px-3.5 py-3 shadow-xs/5 transition-colors hover:bg-accent/40 has-data-checked:border-primary has-data-checked:bg-accent/60"
                          key={option.value}
                        >
                          <Radio value={option.value}>
                            <RadioIndicator />
                          </Radio>
                          <div className="flex flex-col gap-0.5">
                            <FieldLabel className="cursor-pointer text-sm font-medium text-foreground">
                              {option.label}
                            </FieldLabel>
                            <FieldDescription className="m-0 text-xs text-muted-foreground">
                              {option.detail}
                            </FieldDescription>
                          </div>
                        </Field>
                      ))}
                    </RadioGroup>
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      name="fullName"
                      invalid={submitAttempted && !draft.fullName.trim() ? true : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Full legal name</FieldLabel>
                        <SourceBadge source={sources.fullName} />
                      </div>
                      <Input
                        required
                        placeholder="e.g. Aroha Mereana Patel"
                        value={draft.fullName}
                        onValueChange={(value, details) =>
                          updateField("fullName", value, details.source)
                        }
                      />
                      <FieldError match="valueMissing">
                        Enter the individual&apos;s full legal name as printed on ID.
                      </FieldError>
                    </Field>

                    <Field name="dateOfBirth">
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Date of birth</FieldLabel>
                        <SourceBadge source={sources.dateOfBirth} />
                      </div>
                      <DateInput
                        value={draft.dateOfBirth}
                        onValueChange={(value, details) =>
                          updateField("dateOfBirth", value, details.source)
                        }
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Nationality</FieldLabel>
                        <SourceBadge source={sources.nationality} />
                      </div>
                      <Select
                        name="nationality"
                        placeholder="Select nationality"
                        items={COUNTRIES}
                        value={draft.nationality}
                        onValueChange={(value, details) =>
                          updateField("nationality", value, details.source)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <ChevronDownIcon className="size-4" aria-hidden="true" />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.value} value={country.value}>
                              {country.label}
                              <SelectItemIndicator>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                              </SelectItemIndicator>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field name="email">
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Client email</FieldLabel>
                        <SourceBadge source={sources.email} />
                      </div>
                      <Input
                        type="email"
                        placeholder="client@company.co.nz"
                        value={draft.email}
                        onValueChange={(value, details) =>
                          updateField("email", value, details.source)
                        }
                      />
                    </Field>
                  </div>
                </div>
              </div>

              <div className="border-t pt-5">
                <h2 className="m-0 mb-3.5 text-base font-semibold text-foreground">
                  3. Identity Document &amp; Proof of Address
                </h2>

                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Identity document type</FieldLabel>
                        <SourceBadge source={sources.documentType} />
                      </div>
                      <Select
                        name="documentType"
                        placeholder="Select ID type"
                        items={DOCUMENT_TYPES}
                        value={draft.documentType}
                        onValueChange={(value, details) =>
                          updateField(
                            "documentType",
                            value as DocumentType | null,
                            details.source
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <ChevronDownIcon className="size-4" aria-hidden="true" />
                        </SelectTrigger>
                        <SelectContent>
                          {DOCUMENT_TYPES.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                              <SelectItemIndicator>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                              </SelectItemIndicator>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field
                      name="documentNumber"
                      invalid={
                        submitAttempted && !draft.documentNumber.trim() ? true : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Document number</FieldLabel>
                        <SourceBadge source={sources.documentNumber} />
                      </div>
                      <Input
                        required
                        placeholder="e.g. LP4829104"
                        value={draft.documentNumber}
                        onValueChange={(value, details) =>
                          updateField("documentNumber", value, details.source)
                        }
                      />
                      <FieldError match="valueMissing">
                        Enter the official identity document number.
                      </FieldError>
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Issuing country</FieldLabel>
                        <SourceBadge source={sources.issuingCountry} />
                      </div>
                      <Select
                        name="issuingCountry"
                        placeholder="Select issuing country"
                        items={COUNTRIES}
                        value={draft.issuingCountry}
                        onValueChange={(value, details) =>
                          updateField("issuingCountry", value, details.source)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <ChevronDownIcon className="size-4" aria-hidden="true" />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.value} value={country.value}>
                              {country.label}
                              <SelectItemIndicator>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                              </SelectItemIndicator>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field name="documentExpiryDate" invalid={expiryInvalid ? true : undefined}>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Document expiry date</FieldLabel>
                        <SourceBadge source={sources.documentExpiryDate} />
                      </div>
                      <DateInput
                        value={draft.documentExpiryDate}
                        onValueChange={(value, details) =>
                          updateField("documentExpiryDate", value, details.source)
                        }
                      />
                      {expiryInvalid && (
                        <FieldError match>
                          Document appears expired — request updated ID or escalate to Enhanced CDD.
                        </FieldError>
                      )}
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field name="residentialAddress">
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Residential address</FieldLabel>
                        <SourceBadge source={sources.residentialAddress} />
                      </div>
                      <Input
                        placeholder="Street number, street name, suburb"
                        value={draft.residentialAddress}
                        onValueChange={(value, details) =>
                          updateField("residentialAddress", value, details.source)
                        }
                      />
                    </Field>

                    <Field name="cityAndPostcode">
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>City and postcode</FieldLabel>
                        <SourceBadge source={sources.cityAndPostcode} />
                      </div>
                      <Input
                        placeholder="e.g. Auckland 1011"
                        value={draft.cityAndPostcode}
                        onValueChange={(value, details) =>
                          updateField("cityAndPostcode", value, details.source)
                        }
                      />
                    </Field>
                  </div>

                  <Field>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel>Proof of address type</FieldLabel>
                      <SourceBadge source={sources.proofOfAddressType} />
                    </div>
                    <Select
                      name="proofOfAddressType"
                      placeholder="Select proof of address"
                      items={POA_TYPES}
                      value={draft.proofOfAddressType}
                      onValueChange={(value, details) =>
                        updateField(
                          "proofOfAddressType",
                          value as ProofOfAddressType | null,
                          details.source
                        )
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                        <ChevronDownIcon className="size-4" aria-hidden="true" />
                      </SelectTrigger>
                      <SelectContent>
                        {POA_TYPES.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                            <SelectItemIndicator>
                              <CheckIcon className="size-3.5" aria-hidden="true" />
                            </SelectItemIndicator>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </div>

              <div className="border-t pt-5">
                <h2 className="m-0 mb-3.5 text-base font-semibold text-foreground">
                  4. AML Risk Assessment &amp; Compliance Review
                </h2>

                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>Source of funds</FieldLabel>
                        <SourceBadge source={sources.sourceOfFunds} />
                      </div>
                      <Select
                        name="sourceOfFunds"
                        placeholder="Select source of funds"
                        items={SOURCE_OF_FUNDS}
                        value={draft.sourceOfFunds}
                        onValueChange={(value, details) =>
                          updateField(
                            "sourceOfFunds",
                            value as SourceOfFunds | null,
                            details.source
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <ChevronDownIcon className="size-4" aria-hidden="true" />
                        </SelectTrigger>
                        <SelectContent>
                          {SOURCE_OF_FUNDS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                              <SelectItemIndicator>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                              </SelectItemIndicator>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>AML risk rating</FieldLabel>
                        <SourceBadge source={sources.riskRating} />
                      </div>
                      <Select
                        name="riskRating"
                        placeholder="Select risk rating"
                        items={RISK_RATINGS}
                        value={draft.riskRating}
                        onValueChange={(value, details) =>
                          updateField("riskRating", value as RiskRating | null, details.source)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <ChevronDownIcon className="size-4" aria-hidden="true" />
                        </SelectTrigger>
                        <SelectContent>
                          {RISK_RATINGS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                              <SelectItemIndicator>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                              </SelectItemIndicator>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  <Field className="flex-row items-center justify-between gap-4 rounded-xl border bg-muted/40 px-4 py-3.5">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>PEP or sanctions flag</FieldLabel>
                        <SourceBadge source={sources.pepFlag} />
                      </div>
                      <FieldDescription className="m-0 text-xs text-muted-foreground">
                        Enable if Politically Exposed Person (PEP), adverse media, or sanctions
                        screening hit requires Enhanced CDD.
                      </FieldDescription>
                    </div>
                    <Switch
                      name="pepFlag"
                      checked={draft.pepFlag}
                      onCheckedChange={(checked, details) =>
                        updateField("pepFlag", checked, details.source)
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>

                  <Field name="reviewNotes">
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel>Compliance review notes</FieldLabel>
                      <SourceBadge source={sources.reviewNotes} />
                    </div>
                    <Textarea
                      autoResize
                      rows={3}
                      placeholder="OCR extraction summary, verification discrepancies, or CDD rationale…"
                      value={draft.reviewNotes}
                      onValueChange={(value, details) =>
                        updateField("reviewNotes", value, details.source)
                      }
                    />
                  </Field>
                </div>
              </div>

              <Frame>
                <FramePanel className="flex flex-col gap-4">
                  <div className="flex items-start gap-2.5 text-foreground">
                    <ShieldCheckIcon className="mt-0.5 size-4.5 shrink-0 opacity-80" aria-hidden="true" />
                    <div>
                      <h3 className="m-0 mb-0.5 text-sm font-semibold text-foreground">
                        Compliance Officer Pre-Submission Check
                      </h3>
                      <p className="m-0 text-sm leading-relaxed text-muted-foreground">
                        Verify OCR-populated fields against the original scanned document before
                        submitting the case.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Field className="flex-row items-center gap-2.5">
                      <Checkbox
                        name="verifiedIdentity"
                        checked={draft.verifiedIdentity}
                        onCheckedChange={(next, details) => {
                          if (details.source === "agent") {
                            details.cancel()
                            onLog("blocked agent attempt to check identity verification sign-off")
                            toastManager.add({
                              title: "Human sign-off required",
                              description: "Reviewer verification checks must be ticked by a person.",
                              type: "error",
                            })
                            return
                          }
                          updateField("verifiedIdentity", next === true, details.source)
                        }}
                      >
                        <CheckboxIndicator>
                          <CheckIcon className="size-3.5" aria-hidden="true" />
                        </CheckboxIndicator>
                      </Checkbox>
                      <FieldLabel className="cursor-pointer font-medium text-foreground">
                        Confirm identity matches scanned document
                      </FieldLabel>
                    </Field>

                    <Field className="flex-row items-center gap-2.5">
                      <Checkbox
                        name="verifiedAddress"
                        checked={draft.verifiedAddress}
                        onCheckedChange={(next, details) => {
                          if (details.source === "agent") {
                            details.cancel()
                            onLog("blocked agent attempt to check address verification sign-off")
                            toastManager.add({
                              title: "Human sign-off required",
                              description: "Reviewer verification checks must be ticked by a person.",
                              type: "error",
                            })
                            return
                          }
                          updateField("verifiedAddress", next === true, details.source)
                        }}
                      >
                        <CheckboxIndicator>
                          <CheckIcon className="size-3.5" aria-hidden="true" />
                        </CheckboxIndicator>
                      </Checkbox>
                      <FieldLabel className="cursor-pointer font-medium text-foreground">
                        Confirm address and expiry verified
                      </FieldLabel>
                    </Field>
                  </div>

                  {missingRequired.length > 0 && (
                    <Alert variant="warning" role="status">
                      <AlertTriangleIcon aria-hidden="true" />
                      <AlertTitle>Remaining before sign-off</AlertTitle>
                      <AlertDescription>{missingRequired.join(", ")}.</AlertDescription>
                    </Alert>
                  )}
                </FramePanel>
              </Frame>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button className={SECONDARY_BTN} onClick={handleResetDraft}>
                Reset draft
              </Button>

              <AlertDialog
                onOpenChange={(open, details) => {
                  if (!open && details.returnValue === "confirm") {
                    handleConfirmSubmission()
                  }
                }}
              >
                <AlertDialogTrigger data-variant="solid" className={PRIMARY_BTN}>
                  Review and submit case
                </AlertDialogTrigger>
                <AlertDialogBackdrop />
                <AlertDialogContent className="flex w-[min(30rem,calc(100vw-2rem))] max-w-120 flex-col gap-4 rounded-2xl border bg-popover p-6 text-popover-foreground shadow-lg">
                  <AlertDialogTitle>Confirm AML onboarding submission</AlertDialogTitle>
                  <AlertDialogDescription>
                    Submitting case <strong>{caseReference}</strong> for{" "}
                    <strong>{draft.fullName.trim() || "Unnamed subject"}</strong> (
                    {draft.documentNumber.trim() || "No document number"}).
                  </AlertDialogDescription>

                  <dl className="m-0 grid grid-cols-2 gap-3 rounded-xl border bg-muted/40 p-3.5">
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        Risk rating
                      </dt>
                      <dd className="m-0 mt-0.5 text-sm font-medium text-foreground">
                        {RISK_RATINGS.find((r) => r.value === draft.riskRating)?.label ?? "Unset"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        PEP / Sanctions
                      </dt>
                      <dd className="m-0 mt-0.5 text-sm font-medium text-foreground">
                        {draft.pepFlag ? "Flagged" : "Clear"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        Compliance alerts
                      </dt>
                      <dd className="m-0 mt-0.5 text-sm font-medium text-foreground">
                        {activeAlerts.length === 0
                          ? "None raised"
                          : `${acknowledgedCount} / ${activeAlerts.length} acknowledged`}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        Extracted fields
                      </dt>
                      <dd className="m-0 mt-0.5 text-sm font-medium text-foreground">
                        {agentFilledCount}
                      </dd>
                    </div>
                  </dl>

                  {unacknowledgedAlerts.length > 0 && (
                    <Alert variant="error">
                      <AlertOctagonIcon aria-hidden="true" />
                      <AlertTitle>
                        Submission blocked — {unacknowledgedAlerts.length} unacknowledged alert
                        {unacknowledgedAlerts.length === 1 ? "" : "s"}
                      </AlertTitle>
                      <AlertDescription>
                        <ul className="m-0 list-disc ps-4">
                          {unacknowledgedAlerts.map((alert) => (
                            <li key={alert.id}>{alert.title}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex justify-end gap-2">
                    <AlertDialogClose className={GHOST_BTN}>Back to editor</AlertDialogClose>
                    <AlertDialogClose
                      value="confirm"
                      data-variant="solid"
                      className={PRIMARY_BTN}
                      disabled={unacknowledgedAlerts.length > 0}
                      data-agent-confirm={`Submit AML onboarding case ${caseReference} for ${draft.fullName.trim() || "this client"}`}
                    >
                      Finalize compliance submission
                    </AlertDialogClose>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </TabsPanel>

        <TabsPanel value="cases" className="pt-5.5">
          <div className="flex flex-col gap-4">
            <p className="m-0 text-sm text-muted-foreground">
              {cases.length} compliance case{cases.length === 1 ? "" : "s"} in registry.
            </p>
            <Frame>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {cases.map((item) => (
                  <li key={item.id}>
                    <FramePanel className="px-4.5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-medium text-muted-foreground">
                              {item.reference}
                            </span>
                            <Badge
                              variant={
                                item.status === "Cleared"
                                  ? "success"
                                  : item.status === "Pending Enhanced CDD"
                                    ? "error"
                                    : "info"
                              }
                              size="sm"
                            >
                              {item.status === "Cleared" && (
                                <CheckCircle2Icon aria-hidden="true" />
                              )}
                              {item.status}
                            </Badge>
                          </div>
                          <h3 className="m-0 mt-1 mb-0.5 text-base font-semibold text-foreground">
                            {item.fullName}
                          </h3>
                          <p className="m-0 text-sm text-muted-foreground">
                            {item.documentSummary} · {item.submittedAt} · {item.agentFilledCount}{" "}
                            extracted fields · {item.acknowledgedAlertsCount} alert
                            {item.acknowledgedAlertsCount === 1 ? "" : "s"} acknowledged
                          </p>
                        </div>

                        <Menu onAction={(action) => handleCaseAction(item, action)}>
                          <MenuTrigger
                            className="grid size-8 place-items-center p-0"
                            aria-label={`Case actions for ${item.fullName}`}
                          >
                            <EllipsisIcon className="size-4" aria-hidden="true" />
                          </MenuTrigger>
                          <MenuContent align="end">
                            <MenuItem value="clear">Mark CDD cleared</MenuItem>
                            <MenuItem value="escalate">Escalate to Enhanced CDD</MenuItem>
                            <MenuItem value="request-docs">Request additional documents</MenuItem>
                          </MenuContent>
                        </Menu>
                      </div>
                    </FramePanel>
                  </li>
                ))}
              </ul>
            </Frame>
          </div>
        </TabsPanel>
      </Tabs>
    </Card>
  )
}

export { AmlOnboarding }
