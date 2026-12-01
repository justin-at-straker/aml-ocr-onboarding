import { useState } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent, registerTools } from "@ui-sdk/react/agent"
import { expect, test, vi } from "vitest"
import { AmlOnboarding } from "./aml-onboarding"
import { Toaster } from "./components/ui/toast"

let approve = false
const agent = createAgent({ allow: (step) => !step.confirm || approve })

function Harness({
  onLog = () => {},
  onScan = () => {},
}: {
  onLog?: (entry: string) => void
  onScan?: (files: File[]) => void
}) {
  const [files, setFiles] = useState<File[]>([])
  return (
    <Toaster>
      <AmlOnboarding
        files={files}
        onFilesChange={setFiles}
        onScanDocuments={onScan}
        isScanning={false}
        onLog={onLog}
      />
    </Toaster>
  )
}

test("every control on the AML onboarding form is named and visible to agents", () => {
  render(<Harness />)

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more")

  for (const entry of components) {
    expect(
      entry.label,
      `${entry.component} ${entry.ref} has no name`
    ).toBeTruthy()
  }

  const labels = components.map((entry) => entry.label)
  for (const label of [
    "Onboarding workspace",
    "Extract document details",
    "Onboarding type",
    "Full legal name",
    "Date of birth",
    "Nationality",
    "Client email",
    "Identity document type",
    "Document number",
    "Issuing country",
    "Document expiry date",
    "Residential address",
    "City and postcode",
    "Proof of address type",
    "Source of funds",
    "AML risk rating",
    "PEP or sanctions flag",
    "Compliance review notes",
    "Confirm identity matches scanned document",
    "Confirm address and expiry verified",
    "Onboarding readiness",
    "Reset draft",
    "Review and submit case",
  ]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label)
  }
})

test("agent populates OCR onboarding fields, cannot acknowledge alerts, and human ack unlocks submit", async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  const onLog = vi.fn()
  render(<Harness onLog={onLog} />)

  const fill = await agent.act({
    steps: [
      { ref: "Onboarding type", action: "setValue", args: ["Individual"] },
      { ref: "Full legal name", action: "setValue", args: ["Aroha Mereana Patel"] },
      { ref: "Date of birth", action: "setValue", args: ["1989-07-14"] },
      { ref: "Nationality", action: "setValue", args: ["New Zealand"] },
      {
        ref: "Client email",
        action: "setValue",
        args: ["aroha.patel@aotearoacapital.co.nz"],
      },
      { ref: "Identity document type", action: "setValue", args: ["Passport"] },
      { ref: "Document number", action: "setValue", args: ["LP4829104"] },
      { ref: "Issuing country", action: "setValue", args: ["New Zealand"] },
      { ref: "Document expiry date", action: "setValue", args: ["2032-03-18"] },
      {
        ref: "Residential address",
        action: "setValue",
        args: ["48 Ponsonby Terrace, Ponsonby"],
      },
      { ref: "City and postcode", action: "setValue", args: ["Auckland 1011"] },
      { ref: "Proof of address type", action: "setValue", args: ["Utility Bill"] },
      { ref: "Source of funds", action: "setValue", args: ["Employment Salary"] },
      { ref: "AML risk rating", action: "setValue", args: ["Low — Standard CDD"] },
      {
        ref: "Compliance review notes",
        action: "setValue",
        args: ["OCR extracted NZ Passport LP4829104 and Mercury utility bill."],
      },
    ],
  })

  expect(fill.ok, fill.error?.message).toBe(true)
  expect(screen.getByLabelText<HTMLInputElement>("Full legal name").value).toBe(
    "Aroha Mereana Patel"
  )
  expect(screen.getByLabelText<HTMLInputElement>("Document number").value).toBe(
    "LP4829104"
  )
  expect(onLog).toHaveBeenCalledWith('fullName → "Aroha Mereana Patel" (by agent)')
  expect(screen.getAllByText("Auto-extracted").length).toBeGreaterThanOrEqual(10)

  const ocrAckCheckbox = screen.getByRole("checkbox", {
    name: "Acknowledge: AI OCR visual cross-check",
  })
  expect(ocrAckCheckbox.getAttribute("aria-checked")).toBe("false")

  await agent.act({
    steps: [
      {
        ref: "Acknowledge: AI OCR visual cross-check",
        action: "setChecked",
        args: [true],
      },
    ],
  })
  expect(ocrAckCheckbox.getAttribute("aria-checked")).toBe("false")
  expect(onLog).toHaveBeenCalledWith(
    expect.stringContaining("blocked agent attempt to acknowledge alert")
  )

  await user.click(ocrAckCheckbox)
  expect(ocrAckCheckbox.getAttribute("aria-checked")).toBe("true")

  const submitStep = {
    steps: [
      {
        ref: "Review and submit case",
        action: "press",
        args: ["Finalize compliance submission"],
      },
    ],
  }

  approve = false
  expect((await agent.act(submitStep)).ok).toBe(false)

  approve = true
  const submitted = await agent.act(submitStep)
  expect(submitted.ok, submitted.error?.message).toBe(true)
  expect(onLog).toHaveBeenCalledWith(
    expect.stringContaining("case submitted: CDD-2026-0842 (Aroha Mereana Patel")
  )
  expect(screen.getByText("Aroha Mereana Patel")).toBeTruthy()
})

test("expired ID, PEP hit, and discrepancy raise alerts that block submit and reset on change", async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  render(<Harness />)

  const result = await agent.act({
    steps: [
      { ref: "Full legal name", action: "setValue", args: ["Marcus Vance"] },
      { ref: "Document number", action: "setValue", args: ["VANCE781103"] },
      { ref: "Document expiry date", action: "setValue", args: ["2025-08-12"] },
      { ref: "PEP or sanctions flag", action: "setChecked", args: [true] },
      {
        ref: "Compliance review notes",
        action: "setValue",
        args: ["Specimen watermark detected and name mismatch on utility bill."],
      },
    ],
  })
  expect(result.ok, result.error?.message).toBe(true)
  expect(screen.getAllByText(/Document appears expired/i).length).toBeGreaterThan(0)
  expect(
    screen.getByRole("checkbox", { name: "Acknowledge: Expired identity document" })
  ).toBeTruthy()
  expect(
    screen.getByRole("checkbox", { name: "Acknowledge: PEP or sanctions hit" })
  ).toBeTruthy()
  expect(
    screen.getByRole("checkbox", {
      name: "Acknowledge: Document integrity or discrepancy",
    })
  ).toBeTruthy()

  await user.click(screen.getByRole("button", { name: "Review and submit case" }))
  const finalize = screen.getByRole("button", {
    name: "Finalize compliance submission",
  }) as HTMLButtonElement
  expect(finalize.disabled).toBe(true)
  await user.click(screen.getByRole("button", { name: "Back to editor" }))

  const expiredAck = screen.getByRole("checkbox", {
    name: "Acknowledge: Expired identity document",
  })
  await user.click(expiredAck)
  expect(expiredAck.getAttribute("aria-checked")).toBe("true")

  await agent.act({
    steps: [{ ref: "Document expiry date", action: "setValue", args: ["2024-01-10"] }],
  })
  expect(expiredAck.getAttribute("aria-checked")).toBe("false")

  await agent.act({
    steps: [
      {
        ref: "Compliance review notes",
        action: "setValue",
        args: ["No visible name discrepancy or unclear text is apparent."],
      },
    ],
  })
  expect(
    screen.queryByRole("checkbox", {
      name: "Acknowledge: Document integrity or discrepancy",
    })
  ).toBeNull()
})

test("keyboard user can toggle verification checkboxes, PEP switch, and cancel dialog", async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  render(<Harness />)

  const identityBox = screen.getByRole("checkbox", {
    name: "Confirm identity matches scanned document",
  })
  const addressBox = screen.getByRole("checkbox", {
    name: "Confirm address and expiry verified",
  })
  const pepSwitch = screen.getByRole("switch", { name: "PEP or sanctions flag" })

  identityBox.focus()
  await user.keyboard(" ")
  expect(identityBox.getAttribute("aria-checked")).toBe("true")

  addressBox.focus()
  await user.keyboard(" ")
  expect(addressBox.getAttribute("aria-checked")).toBe("true")

  pepSwitch.focus()
  await user.keyboard(" ")
  expect(pepSwitch.getAttribute("aria-checked")).toBe("true")

  const trigger = screen.getByRole("button", { name: "Review and submit case" })
  await user.click(trigger)
  const cancel = screen.getByRole("button", { name: "Back to editor" })
  await user.click(cancel)
  expect(document.activeElement).toBe(trigger)
})

test("agent can switch to Submitted Cases and clear a case from its menu", async () => {
  const onLog = vi.fn()
  render(<Harness onLog={onLog} />)

  const switched = await agent.act({
    steps: [{ ref: "Onboarding workspace", action: "setValue", args: ["Submitted Cases"] }],
  })
  expect(switched.ok, switched.error?.message).toBe(true)

  const submittedLabels = agent
    .snapshot()
    .filter((entry) => !entry.offPage)
    .map((entry) => entry.label)
  expect(submittedLabels).toContain(
    "Case actions for CDD-2026-0841 Eleanor Maeve Gallagher (Pending Enhanced CDD)"
  )

  const result = await agent.act({
    steps: [
      {
        ref: "Case actions for CDD-2026-0841 Eleanor Maeve Gallagher (Pending Enhanced CDD)",
        action: "press",
        args: ["Mark CDD cleared"],
      },
    ],
  })

  expect(result.ok, result.error?.message).toBe(true)
  expect(onLog).toHaveBeenCalledWith("marked CDD-2026-0841 CDD cleared")
})

test("uploading a document attaches it and triggers extraction callback", async () => {
  const onScan = vi.fn()
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  render(<Harness onScan={onScan} />)

  const passport = new File(["passport-bytes"], "nz-passport-aroha-patel.png", {
    type: "image/png",
  })
  const input = document.querySelector<HTMLInputElement>(
    '[data-slot="file-input"] input[type="file"]'
  )!
  await user.upload(input, passport)
  expect(await screen.findByText("nz-passport-aroha-patel.png")).toBeTruthy()

  await user.click(screen.getByRole("button", { name: "Extract document details" }))
  expect(onScan).toHaveBeenCalledTimes(1)
  expect(onScan.mock.calls[0][0][0].name).toBe("nz-passport-aroha-patel.png")
})

test("WebMCP registerTools exposes snapshot, query, and act", async () => {
  const tools = new Map<string, { execute: (input: object) => unknown }>()
  Object.assign(document, {
    modelContext: {
      registerTool: async (tool: {
        name: string
        execute: (input: object) => unknown
      }) => {
        tools.set(tool.name, tool)
      },
    },
  })

  render(<Harness />)
  const unregister = registerTools(agent, { allow: () => true })
  expect(await tools.get("snapshot")!.execute({})).toBeInstanceOf(Array)
  expect(tools.has("query")).toBe(true)
  expect(tools.has("act")).toBe(true)
  unregister()
})
