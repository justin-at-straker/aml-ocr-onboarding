import type { ChatStatus } from "ai"
import { CornerDownLeftIcon, SquareIcon } from "lucide-react"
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
import { Button, type ButtonProps } from "../ui/button"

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
        "relative flex shrink-0 flex-col overflow-hidden rounded-xl border border-input bg-background bg-clip-padding shadow-xs/5 transition-shadow focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/24 data-dragging:border-dashed data-dragging:border-info data-dragging:bg-info/4",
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
        "flex flex-wrap items-center gap-1.5 border-b bg-muted/50 px-3 py-2",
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
        "max-h-32 min-h-14 w-full resize-none border-none bg-transparent px-3.5 pt-2.5 pb-1 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground",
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
  size = "xs",
  ...props
}: ButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn("text-muted-foreground hover:text-foreground", className)}
      {...props}
    />
  )
}

export type PromptInputSubmitProps = Omit<ButtonProps, "type"> & {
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
      <Button
        size="icon-sm"
        onClick={onStop}
        aria-label="Stop response"
        className={className}
        {...props}
      >
        <SquareIcon className="size-3 fill-current" aria-hidden="true" />
      </Button>
    )
  }

  return (
    <Button
      type="submit"
      size="icon-sm"
      loading={isSubmitted}
      disabled={disabled}
      aria-label="Send message"
      className={className}
      {...props}
    >
      <CornerDownLeftIcon aria-hidden="true" />
    </Button>
  )
}
