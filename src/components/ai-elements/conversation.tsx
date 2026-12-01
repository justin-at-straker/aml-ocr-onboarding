import type { UIMessage } from "ai"
import { ArrowDownIcon, DownloadIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { useCallback } from "react"
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom"
import { cn } from "../../lib/utils"
import { Button, type ButtonProps } from "../ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../ui/empty"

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
      className={cn("flex flex-col gap-5 py-2 pe-1", className)}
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
    <Empty className={cn("gap-3 px-4 py-6", className)} {...props}>
      {children ?? (
        <EmptyHeader>
          {icon && <EmptyMedia variant="icon">{icon}</EmptyMedia>}
          <EmptyTitle className="text-sm">{title}</EmptyTitle>
          {description && (
            <EmptyDescription className="text-xs leading-relaxed">
              {description}
            </EmptyDescription>
          )}
        </EmptyHeader>
      )}
    </Empty>
  )
}

export type ConversationScrollButtonProps = ButtonProps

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
    <Button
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
      <ArrowDownIcon aria-hidden="true" />
    </Button>
  )
}

const getMessageText = (message: UIMessage): string =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")

export type ConversationDownloadProps = Omit<ButtonProps, "onClick"> & {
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
        const label =
          message.role === "user" ? "Compliance Officer" : "Compliance Assistant"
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
    <Button
      variant="outline"
      size="xs"
      onClick={handleDownload}
      aria-label="Download verification transcript"
      className={className}
      {...props}
    >
      {children ?? (
        <>
          <DownloadIcon aria-hidden="true" />
          <span>Export</span>
        </>
      )}
    </Button>
  )
}
