import type { ChatStatus } from "ai"
import { CornerDownLeftIcon, Loader2Icon, SquareIcon } from "lucide-react"
import {
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react"
import { cn } from "../../lib/utils"
import { ShadcnButton, type ShadcnButtonProps } from "../ui/button"

export type PromptInputProps = Omit<ComponentProps<"form">, "onSubmit"> & {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFilesDrop?: (files: FileList) => void
}

export function PromptInput({
  className,
  onSubmit,
  onFilesDrop,
  ...props
}: PromptInputProps) {
  const [dragging, setDragging] = useState(false)

  function handleDragOver(event: DragEvent<HTMLFormElement>) {
    if (!onFilesDrop || !event.dataTransfer.types.includes("Files")) return
    event.preventDefault()
    setDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragging(false)
    }
  }

  function handleDrop(event: DragEvent<HTMLFormElement>) {
    if (!onFilesDrop || !event.dataTransfer.files.length) return
    event.preventDefault()
    setDragging(false)
    onFilesDrop(event.dataTransfer.files)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(event)
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-dragging={dragging ? "" : undefined}
      className={cn(
        "flex shrink-0 flex-col overflow-hidden rounded-xl border border-brand-input bg-white shadow-xs transition-colors focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/20 data-dragging:border-dashed data-dragging:border-brand-blue data-dragging:bg-[#eef4ff]",
        className
      )}
      {...props}
    />
  )
}

export function PromptInputHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5 border-b border-brand-border bg-brand-surface px-3 py-2",
        className
      )}
      {...props}
    />
  )
}

export function PromptInputBody({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col", className)} {...props} />
}

export type PromptInputTextareaProps = ComponentProps<"textarea"> & {
  onFilesPaste?: (files: File[]) => void
}

export function PromptInputTextarea({
  className,
  onKeyDown,
  onPaste,
  onFilesPaste,
  ...props
}: PromptInputTextareaProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    onPaste?.(event)
    if (!onFilesPaste) return
    const pastedFiles = Array.from(event.clipboardData?.files ?? [])
    if (pastedFiles.length > 0) {
      event.preventDefault()
      onFilesPaste(pastedFiles)
    }
  }

  return (
    <textarea
      rows={2}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      className={cn(
        "max-h-32 min-h-14 w-full resize-none border-none bg-transparent px-3.5 pt-2.5 pb-1 text-[13.5px] leading-relaxed text-brand-ink outline-none placeholder:text-brand-slate",
        className
      )}
      {...props}
    />
  )
}

export function PromptInputFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center justify-between gap-2 px-2.5 pt-1 pb-2", className)}
      {...props}
    />
  )
}

export function PromptInputTools({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center gap-1", className)} {...props} />
}

export function PromptInputButton({
  className,
  variant = "ghost",
  size = "sm",
  ...props
}: ShadcnButtonProps) {
  return (
    <ShadcnButton
      variant={variant}
      size={size}
      className={cn("h-8 px-2 text-xs font-medium", className)}
      {...props}
    />
  )
}

export type PromptInputSubmitProps = Omit<ShadcnButtonProps, "type"> & {
  status?: ChatStatus
  onStop?: () => void
}

export function PromptInputSubmit({
  status,
  onStop,
  className,
  disabled,
  ...props
}: PromptInputSubmitProps) {
  const isStreaming = status === "streaming"
  const isSubmitted = status === "submitted"

  if (isStreaming && onStop) {
    return (
      <ShadcnButton
        size="icon-sm"
        onClick={onStop}
        aria-label="Stop response"
        className={cn("border-brand-ink bg-brand-ink hover:bg-brand-slate", className)}
        {...props}
      >
        <SquareIcon className="size-3.5 fill-current" aria-hidden="true" />
      </ShadcnButton>
    )
  }

  return (
    <ShadcnButton
      type="submit"
      size="icon-sm"
      disabled={disabled || isSubmitted}
      aria-label="Send message"
      className={className}
      {...props}
    >
      {isSubmitted ? (
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <CornerDownLeftIcon className="size-4" aria-hidden="true" />
      )}
    </ShadcnButton>
  )
}
