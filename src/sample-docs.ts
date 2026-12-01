import type { FileUIPart } from "ai"

export type SampleDocId = "nz-passport" | "nz-utility-bill" | "uk-licence-expired"

export interface SampleDocSpec {
  id: SampleDocId
  label: string
  shortLabel: string
  filename: string
  category: string
  summary: string
}

export const SAMPLE_DOCS: readonly SampleDocSpec[] = [
  {
    id: "nz-passport",
    label: "Load sample NZ Passport",
    shortLabel: "NZ Passport",
    filename: "nz-passport-aroha-patel.png",
    category: "Identity Document",
    summary: "Aroha Mereana Patel · Valid NZ passport with MRZ",
  },
  {
    id: "nz-utility-bill",
    label: "Load sample Utility Bill",
    shortLabel: "Utility Bill (PoA)",
    filename: "mercury-utility-bill-aroha-patel.png",
    category: "Proof of Address",
    summary: "Aroha Mereana Patel · Auckland address & email",
  },
  {
    id: "uk-licence-expired",
    label: "Load sample Expired UK Licence",
    shortLabel: "Expired UK Licence",
    filename: "uk-licence-marcus-vance.png",
    category: "Expired ID Test",
    summary: "Marcus Edward Vance · Expired 2025-08-12 (CDD flag)",
  },
]

function drawNzPassport(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = "#f4f7fb"
  ctx.fillRect(0, 0, width, height)

  const headerGrad = ctx.createLinearGradient(0, 0, width, 0)
  headerGrad.addColorStop(0, "#101828")
  headerGrad.addColorStop(1, "#1e3a5f")
  ctx.fillStyle = headerGrad
  ctx.fillRect(0, 0, width, 92)

  ctx.fillStyle = "#ffffff"
  ctx.font = "700 26px system-ui, sans-serif"
  ctx.fillText("NEW ZEALAND  /  AOTEAROA", 38, 44)
  ctx.fillStyle = "#93ffbb"
  ctx.font = "600 16px system-ui, sans-serif"
  ctx.fillText("PASSPORT  ·  URUWHEHUA", 38, 72)

  ctx.fillStyle = "#ffffff"
  ctx.font = "700 18px monospace"
  ctx.fillText("TYPE P   CODE NZL", width - 250, 56)

  ctx.fillStyle = "#dbe4ee"
  ctx.fillRect(38, 122, 220, 278)
  ctx.strokeStyle = "#8aa0b8"
  ctx.lineWidth = 2
  ctx.strokeRect(38, 122, 220, 278)

  ctx.fillStyle = "#4d5661"
  ctx.beginPath()
  ctx.arc(148, 218, 44, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(148, 344, 72, 56, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = "#1a1d20"
  ctx.font = "600 13px monospace"
  ctx.fillText("VERIFIED BIOMETRIC PHOTO", 52, 386)

  const field = (label: string, value: string, x: number, y: number) => {
    ctx.fillStyle = "#55606e"
    ctx.font = "600 13px system-ui, sans-serif"
    ctx.fillText(label.toUpperCase(), x, y)
    ctx.fillStyle = "#111827"
    ctx.font = "700 22px system-ui, sans-serif"
    ctx.fillText(value, x, y + 28)
  }

  field("Surname / Ingoa Whanau", "PATEL", 296, 140)
  field("Passport No. / Nama", "LP4829104", 660, 140)
  field("Given Names / Ingoa", "AROHA MEREANA", 296, 206)
  field("Nationality", "NEW ZEALAND", 296, 272)
  field("Date of Birth", "14 JUL 1989", 660, 272)
  field("Date of Issue", "18 MAR 2022", 296, 338)
  field("Date of Expiry", "18 MAR 2032", 660, 338)
  field("Issuing Authority", "DEPARTMENT OF INTERNAL AFFAIRS, NZ", 296, 404)

  ctx.fillStyle = "#e8eef5"
  ctx.fillRect(0, height - 130, width, 130)
  ctx.fillStyle = "#111827"
  ctx.font = "600 24px monospace"
  ctx.fillText("P<NZLPATEL<<AROHA<MEREANA<<<<<<<<<<<<<<<<<<<", 36, height - 74)
  ctx.fillText("LP48291048NZL8907142F3203185<<<<<<<<<<<<<<04", 36, height - 34)
}

function drawUtilityBill(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = "#1a1d20"
  ctx.fillRect(0, 0, width, 96)

  ctx.fillStyle = "#ffffff"
  ctx.font = "800 30px system-ui, sans-serif"
  ctx.fillText("MERCURY ENERGY NZ", 40, 56)
  ctx.fillStyle = "#77e5fc"
  ctx.font = "600 15px system-ui, sans-serif"
  ctx.fillText("MONTHLY ELECTRICITY & FIBRE STATEMENT", 40, 80)

  ctx.fillStyle = "#1a1d20"
  ctx.font = "700 18px system-ui, sans-serif"
  ctx.fillText("TAX INVOICE / PROOF OF RESIDENTIAL ADDRESS", 40, 142)

  ctx.fillStyle = "#f3f7fa"
  ctx.fillRect(40, 166, 440, 200)
  ctx.strokeStyle = "#cbd5e1"
  ctx.lineWidth = 1.5
  ctx.strokeRect(40, 166, 440, 200)

  ctx.fillStyle = "#4d5661"
  ctx.font = "600 13px system-ui, sans-serif"
  ctx.fillText("ACCOUNT HOLDER & SERVICE ADDRESS", 62, 198)
  ctx.fillStyle = "#111827"
  ctx.font = "700 23px system-ui, sans-serif"
  ctx.fillText("Aroha Mereana Patel", 62, 234)
  ctx.font = "500 20px system-ui, sans-serif"
  ctx.fillText("48 Ponsonby Terrace, Ponsonby", 62, 268)
  ctx.fillText("Auckland 1011, New Zealand", 62, 298)
  ctx.fillStyle = "#3366ff"
  ctx.font = "600 17px monospace"
  ctx.fillText("aroha.patel@aotearoacapital.co.nz", 62, 336)

  ctx.fillStyle = "#f3f7fa"
  ctx.fillRect(516, 166, 444, 200)
  ctx.strokeRect(516, 166, 444, 200)

  const meta = (label: string, value: string, y: number) => {
    ctx.fillStyle = "#4d5661"
    ctx.font = "600 14px system-ui, sans-serif"
    ctx.fillText(label, 538, y)
    ctx.fillStyle = "#111827"
    ctx.font = "700 18px monospace"
    ctx.fillText(value, 725, y)
  }

  meta("Statement Date:", "15 Nov 2026", 206)
  meta("Account Number:", "MRC-8841209", 246)
  meta("ICP Number:", "0001482910UN4A2", 286)
  meta("Total Due:", "NZD $214.80", 326)

  ctx.fillStyle = "#1a1d20"
  ctx.font = "700 16px system-ui, sans-serif"
  ctx.fillText("CHARGES SUMMARY (15 OCT 2026 - 14 NOV 2026)", 40, 420)

  ctx.strokeStyle = "#cbd5e1"
  ctx.beginPath()
  ctx.moveTo(40, 434)
  ctx.lineTo(width - 40, 434)
  ctx.stroke()

  ctx.font = "500 18px system-ui, sans-serif"
  ctx.fillStyle = "#1a1d20"
  ctx.fillText("Residential Electricity Usage (512 kWh)", 40, 470)
  ctx.fillText("$148.30", width - 130, 470)
  ctx.fillText("Daily Fixed Line & Fibre Broadband", 40, 506)
  ctx.fillText("$66.50", width - 130, 506)

  ctx.fillStyle = "#49b269"
  ctx.font = "700 16px system-ui, sans-serif"
  ctx.fillText("STATUS: PAID VIA DIRECT DEBIT — ISSUED WITHIN LAST 90 DAYS", 40, 574)
}

function drawExpiredUkLicence(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = "#fdf2f4"
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = "#264dbf"
  ctx.fillRect(0, 0, width, 86)

  ctx.fillStyle = "#ffffff"
  ctx.font = "800 28px system-ui, sans-serif"
  ctx.fillText("DRIVING LICENCE  ·  UNITED KINGDOM", 40, 54)

  ctx.fillStyle = "#e2e8f0"
  ctx.fillRect(40, 120, 210, 270)
  ctx.strokeStyle = "#94a3b8"
  ctx.lineWidth = 2
  ctx.strokeRect(40, 120, 210, 270)

  ctx.fillStyle = "#475569"
  ctx.beginPath()
  ctx.arc(145, 212, 42, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(145, 336, 68, 52, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  const line = (num: string, label: string, value: string, y: number, highlight = false) => {
    ctx.fillStyle = "#4d5661"
    ctx.font = "600 14px system-ui, sans-serif"
    ctx.fillText(`${num} ${label}`, 286, y)
    ctx.fillStyle = highlight ? "#b91c1c" : "#111827"
    ctx.font = "700 22px system-ui, sans-serif"
    ctx.fillText(value, 286, y + 27)
  }

  line("1.", "SURNAME", "VANCE", 136)
  line("2.", "GIVEN NAMES", "MARCUS EDWARD", 198)
  line("3.", "DATE & PLACE OF BIRTH", "03.11.1978   UNITED KINGDOM", 260)
  line("4b.", "DATE OF EXPIRY", "12.08.2025  (EXPIRED)", 322, true)
  line("5.", "LICENCE NUMBER", "VANCE781103ME9AB", 384)
  line("8.", "RESIDENTIAL ADDRESS", "14 Bishopsgate Mews, London EC2N 4BQ", 446)

  ctx.fillStyle = "#4d5661"
  ctx.font = "600 15px system-ui, sans-serif"
  ctx.fillText("ISSUING AUTHORITY: DVLA SWANSEA, UNITED KINGDOM", 40, height - 48)
}

export async function createSampleDocumentFile(id: SampleDocId): Promise<File> {
  const spec = SAMPLE_DOCS.find((doc) => doc.id === id)
  if (!spec) throw new Error(`Unknown sample document: ${id}`)

  const width = 1000
  const height = 640
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext?.("2d")
  if (ctx) {
    if (id === "nz-passport") drawNzPassport(ctx, width, height)
    else if (id === "nz-utility-bill") drawUtilityBill(ctx, width, height)
    else drawExpiredUkLicence(ctx, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    )
    if (blob) {
      return new File([blob], spec.filename, { type: "image/png" })
    }
  }

  // Fallback for non-canvas test environments (jsdom)
  return new File([`${spec.shortLabel}: ${spec.summary}`], spec.filename, {
    type: "image/png",
  })
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"))
    reader.readAsDataURL(file)
  })
}

export async function prepareFileForOcr(file: File): Promise<{
  part?: FileUIPart
  textNote?: string
}> {
  if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".json")) {
    const text = await file.text()
    return {
      textNote: `Attached text document "${file.name}":\n${text.slice(0, 12000)}`,
    }
  }

  const dataUrl = await fileToDataUrl(file)

  if (file.type.startsWith("image/") && typeof Image !== "undefined") {
    try {
      const resized = await resizeImageDataUrl(dataUrl, 1600)
      return {
        part: {
          type: "file",
          mediaType: resized.mediaType,
          filename: file.name,
          url: resized.url,
        },
      }
    } catch {
      return {
        part: {
          type: "file",
          mediaType: file.type || "image/png",
          filename: file.name,
          url: dataUrl,
        },
      }
    }
  }

  return {
    part: {
      type: "file",
      mediaType: file.type || "application/octet-stream",
      filename: file.name,
      url: dataUrl,
    },
  }
}

async function resizeImageDataUrl(
  dataUrl: string,
  maxDim: number
): Promise<{ url: string; mediaType: string }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error("Image decode failed"))
    el.src = dataUrl
  })

  if (img.width <= maxDim && img.height <= maxDim) {
    return { url: dataUrl, mediaType: "image/png" }
  }

  const scale = maxDim / Math.max(img.width, img.height)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext("2d")
  if (!ctx) return { url: dataUrl, mediaType: "image/png" }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return { url: canvas.toDataURL("image/jpeg", 0.9), mediaType: "image/jpeg" }
}
