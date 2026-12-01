import { useCallback, useRef, useState } from "react"
import {
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  ScrollTextIcon,
  ShieldAlertIcon,
  SparklesIcon,
} from "lucide-react"
import { AmlOnboarding, type AlertsBridgeState } from "./aml-onboarding"
import { ChatPanel, type ChatPanelHandle } from "./chat-panel"
import { ComplianceAlertsPanel } from "./compliance-alerts-panel"
import { Button } from "./components/ui/button"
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
    <ToastProvider position="bottom-left">
      <AnchoredToastProvider>
        <TooltipProvider>
          <div className="isolate flex min-h-screen flex-col">
            <header
              className="sticky top-0 z-30 flex h-13 items-center border-b bg-background"
              data-agent-hidden
            >
              <div className="flex w-full items-center justify-between gap-4 px-6">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/brand/clearcdd-icon.svg"
                    alt="ClearCDD"
                    className="block size-6 shrink-0"
                  />
                  <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
                    ClearCDD
                  </span>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen((open) => !open)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                </Button>
              </div>
            </header>

            <div
              className={cn(
                "w-full flex-1 px-6 pt-8 pb-16 pe-18 transition-[padding-inline-end] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
                sidebarOpen ? "lg:pe-[30rem]" : "lg:pe-18"
              )}
            >
              <main className="mx-auto w-full max-w-208 min-w-0">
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
                className="pointer-events-none fixed top-13 right-12 bottom-0 z-25 w-[min(25rem,calc(100vw-3rem))] overflow-hidden"
                aria-label="Compliance sidebar panel"
              >
                <div
                  className={cn(
                    "absolute inset-0 will-change-transform transition-[translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
                    sidebarOpen
                      ? "pointer-events-auto translate-x-0"
                      : "pointer-events-none translate-x-full"
                  )}
                  aria-hidden={!sidebarOpen}
                  inert={!sidebarOpen}
                >
                  <div className="flex h-full w-full flex-col overflow-hidden border-s bg-background text-foreground">
                    <div
                      className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3.5"
                      data-agent-hidden
                    >
                      <div key={activeTab} className="animate-panel-in min-w-0">
                        {activeTab === "agent" && (
                          <>
                            <h2 className="m-0 text-sm font-semibold text-foreground">
                              Compliance Assistant
                            </h2>
                            <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                              {isScanning
                                ? "Extracting document details…"
                                : "Document extraction and CDD review"}
                            </p>
                          </>
                        )}

                        {activeTab === "alerts" && (
                          <>
                            <h2 className="m-0 text-sm font-semibold text-foreground">
                              Compliance Alerts
                            </h2>
                            <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                              Officer acknowledgement required before submission
                            </p>
                          </>
                        )}

                        {activeTab === "audit" && (
                          <>
                            <h2 className="m-0 text-sm font-semibold text-foreground">
                              Audit Trail
                            </h2>
                            <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                              Chronological log of extraction and officer actions
                            </p>
                          </>
                        )}
                      </div>

                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Collapse Compliance Sidebar"
                        onClick={() => setSidebarOpen(false)}
                        className="text-muted-foreground hover:text-foreground"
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
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {log.length} event{log.length === 1 ? "" : "s"} recorded
                        </span>
                        {log.length > 0 && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setLog([])}
                            className="text-muted-foreground hover:text-destructive-foreground"
                          >
                            Clear log
                          </Button>
                        )}
                      </div>

                      {log.length === 0 ? (
                        <div className="py-10 text-left">
                          <h3 className="m-0 text-sm font-medium text-foreground">
                            No audit events yet
                          </h3>
                          <p className="m-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                            Document uploads, extracted field updates, alert acknowledgements, and
                            submissions are logged here with timestamps.
                          </p>
                        </div>
                      ) : (
                        <ol className="m-0 flex min-h-0 flex-1 list-none flex-col divide-y overflow-y-auto p-0 pe-1">
                          {log.map((entry) => (
                            <li
                              key={entry.id}
                              className="animate-card-in flex flex-col gap-1 py-2.5 first:pt-0"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span
                                  className={cn(
                                    "font-medium",
                                    entry.actor === "ocr"
                                      ? "text-info-foreground"
                                      : entry.actor === "officer"
                                        ? "text-success-foreground"
                                        : "text-muted-foreground"
                                  )}
                                >
                                  {entry.actor === "ocr"
                                    ? "Auto-OCR"
                                    : entry.actor === "officer"
                                      ? "Officer"
                                      : "System"}
                                </span>
                                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                  {entry.time}
                                </span>
                              </div>
                              <p className="m-0 break-words font-mono text-[11.5px] leading-relaxed text-foreground">
                                {entry.message}
                              </p>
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
                className="fixed top-13 right-0 bottom-0 z-30 flex w-12 flex-col items-center justify-between border-s border-sidebar-border bg-sidebar py-2"
              >
                <div className="relative flex w-full flex-col items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-1.5 right-0 h-8 w-0.5 bg-primary transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      sidebarOpen ? "opacity-100" : "opacity-0"
                    )}
                    style={{ transform: `translateY(${activeTabIndex * 48}px)` }}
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
                            "relative flex h-11 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "agent"
                              ? "text-foreground"
                              : "text-sidebar-foreground hover:text-foreground"
                          )}
                        />
                      }
                    >
                      <SparklesIcon className="size-4" aria-hidden="true" />
                      {isScanning ? (
                        <span
                          className="absolute top-2 right-2 size-1.5 animate-pulse rounded-full bg-info"
                          aria-hidden="true"
                        />
                      ) : (
                        messageCount > 0 && (
                          <span className="absolute top-1.5 right-1.5 font-mono text-[10px] font-medium text-foreground tabular-nums">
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
                            "relative flex h-11 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "alerts"
                              ? "text-foreground"
                              : "text-sidebar-foreground hover:text-foreground"
                          )}
                        />
                      }
                    >
                      <ShieldAlertIcon className="size-4" aria-hidden="true" />
                      {totalAlerts > 0 && (
                        <span
                          className={cn(
                            "absolute top-1.5 right-1.5 font-mono text-[10px] font-semibold tabular-nums",
                            unackedAlerts > 0
                              ? "text-destructive-foreground"
                              : "text-success-foreground"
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
                            "relative flex h-11 w-full cursor-pointer items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                            sidebarOpen && activeTab === "audit"
                              ? "text-foreground"
                              : "text-sidebar-foreground hover:text-foreground"
                          )}
                        />
                      }
                    >
                      <ScrollTextIcon className="size-4" aria-hidden="true" />
                      {log.length > 0 && (
                        <span className="absolute top-1.5 right-1.5 font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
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
                        size="icon-sm"
                        aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                        onClick={() => setSidebarOpen((open) => !open)}
                        className="text-sidebar-foreground hover:text-foreground"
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
