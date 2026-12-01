import type { FileUIPart } from "ai"
import { FileTextIcon, PaperclipIcon, XIcon } from "lucide-react"
import type { HTMLAttributes } from "react"
import { cn } from "../../lib/utils"

export type AttachmentData = FileUIPart & { id?: string }

export type AttachmentsProps = HTMLAttributes<HTMLDivElement> & {
  variant?: "grid" | "inline"
}

export function Attachments({
  variant = "inline",
  className,
  ...props
}: AttachmentsProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        variant === "grid" && "gap-2",
        className
      )}
      {...props}
    />
  )
}

export type AttachmentProps = HTMLAttributes<HTMLDivElement> & {
  data: AttachmentData
  onRemove?: () => void
}

export function Attachment({
  data,
  onRemove,
  className,
  ...props
}: AttachmentProps) {
  const isImage = data.mediaType?.startsWith("image/") && Boolean(data.url)
  const label = data.filename || data.mediaType || "Document"

  return (
    <div
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-lg border border-[#bfd2ff] bg-[#eef4ff] px-2 py-1 text-xs text-[#1b3ea8]",
        className
      )}
      {...props}
    >
      {isImage ? (
        <img
          src={data.url}
          alt={label}
          className="size-6 shrink-0 rounded border border-[#bfd2ff] object-cover"
        />
      ) : data.mediaType === "application/pdf" ? (
        <FileTextIcon className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <PaperclipIcon className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="max-w-44 truncate font-mono text-[11px] font-medium">
        {label}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-[#d8e5ff]"
        >
          <XIcon className="size-3" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
