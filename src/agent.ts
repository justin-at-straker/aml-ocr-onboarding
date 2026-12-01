import { createAgent, registerTools } from "@ui-sdk/react/agent"

const agent = createAgent({
  allow: (step) =>
    step.confirm
      ? window.confirm(`Compliance approval required:\n\n${step.confirm}`)
      : true,
})

Object.assign(window, { agent })

const unregister = registerTools(agent, {
  // Bridge allow already prompts for marked steps, so avoid prompting twice in WebMCP.
  allow: () => true,
})

if (import.meta.hot) {
  import.meta.hot.dispose(unregister)
}

export { agent }
