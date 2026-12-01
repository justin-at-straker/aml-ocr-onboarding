import { useCallback, useRef, useState } from "react"
import {
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  ScrollTextIcon,
  ShieldAlertIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react"
import { AmlOnboarding, type AlertsBridgeState } from "./aml-onboarding"
import { ChatPanel, type ChatPanelHandle } from "./chat-panel"
import { ComplianceAlertsPanel } from "./compliance-alerts-panel"
import { Badge } from "./components/ui/badge"
import { ShadcnButton } from "./components/ui/button"
import { Card } from "./components/ui/card"
import { toast, Toaster } from "./components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./components/ui/tooltip"
import { cn } from "./lib/utils"

type SidebarTab = "agent" | "alerts" | "audit"

const SIDEBAR_TABS: readonly SidebarTab[] = ["agent", "alerts", "audit"]

interface AuditEntry {
  id: number
  time: string
  message: string
  actor: "ocr" | "officer" | "system"
}

function classifyActor(message: string): AuditEntry["actor"] {
  if (message.includes("(by agent)") || message.includes("blocked agent")) return "ocr"
  if (
    message.includes("(by mouse)") ||
    message.includes("(by keyboard)") ||
    message.includes("(by touch)") ||
    message.includes("acknowledged alert")
  ) {
    return "officer"
  }
  return "system"
}

function App() {
  const [files, setFiles] = useState<File[]>([])
  const [isScanning, setIsScanning] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<SidebarTab>("agent")
  const [messageCount, setMessageCount] = useState(0)
  const [log, setLog] = useState<AuditEntry[]>([])
  const [alertsBridge, setAlertsBridge] = useState<AlertsBridgeState>({
    alerts: [],
    unacknowledgedCount: 0,
    getAck: () => null,
    onAckChange: () => {},
  })
  const chatRef = useRef<ChatPanelHandle>(null)
  const filesRef = useRef<File[]>(files)
  filesRef.current = files
  const nextLogId = useRef(1)

  const addLog = useCallback((message: string) => {
    const time = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
    const entry: AuditEntry = {
      id: nextLogId.current++,
      time,
      message,
      actor: classifyActor(message),
    }
    setLog((current) => [entry, ...current].slice(0, 60))
  }, [])

  const handleChatUploadFiles = useCallback(
    (incoming: File[]) => {
      if (incoming.length === 0) return
      const current = filesRef.current
      const seen = new Set(current.map((file) => `${file.name}:${file.size}`))
      const next = [...current]
      const added: File[] = []
      for (const file of incoming) {
        const key = `${file.name}:${file.size}`
        if (seen.has(key) || next.length >= 4) continue
        seen.add(key)
        next.push(file)
        added.push(file)
      }
      if (added.length === 0) return
      filesRef.current = next
      setFiles(next)
      addLog(
        `documents → +${added.length} attached via chat (${added.map((file) => file.name).join(", ")})`
      )
      toast.add({
        title:
          added.length === 1
            ? "Document attached to case"
            : `${added.length} documents attached to case`,
        description: `${added.map((file) => file.name).join(", ")} added to Scanned documents.`,
        type: "success",
      })
    },
    [addLog]
  )

  const handleScanDocuments = useCallback(async (docs: File[]) => {
    setActiveTab("agent")
    setSidebarOpen(true)
    await chatRef.current?.scanDocuments(docs)
  }, [])

  const handleOpenAlerts = useCallback(() => {
    setActiveTab("alerts")
    setSidebarOpen(true)
  }, [])

  function handleActivityTabClick(tab: SidebarTab) {
    if (sidebarOpen && activeTab === tab) {
      setSidebarOpen(false)
    } else {
      setActiveTab(tab)
      setSidebarOpen(true)
    }
  }

  const totalAlerts = alertsBridge.alerts.length
  const unackedAlerts = alertsBridge.unacknowledgedCount
  const activeTabIndex = SIDEBAR_TABS.indexOf(activeTab)

  return (
    <Toaster>
      <TooltipProvider>
        <div className="flex min-h-screen flex-col">
          <header
            className="sticky top-0 z-30 flex h-15 items-center border-b border-brand-border bg-white"
            data-agent-hidden
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-4 px-6">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/clearcdd-icon.svg"
                  alt="ClearCDD"
                  className="block size-8 shrink-0"
                />
                <div>
                  <strong className="block font-display text-base leading-tight font-bold text-brand-ink">
                    ClearCDD
                  </strong>
                  <small className="block font-mono text-[11px] uppercase tracking-[0.12em] text-brand-slate">
                    Identity &amp; Document Verification
                  </small>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="secondary" className="px-3 py-1 font-mono text-[11px]">
                  NZ · AU · UK CDD
                </Badge>
                <ShadcnButton
                  variant="outline"
                  size="sm"
                  className="text-[13px]"
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen((open) => !open)}
                >
                  {sidebarOpen ? (
                    <>
                      <PanelRightCloseIcon className="size-4" aria-hidden="true" />
                      <span>Collapse sidebar</span>
                    </>
                  ) : (
                    <>
                      <PanelRightOpenIcon className="size-4" aria-hidden="true" />
                      <span>Expand sidebar</span>
                    </>
                  )}
                </ShadcnButton>
              </div>
            </div>
          </header>

        <div
          className={cn(
            "w-full flex-1 px-6 pt-6 pb-14 pr-18 transition-[padding-right] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]",
            sidebarOpen ? "lg:pr-[30.5rem]" : "lg:pr-18"
          )}
        >
          <main className="mx-auto w-full max-w-240 min-w-0">
            <AmlOnboarding
              files={files}
              onFilesChange={setFiles}
              onScanDocuments={handleScanDocuments}
              isScanning={isScanning}
              onLog={addLog}
              renderAlertsInSidebar
              onAlertsBridgeChange={setAlertsBridge}
              onOpenAlertsSidebar={handleOpenAlerts}
            />
          </main>

          <div
            className="pointer-events-none fixed top-15 right-13 bottom-0 z-25 w-[min(26rem,calc(100vw-3.25rem))] overflow-hidden"
            aria-label="Compliance sidebar panel"
          >
            <div
              className={cn(
                "absolute inset-0 will-change-transform transition-[translate,box-shadow] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]",
                sidebarOpen
                  ? "pointer-events-auto translate-x-0 shadow-[-12px_0_32px_-20px_rgb(26_29_32/0.22)]"
                  : "pointer-events-none translate-x-full shadow-none"
              )}
              aria-hidden={!sidebarOpen}
              inert={!sidebarOpen}
            >
              <div className="flex h-full w-full flex-col overflow-hidden border-l border-brand-border bg-white text-brand-ink">
                <div
                  className="flex shrink-0 items-start justify-between gap-3 border-b border-brand-border px-5 py-4"
                  data-agent-hidden
                >
                  <div
                    key={activeTab}
                    className="animate-panel-in flex items-start gap-2.5"
                  >
                    {activeTab === "agent" && (
                      <>
                        <span
                          className={cn(
                            "mt-1.5 size-2.5 shrink-0 rounded-full transition-colors duration-200",
                            isScanning
                              ? "bg-brand-blue shadow-[0_0_0_4px_rgb(51_102_255/0.2)]"
                              : "bg-brand-green shadow-[0_0_0_4px_rgb(73_178_105/0.18)]"
                          )}
                          aria-hidden="true"
                        />
                        <div>
                          <h2 className="m-0 text-[16.5px] font-bold text-brand-ink">
                            Compliance Assistant
                          </h2>
                          <p className="m-0 mt-0.5 text-xs leading-snug text-brand-slate">
                            Document extraction &amp; CDD verification support
                          </p>
                        </div>
                      </>
                    )}

                    {activeTab === "alerts" && (
                      <>
                        <ShieldAlertIcon
                          className={cn(
                            "mt-0.5 size-4.5 shrink-0 transition-colors duration-200",
                            unackedAlerts > 0 ? "text-red-700" : "text-green-700"
                          )}
                          aria-hidden="true"
                        />
                        <div>
                          <h2 className="m-0 text-[16.5px] font-bold text-brand-ink">
                            Compliance Alerts
                          </h2>
                          <p className="m-0 mt-0.5 text-xs leading-snug text-brand-slate">
                            Officer acknowledgements required before submission
                          </p>
                        </div>
                      </>
                    )}

                    {activeTab === "audit" && (
                      <>
                        <ScrollTextIcon
                          className="mt-0.5 size-4.5 shrink-0 text-brand-blue-hover"
                          aria-hidden="true"
                        />
                        <div>
                          <h2 className="m-0 text-[16.5px] font-bold text-brand-ink">
                            Audit Trail
                          </h2>
                          <p className="m-0 mt-0.5 text-xs leading-snug text-brand-slate">
                            Chronological record of extraction &amp; officer actions
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <ShadcnButton
                    variant="secondary"
                    size="icon-sm"
                    className="text-brand-slate hover:text-brand-blue-hover"
                    aria-label="Collapse Compliance Sidebar"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <PanelRightCloseIcon className="size-4" aria-hidden="true" />
                  </ShadcnButton>
                </div>

                <div
                  className={cn(
                    "min-h-0 flex-1 flex-col px-5 py-4",
                    activeTab === "agent" ? "animate-panel-in flex" : "hidden"
                  )}
                  data-agent-hidden
                >
                  <ChatPanel
                    ref={chatRef}
                    onBusyChange={setIsScanning}
                    onActivityCountChange={setMessageCount}
                    onUploadFiles={handleChatUploadFiles}
                  />
                </div>

                {/* Keep alerts visible to ui-sdk snapshot while the human-only cancel guard blocks auto-ack. */}
                <div
                  className={cn(
                    "min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4",
                    activeTab === "alerts" ? "animate-panel-in flex" : "hidden"
                  )}
                >
                  <ComplianceAlertsPanel
                    alerts={alertsBridge.alerts}
                    getAck={alertsBridge.getAck}
                    onAckChange={alertsBridge.onAckChange}
                    compact
                  />
                </div>

                <div
                  className={cn(
                    "min-h-0 flex-1 flex-col px-5 py-4",
                    activeTab === "audit" ? "animate-panel-in flex" : "hidden"
                  )}
                  data-agent-hidden
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
                      {log.length} event{log.length === 1 ? "" : "s"} recorded
                    </span>
                    {log.length > 0 && (
                      <ShadcnButton
                        variant="secondary"
                        size="xs"
                        onClick={() => setLog([])}
                        className="gap-1 text-brand-slate hover:border-red-200 hover:bg-red-50 hover:text-red-800"
                      >
                        <Trash2Icon className="size-3" aria-hidden="true" />
                        <span>Clear log</span>
                      </ShadcnButton>
                    )}
                  </div>

                  {log.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-10 text-center">
                      <div className="grid size-11 place-items-center rounded-xl border border-brand-border bg-brand-surface text-brand-slate">
                        <ScrollTextIcon className="size-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="m-0 text-sm font-semibold text-brand-ink">
                          No audit events yet
                        </h3>
                        <p className="m-0 text-xs leading-relaxed text-brand-slate">
                          Every document upload, extracted field update, alert acknowledgement,
                          and submission is recorded here with its timestamp.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <ol className="m-0 flex min-h-0 flex-1 list-none flex-col gap-2 overflow-y-auto p-0 pr-1">
                      {log.map((entry) => (
                        <li key={entry.id}>
                          <Card className="animate-card-in gap-1 rounded-lg bg-brand-surface px-3 py-2 shadow-none">
                            <div className="flex items-center justify-between gap-2">
                              <Badge
                                variant={
                                  entry.actor === "ocr"
                                    ? "info"
                                    : entry.actor === "officer"
                                      ? "success"
                                      : "secondary"
                                }
                                className="px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                              >
                                {entry.actor === "ocr"
                                  ? "Auto-OCR"
                                  : entry.actor === "officer"
                                    ? "Officer"
                                    : "System"}
                              </Badge>
                              <span className="font-mono text-[10.5px] text-brand-slate">
                                {entry.time}
                              </span>
                            </div>
                            <p className="m-0 break-words font-mono text-[11.5px] leading-relaxed text-brand-ink">
                              {entry.message}
                            </p>
                          </Card>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            </div>
          </div>

          <nav
            aria-label="Sidebar views"
            data-agent-hidden
            className="fixed top-15 right-0 bottom-0 z-30 flex w-13 flex-col items-center justify-between border-l border-brand-border bg-white py-2.5"
          >
            <div className="relative flex w-full flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1.5 right-0 h-9 w-0.5 rounded-l bg-brand-blue transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  sidebarOpen ? "opacity-100" : "opacity-0"
                )}
                style={{ transform: `translateY(${activeTabIndex * 52}px)` }}
              />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Agent sidebar tab"
                      aria-pressed={sidebarOpen && activeTab === "agent"}
                      onClick={() => handleActivityTabClick("agent")}
                      className={cn(
                        "relative flex h-12 w-full cursor-pointer items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        sidebarOpen && activeTab === "agent"
                          ? "bg-[#eef4ff] text-brand-blue"
                          : "text-brand-slate hover:bg-brand-surface hover:text-brand-ink"
                      )}
                    />
                  }
                >
                  <SparklesIcon className="size-5" aria-hidden="true" />
                  {isScanning ? (
                    <span
                      className="absolute top-2 right-2 size-2 animate-pulse rounded-full bg-brand-blue"
                      aria-hidden="true"
                    />
                  ) : (
                    messageCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full bg-brand-blue px-1 font-mono text-[10px] font-semibold text-white">
                        {messageCount}
                      </span>
                    )
                  )}
                </TooltipTrigger>
                <TooltipContent side="left">Compliance Assistant</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Alerts sidebar tab"
                      aria-pressed={sidebarOpen && activeTab === "alerts"}
                      onClick={() => handleActivityTabClick("alerts")}
                      className={cn(
                        "relative flex h-12 w-full cursor-pointer items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        sidebarOpen && activeTab === "alerts"
                          ? "bg-[#eef4ff] text-brand-blue"
                          : "text-brand-slate hover:bg-brand-surface hover:text-brand-ink"
                      )}
                    />
                  }
                >
                  <ShieldAlertIcon className="size-5" aria-hidden="true" />
                  {totalAlerts > 0 && (
                    <span
                      className={cn(
                        "absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[10px] font-semibold transition-colors duration-200",
                        unackedAlerts > 0
                          ? "bg-red-600 text-white"
                          : "bg-green-700 text-white"
                      )}
                    >
                      {unackedAlerts > 0 ? unackedAlerts : totalAlerts}
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side="left">Compliance Alerts</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Audit log sidebar tab"
                      aria-pressed={sidebarOpen && activeTab === "audit"}
                      onClick={() => handleActivityTabClick("audit")}
                      className={cn(
                        "relative flex h-12 w-full cursor-pointer items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        sidebarOpen && activeTab === "audit"
                          ? "bg-[#eef4ff] text-brand-blue"
                          : "text-brand-slate hover:bg-brand-surface hover:text-brand-ink"
                      )}
                    />
                  }
                >
                  <ScrollTextIcon className="size-5" aria-hidden="true" />
                  {log.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full bg-brand-slate px-1 font-mono text-[10px] font-semibold text-white">
                      {log.length}
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side="left">Audit Trail</TooltipContent>
              </Tooltip>
            </div>

            <Tooltip>
              <TooltipTrigger
                render={
                  <ShadcnButton
                    variant="ghost"
                    size="icon"
                    aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                    onClick={() => setSidebarOpen((open) => !open)}
                  />
                }
              >
                {sidebarOpen ? (
                  <PanelRightCloseIcon className="size-4.5" aria-hidden="true" />
                ) : (
                  <PanelRightOpenIcon className="size-4.5" aria-hidden="true" />
                )}
              </TooltipTrigger>
              <TooltipContent side="left">
                {sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              </TooltipContent>
            </Tooltip>
          </nav>
        </div>
        </div>
      </TooltipProvider>
    </Toaster>
  )
}

export default App
