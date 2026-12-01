import type { UIMessage } from "ai"
import { ArrowDownIcon, DownloadIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { useCallback } from "react"
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom"
import { cn } from "../../lib/utils"
import { ShadcnButton, type ShadcnButtonProps } from "../ui/button"

export type ConversationProps = ComponentProps<typeof StickToBottom>

export function Conversation({ className, ...props }: ConversationProps) {
  return (
    <StickToBottom
      className={cn("relative min-h-0 flex-1 overflow-y-hidden", className)}
      initial="smooth"
      resize="smooth"
      role="log"
      {...props}
    />
  )
}

export type ConversationContentProps = ComponentProps<
  typeof StickToBottom.Content
>

export function ConversationContent({
  className,
  ...props
}: ConversationContentProps) {
  return (
    <StickToBottom.Content
      className={cn("flex flex-col gap-5 py-2 pr-1", className)}
      {...props}
    />
  )
}

export type ConversationEmptyStateProps = ComponentProps<"div"> & {
  title?: string
  description?: string
  icon?: ReactNode
}

export function ConversationEmptyState({
  className,
  title = "No messages yet",
  description = "Start a conversation to see messages here",
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex size-full flex-col items-center justify-center gap-3 px-4 py-6 text-center",
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          {icon && (
            <div className="grid size-10 place-items-center rounded-xl border border-[#bfd2ff] bg-[#eef4ff] text-brand-blue">
              {icon}
            </div>
          )}
          <div className="space-y-1">
            <h3 className="m-0 text-sm font-semibold text-brand-ink">{title}</h3>
            {description && (
              <p className="m-0 text-xs leading-relaxed text-brand-slate">
                {description}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export type ConversationScrollButtonProps = ShadcnButtonProps

export function ConversationScrollButton({
  className,
  ...props
}: ConversationScrollButtonProps) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext()

  const handleScrollToBottom = useCallback(() => {
    scrollToBottom()
  }, [scrollToBottom])

  if (isAtBottom) return null

  return (
    <ShadcnButton
      variant="outline"
      size="icon-sm"
      aria-label="Scroll to latest message"
      onClick={handleScrollToBottom}
      className={cn(
        "absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full shadow-md",
        className
      )}
      {...props}
    >
      <ArrowDownIcon className="size-4" aria-hidden="true" />
    </ShadcnButton>
  )
}

const getMessageText = (message: UIMessage): string =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")

export type ConversationDownloadProps = Omit<ShadcnButtonProps, "onClick"> & {
  messages: UIMessage[]
  filename?: string
}

export function ConversationDownload({
  messages,
  filename = "aml-verification-transcript.md",
  className,
  children,
  ...props
}: ConversationDownloadProps) {
  const handleDownload = useCallback(() => {
    const markdown = messages
      .map((message) => {
        const label = message.role === "user" ? "Compliance Officer" : "Compliance Assistant"
        return `**${label}:**\n\n${getMessageText(message)}`
      })
      .join("\n\n---\n\n")
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }, [messages, filename])

  if (messages.length === 0) return null

  return (
    <ShadcnButton
      variant="secondary"
      size="xs"
      onClick={handleDownload}
      aria-label="Download verification transcript"
      className={className}
      {...props}
    >
      {children ?? (
        <>
          <DownloadIcon className="size-3" aria-hidden="true" />
          <span>Export</span>
        </>
      )}
    </ShadcnButton>
  )
}
