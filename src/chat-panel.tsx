import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react"
import { useChat } from "@ai-sdk/react"
import {
  DefaultChatTransport,
  isDynamicToolUIPart,
  isStaticToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  type FileUIPart,
  type UIMessage,
} from "ai"
import {
  AlertOctagonIcon,
  CheckIcon,
  CopyIcon,
  PaperclipIcon,
  RefreshCwIcon,
  ScanLineIcon,
} from "lucide-react"
import { agent } from "./agent"
import { Attachment, Attachments } from "./components/ai-elements/attachments"
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "./components/ai-elements/conversation"
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "./components/ai-elements/message"
import {
  PromptInput,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "./components/ai-elements/prompt-input"
import { Shimmer } from "./components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "./components/ai-elements/suggestion"
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "./components/ai-elements/tool"
import { Alert, AlertDescription, AlertTitle } from "./components/ui/alert"
import { anchoredToastManager } from "./components/ui/toast"
import { prepareFileForOcr } from "./sample-docs"

export interface ChatPanelHandle {
  scanDocuments: (files: File[]) => Promise<void>
}

const SUGGESTIONS = [
  "Review this case for missing CDD requirements or risk flags",
  "Verify whether the extracted identity and address details are complete",
  "Escalate this case to High — Enhanced CDD and draft review notes",
]

const TOOL_TITLES: Record<string, string> = {
  act: "Update onboarding record",
  query: "Lookup verification options",
  snapshot: "Read case record",
}

type ActResult = {
  ok?: boolean
  steps?: { result?: unknown; changes?: { component: string; key: string }[] }[]
}

// A last step that only switched tabs or opened a popup revealed new controls not yet in snapshot.
function onlyNavigated(output: ActResult) {
  const last = output.steps?.at(-1)
  if (!last || last.result !== undefined) return false
  const changes = last.changes ?? []
  return (
    changes.length > 0 &&
    changes.every((change) => change.component === "tabs" || change.key === "open")
  )
}

// Skip the model's extra round trip when it already wrote its summary alongside a clean act call.
function needsAnotherTrip(options: { messages: UIMessage[] }) {
  if (!lastAssistantMessageIsCompleteWithToolCalls(options)) return false
  const parts = options.messages.at(-1)?.parts ?? []
  const lastStep = parts.slice(
    parts.findLastIndex((part) => part.type === "step-start") + 1
  )
  const replied = lastStep.some(
    (part) => part.type === "text" && part.text.trim() !== ""
  )
  const tools = lastStep.filter((part) => part.type.startsWith("tool-"))
  const finished = tools.every((part) => {
    if (part.type !== "tool-act" || !("output" in part)) return false
    const output = part.output as ActResult | undefined
    return output?.ok === true && !onlyNavigated(output)
  })
  return !(replied && tools.length > 0 && finished)
}

async function richSnapshot() {
  const entries = agent.snapshot()
  return Promise.all(
    entries.map(async (entry) => {
      if (entry.items || !entry.label || !entry.actions?.includes("setValue")) {
        return entry
      }
      const found = await agent.query({ within: entry.ref })
      const items = Array.isArray(found)
        ? found.find((match) => match.ref === entry.ref)?.items
        : undefined
      return items?.length ? { ...entry, items } : entry
    })
  )
}

async function runTool(name: string, input: unknown) {
  switch (name) {
    case "snapshot":
      return agent.snapshot()
    case "query":
      return agent.query(input as Parameters<typeof agent.query>[0])
    case "act":
      return agent.act(input as Parameters<typeof agent.act>[0])
    default:
      return { error: `Unknown tool ${name}` }
  }
}

interface ChatPanelProps {
  ref?: Ref<ChatPanelHandle>
  onBusyChange: (busy: boolean) => void
  onActivityCountChange?: (count: number) => void
  onUploadFiles?: (files: File[]) => void
}

function ChatPanel({
  ref,
  onBusyChange,
  onActivityCountChange,
  onUploadFiles,
}: ChatPanelProps) {
  const [input, setInput] = useState("")
  const [stagedFiles, setStagedFiles] = useState<File[]>([])
  const [stagedPreviews, setStagedPreviews] = useState<FileUIPart[]>([])
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const attachInputRef = useRef<HTMLInputElement>(null)

  const {
    messages,
    sendMessage,
    addToolOutput,
    regenerate,
    stop,
    status,
    error,
  } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: async ({ messages: currentMessages, body }) => ({
        body: { ...body, messages: currentMessages, snapshot: await richSnapshot() },
      }),
    }),
    sendAutomaticallyWhen: needsAnotherTrip,
    async onToolCall({ toolCall }) {
      const output = await runTool(toolCall.toolName, toolCall.input)
      addToolOutput({
        tool: toolCall.toolName as never,
        toolCallId: toolCall.toolCallId,
        output: output as never,
      })
    },
  })

  const busy = status === "submitted" || status === "streaming"

  useEffect(() => {
    onBusyChange(busy)
  }, [busy, onBusyChange])

  useEffect(() => {
    onActivityCountChange?.(messages.length)
  }, [messages.length, onActivityCountChange])

  async function sendWithFiles(text: string, filesToSend: File[], syncToCase = false) {
    if ((!text.trim() && filesToSend.length === 0) || busy) return

    if (syncToCase && filesToSend.length > 0) {
      onUploadFiles?.(filesToSend)
    }

    const prepared = await Promise.all(filesToSend.map(prepareFileForOcr))
    const fileParts: FileUIPart[] = prepared
      .map((item) => item.part)
      .filter((item): item is FileUIPart => Boolean(item))
    const textNotes = prepared
      .map((item) => item.textNote)
      .filter((item): item is string => Boolean(item))

    const baseText =
      text.trim() ||
      `Scan the attached AML onboarding document(s) (${filesToSend.map((f) => f.name).join(", ")}) using OCR and populate all matching onboarding fields on the page so I can verify them before submission.`

    const fullText =
      textNotes.length > 0 ? [baseText, "", ...textNotes].join("\n") : baseText

    setInput("")
    setStagedFiles([])
    setStagedPreviews([])

    await sendMessage({
      text: fullText,
      files: fileParts.length > 0 ? fileParts : undefined,
    })
  }

  useImperativeHandle(
    ref,
    () => ({
      async scanDocuments(files: File[]) {
        if (files.length === 0 || busy) return
        const fileNames = files.map((file) => file.name).join(", ")
        const prompt = [
          `Scan the attached AML onboarding document(s) (${fileNames}) using OCR and populate all matching onboarding fields on the page so I can verify them before submission.`,
          "Flag any expired documents, missing proof of address, or discrepancies in Compliance review notes. Do not check my verification sign-off boxes, alert acknowledgements, or submit the case.",
        ].join("\n")
        await sendWithFiles(prompt, files, false)
      },
    }),
    [busy]
  )

  async function stageIncomingFiles(incoming: File[]) {
    if (incoming.length === 0) return
    onUploadFiles?.(incoming)
    const nextFiles = [...stagedFiles, ...incoming].slice(0, 4)
    setStagedFiles(nextFiles)
    const previews = await Promise.all(
      nextFiles.map(async (file) => {
        const prepared = await prepareFileForOcr(file)
        return (
          prepared.part ?? {
            type: "file" as const,
            mediaType: file.type || "text/plain",
            filename: file.name,
            url: "",
          }
        )
      })
    )
    setStagedPreviews(previews)
    if (attachInputRef.current) attachInputRef.current.value = ""
  }

  async function handleAttachFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    await stageIncomingFiles(Array.from(fileList))
  }

  function removeStagedFile(index: number) {
    setStagedFiles((current) => current.filter((_, i) => i !== index))
    setStagedPreviews((current) => current.filter((_, i) => i !== index))
  }

  async function copyMessageText(message: UIMessage, anchor: HTMLElement | null) {
    const text = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("\n")
    try {
      await navigator.clipboard?.writeText(text)
      setCopiedMessageId(message.id)
      if (anchor) {
        anchoredToastManager.add({
          title: "Copied",
          data: { tooltipStyle: true },
          positionerProps: { anchor },
          timeout: 1400,
        })
      }
      setTimeout(() => setCopiedMessageId(null), 1600)
    } catch {
      setCopiedMessageId(null)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Conversation>
        <ConversationContent>
          {messages.length === 0 ? (
            <div className="flex flex-col gap-4">
              <ConversationEmptyState
                icon={<ScanLineIcon className="size-5" aria-hidden="true" />}
                title="Document & CDD Assistant"
                description="Upload a passport, driver licence, or proof of address to extract details into the onboarding record, or ask for a compliance review."
              />
              <Suggestions>
                {SUGGESTIONS.map((text) => (
                  <Suggestion
                    key={text}
                    suggestion={text}
                    onClick={(prompt) => sendWithFiles(prompt, [])}
                  />
                ))}
              </Suggestions>
            </div>
          ) : (
            messages.map((message, messageIndex) => {
              const fileParts = message.parts.filter(
                (part): part is FileUIPart => part.type === "file"
              )
              const hasText = message.parts.some(
                (part) => part.type === "text" && part.text.trim().length > 0
              )
              const isLastMessage = messageIndex === messages.length - 1

              return (
                <Message key={message.id} from={message.role}>
                  {fileParts.length > 0 && (
                    <Attachments className={message.role === "user" ? "justify-end" : ""}>
                      {fileParts.map((part, idx) => (
                        <Attachment key={`${message.id}-att-${idx}`} data={part} />
                      ))}
                    </Attachments>
                  )}

                  {message.parts.map((part, index) => {
                    if (part.type === "text" && part.text.trim()) {
                      return (
                        <MessageContent key={`${message.id}-text-${index}`}>
                          {message.role === "assistant" ? (
                            <MessageResponse>{part.text}</MessageResponse>
                          ) : (
                            <span className="whitespace-pre-wrap">{part.text}</span>
                          )}
                        </MessageContent>
                      )
                    }

                    if (isStaticToolUIPart(part)) {
                      const rawName = part.type.slice(5)
                      return (
                        <Tool
                          key={`${message.id}-tool-${index}`}
                          defaultOpen={part.state === "output-error"}
                        >
                          <ToolHeader
                            type={part.type}
                            state={part.state}
                            title={TOOL_TITLES[rawName] ?? rawName}
                          />
                          <ToolContent>
                            <ToolInput input={part.input} />
                            <ToolOutput
                              output={"output" in part ? part.output : undefined}
                              errorText={"errorText" in part ? part.errorText : undefined}
                            />
                          </ToolContent>
                        </Tool>
                      )
                    }

                    if (isDynamicToolUIPart(part)) {
                      return (
                        <Tool
                          key={`${message.id}-tool-${index}`}
                          defaultOpen={part.state === "output-error"}
                        >
                          <ToolHeader
                            type="dynamic-tool"
                            toolName={part.toolName}
                            state={part.state}
                            title={TOOL_TITLES[part.toolName] ?? part.toolName}
                          />
                          <ToolContent>
                            <ToolInput input={part.input} />
                            <ToolOutput
                              output={"output" in part ? part.output : undefined}
                              errorText={"errorText" in part ? part.errorText : undefined}
                            />
                          </ToolContent>
                        </Tool>
                      )
                    }

                    return null
                  })}

                  {message.role === "assistant" && hasText && !busy && (
                    <MessageActions>
                      <MessageAction
                        label="Copy response"
                        onClick={(event) => copyMessageText(message, event.currentTarget)}
                      >
                        {copiedMessageId === message.id ? (
                          <CheckIcon
                            className="size-3.5 text-success-foreground"
                            aria-hidden="true"
                          />
                        ) : (
                          <CopyIcon className="size-3.5" aria-hidden="true" />
                        )}
                      </MessageAction>
                      {isLastMessage && (
                        <MessageAction
                          label="Regenerate response"
                          onClick={() => regenerate()}
                        >
                          <RefreshCwIcon className="size-3.5" aria-hidden="true" />
                        </MessageAction>
                      )}
                    </MessageActions>
                  )}
                </Message>
              )
            })
          )}

          {busy && (
            <div className="px-1" role="status">
              <Shimmer>Extracting document details &amp; verifying fields…</Shimmer>
            </div>
          )}

          {error && (
            <Alert variant="error">
              <AlertOctagonIcon aria-hidden="true" />
              <AlertTitle>Assistant error</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
        </ConversationContent>

        <ConversationScrollButton />
      </Conversation>

      <input
        ref={attachInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.txt"
        className="hidden"
        onChange={(event) => handleAttachFiles(event.target.files)}
      />

      <PromptInput
        onSubmit={() => sendWithFiles(input, stagedFiles, true)}
        onFilesDrop={(dropped) => handleAttachFiles(dropped)}
      >
        {stagedPreviews.length > 0 && (
          <PromptInputHeader>
            <Attachments>
              {stagedPreviews.map((part, idx) => (
                <Attachment
                  key={`${part.filename ?? "file"}-${idx}`}
                  data={part}
                  onRemove={() => removeStagedFile(idx)}
                />
              ))}
            </Attachments>
          </PromptInputHeader>
        )}

        <PromptInputBody>
          <PromptInputTextarea
            aria-label="Message compliance agent"
            placeholder="Drop, paste, or ask the assistant to extract or review…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onFilesPaste={(pasted) => stageIncomingFiles(pasted)}
          />
        </PromptInputBody>

        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputButton
              aria-label="Attach document to chat"
              onClick={() => attachInputRef.current?.click()}
            >
              <PaperclipIcon className="size-3.5" aria-hidden="true" />
              <span>Attach</span>
            </PromptInputButton>
            <ConversationDownload messages={messages} />
          </PromptInputTools>

          <PromptInputSubmit
            status={status}
            onStop={stop}
            disabled={!input.trim() && stagedFiles.length === 0}
          />
        </PromptInputFooter>
      </PromptInput>
    </div>
  )
}

export { ChatPanel }
