import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "./components/ai-elements/tool"
import App from "./App"

test("Vercel AI Elements Tool renders status badge and toggles parameters/result", async () => {
  const user = userEvent.setup()
  render(
    <Tool>
      <ToolHeader
        type="tool-act"
        state="output-available"
        title="Populate UI controls (act)"
      />
      <ToolContent>
        <ToolInput input={{ steps: [{ ref: "Full legal name", action: "setValue" }] }} />
        <ToolOutput output={{ ok: true }} errorText={undefined} />
      </ToolContent>
    </Tool>
  )

  const trigger = screen.getByRole("button", { name: /Populate UI controls \(act\)/i })
  expect(screen.getByText("Completed")).toBeTruthy()

  await user.click(trigger)
  expect(screen.getByText("Parameters")).toBeTruthy()
  expect(screen.getByText("Result")).toBeTruthy()
  expect(screen.getByText(/"Full legal name"/)).toBeTruthy()
})

test("VS Code sidebar switches between Agent, Alerts, and Audit Log and collapses when re-clicked", async () => {
  const user = userEvent.setup()
  render(<App />)

  const agentTab = screen.getByRole("button", { name: "Agent sidebar tab" })
  const alertsTab = screen.getByRole("button", { name: "Alerts sidebar tab" })
  const auditTab = screen.getByRole("button", { name: "Audit log sidebar tab" })

  expect(agentTab.getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByText("Document & CDD Assistant")).toBeTruthy()
  expect(screen.getByRole("button", { name: "Attach document to chat" })).toBeTruthy()

  await user.click(alertsTab)
  expect(alertsTab.getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByRole("heading", { name: "Compliance Alerts" })).toBeTruthy()

  await user.click(auditTab)
  expect(auditTab.getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByRole("heading", { name: "Audit Trail" })).toBeTruthy()

  await user.click(auditTab)
  expect(auditTab.getAttribute("aria-pressed")).toBe("false")
  expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy()

  await user.click(agentTab)
  expect(agentTab.getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeTruthy()
})

test("Attaching a document in chat syncs it into the case Scanned documents list", async () => {
  const user = userEvent.setup()
  const { container } = render(<App />)

  const chatFileInput = container.querySelector<HTMLInputElement>(
    '[aria-label="Compliance sidebar panel"] input[type="file"]'
  )
  expect(chatFileInput).toBeTruthy()

  const doc = new File(["PASSPORT DATA"], "aus-passport-jane-citizen.txt", {
    type: "text/plain",
  })

  await user.upload(chatFileInput!, doc)

  const sidebar = screen.getByLabelText("Compliance sidebar panel")
  const uploadedList = await screen.findByLabelText("Uploaded scans")
  expect(within(uploadedList).getByText("aus-passport-jane-citizen.txt")).toBeTruthy()
  expect(
    within(uploadedList).getByRole("button", { name: /Remove aus-passport-jane-citizen\.txt/i })
  ).toBeTruthy()
  expect(
    within(sidebar).getByRole("button", { name: /Remove aus-passport-jane-citizen\.txt/i })
  ).toBeTruthy()
})
