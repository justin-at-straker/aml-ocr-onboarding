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
import { Button } from "./components/ui/button"
import { Card } from "./components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./components/ui/empty"
import {
  AnchoredToastProvider,
  ToastProvider,
  toastManager,
} from "./components/ui/toast"
import {
  Tooltip,
  TooltipPopup,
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
      toastManager.add({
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
    <ToastProvider>
      <AnchoredToastProvider>
        <TooltipProvider>
          <div className="isolate flex min-h-screen flex-col">
            <header
              className="sticky top-0 z-30 flex h-14 items-center border-b bg-background/95 backdrop-blur-sm"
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
                    <strong className="block font-heading text-sm leading-tight font-semibold text-foreground">
                      ClearCDD
                    </strong>
                    <small className="block font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                      Identity &amp; Document Verification
                    </small>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                    NZ · AU · UK CDD
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-expanded={sidebarOpen}
                    onClick={() => setSidebarOpen((open) => !open)}
                  >
                    {sidebarOpen ? (
                      <>
                        <PanelRightCloseIcon aria-hidden="true" />
                        <span>Collapse sidebar</span>
                      </>
                    ) : (
                      <>
                        <PanelRightOpenIcon aria-hidden="true" />
                        <span>Expand sidebar</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </header>

            <div
              className={cn(
                "w-full flex-1 px-6 pt-6 pb-14 pe-18 transition-[padding-inline-end] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]",
                sidebarOpen ? "lg:pe-[30.5rem]" : "lg:pe-18"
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
                className="pointer-events-none fixed top-14 right-13 bottom-0 z-25 w-[min(26rem,calc(100vw-3.25rem))] overflow-hidden"
                aria-label="Compliance sidebar panel"
              >
                <div
                  className={cn(
                    "absolute inset-0 will-change-transform transition-[translate,box-shadow] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    sidebarOpen
                      ? "pointer-events-auto translate-x-0 shadow-[-12px_0_32px_-20px_rgb(0_0_0/0.12)]"
                      : "pointer-events-none translate-x-full shadow-none"
                  )}
                  aria-hidden={!sidebarOpen}
                  inert={!sidebarOpen}
                >
                  <div className="flex h-full w-full flex-col overflow-hidden border-s bg-background text-foreground">
                    <div
                      className="flex shrink-0 items-start justify-between gap-3 border-b px-5 py-3.5"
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
                                "mt-1.5 size-2 shrink-0 rounded-full transition-colors duration-200",
                                isScanning
                                  ? "bg-info shadow-[0_0_0_4px_color-mix(in_srgb,var(--info)_20%,transparent)]"
                                  : "bg-success shadow-[0_0_0_4px_color-mix(in_srgb,var(--success)_18%,transparent)]"
                              )}
                              aria-hidden="true"
                            />
                            <div>
                              <h2 className="m-0 text-sm font-semibold text-foreground">
                                Compliance Assistant
                              </h2>
                              <p className="m-0 mt-0.5 text-xs leading-snug text-muted-foreground">
                                Document extraction &amp; CDD verification support
                              </p>
                            </div>
                          </>
                        )}

                        {activeTab === "alerts" && (
                          <>
                            <ShieldAlertIcon
                              className={cn(
                                "mt-0.5 size-4 shrink-0 transition-colors duration-200",
                                unackedAlerts > 0
                                  ? "text-destructive-foreground"
                                  : "text-success-foreground"
                              )}
                              aria-hidden="true"
                            />
                            <div>
                              <h2 className="m-0 text-sm font-semibold text-foreground">
                                Compliance Alerts
                              </h2>
                              <p className="m-0 mt-0.5 text-xs leading-snug text-muted-foreground">
                                Officer acknowledgements required before submission
                              </p>
                            </div>
                          </>
                        )}

                        {activeTab === "audit" && (
                          <>
                            <ScrollTextIcon
                              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <div>
                              <h2 className="m-0 text-sm font-semibold text-foreground">
                                Audit Trail
                              </h2>
                              <p className="m-0 mt-0.5 text-xs leading-snug text-muted-foreground">
                                Chronological record of extraction &amp; officer actions
                              </p>
                            </div>
                          </>
                        )}
                      </div>

                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label="Collapse Compliance Sidebar"
                        onClick={() => setSidebarOpen(false)}
                      >
                        <PanelRightCloseIcon aria-hidden="true" />
                      </Button>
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
                        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {log.length} event{log.length === 1 ? "" : "s"} recorded
                        </span>
                        {log.length > 0 && (
                          <Button
                            variant="destructive-outline"
                            size="xs"
                            onClick={() => setLog([])}
                          >
                            <Trash2Icon aria-hidden="true" />
                            <span>Clear log</span>
                          </Button>
                        )}
                      </div>

                      {log.length === 0 ? (
                        <Empty className="px-4 py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <ScrollTextIcon aria-hidden="true" />
                            </EmptyMedia>
                            <EmptyTitle className="text-sm">No audit events yet</EmptyTitle>
                            <EmptyDescription className="text-xs leading-relaxed">
                              Every document upload, extracted field update, alert acknowledgement,
                              and submission is recorded here with its timestamp.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      ) : (
                        <ol className="m-0 flex min-h-0 flex-1 list-none flex-col gap-2 overflow-y-auto p-0 pe-1">
                          {log.map((entry) => (
                            <li key={entry.id}>
                              <Card className="animate-card-in gap-1 rounded-xl bg-muted/40 px-3 py-2 shadow-none">
                                <div className="flex items-center justify-between gap-2">
                                  <Badge
                                    variant={
                                      entry.actor === "ocr"
                                        ? "info"
                                        : entry.actor === "officer"
                                          ? "success"
                                          : "secondary"
                                    }
                                    size="sm"
                                    className="font-mono uppercase tracking-wider"
                                  >
                                    {entry.actor === "ocr"
                                      ? "Auto-OCR"
                                      : entry.actor === "officer"
                                        ? "Officer"
                                        : "System"}
                                  </Badge>
                                  <span className="font-mono text-[10.5px] text-muted-foreground">
                                    {entry.time}
                                  </span>
                                </div>
                                <p className="m-0 break-words font-mono text-[11.5px] leading-relaxed text-foreground">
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
                className="fixed top-14 right-0 bottom-0 z-30 flex w-13 flex-col items-center justify-between border-s border-sidebar-border bg-sidebar py-2.5"
              >
                <div className="relative flex w-full flex-col items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-1.5 right-0 h-9 w-0.5 rounded-s bg-primary transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]",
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
                            "relative flex h-12 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "agent"
                              ? "bg-sidebar-accent text-sidebar-accent-foreground"
                              : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                          )}
                        />
                      }
                    >
                      <SparklesIcon className="size-4.5" aria-hidden="true" />
                      {isScanning ? (
                        <span
                          className="absolute top-2 right-2 size-2 animate-pulse rounded-full bg-info"
                          aria-hidden="true"
                        />
                      ) : (
                        messageCount > 0 && (
                          <span className="absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 font-mono text-[10px] font-medium text-primary-foreground">
                            {messageCount}
                          </span>
                        )
                      )}
                    </TooltipTrigger>
                    <TooltipPopup side="left">Compliance Assistant</TooltipPopup>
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
                            "relative flex h-12 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "alerts"
                              ? "bg-sidebar-accent text-sidebar-accent-foreground"
                              : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                          )}
                        />
                      }
                    >
                      <ShieldAlertIcon className="size-4.5" aria-hidden="true" />
                      {totalAlerts > 0 && (
                        <span
                          className={cn(
                            "absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[10px] font-medium transition-colors duration-200",
                            unackedAlerts > 0
                              ? "bg-destructive text-white"
                              : "bg-success text-white"
                          )}
                        >
                          {unackedAlerts > 0 ? unackedAlerts : totalAlerts}
                        </span>
                      )}
                    </TooltipTrigger>
                    <TooltipPopup side="left">Compliance Alerts</TooltipPopup>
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
                            "relative flex h-12 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "audit"
                              ? "bg-sidebar-accent text-sidebar-accent-foreground"
                              : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                          )}
                        />
                      }
                    >
                      <ScrollTextIcon className="size-4.5" aria-hidden="true" />
                      {log.length > 0 && (
                        <span className="absolute top-1.5 right-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full bg-muted-foreground px-1 font-mono text-[10px] font-medium text-white">
                          {log.length}
                        </span>
                      )}
                    </TooltipTrigger>
                    <TooltipPopup side="left">Audit Trail</TooltipPopup>
                  </Tooltip>
                </div>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                        onClick={() => setSidebarOpen((open) => !open)}
                      />
                    }
                  >
                    {sidebarOpen ? (
                      <PanelRightCloseIcon aria-hidden="true" />
                    ) : (
                      <PanelRightOpenIcon aria-hidden="true" />
                    )}
                  </TooltipTrigger>
                  <TooltipPopup side="left">
                    {sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                  </TooltipPopup>
                </Tooltip>
              </nav>
            </div>
          </div>
        </TooltipProvider>
      </AnchoredToastProvider>
    </ToastProvider>
  )
}

export default App
