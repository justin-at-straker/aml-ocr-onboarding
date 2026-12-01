import { Readable } from "node:stream"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import { createChatHandler } from "./server/chat.ts"

function chatApi(): Plugin {
  return {
    name: "aml-ocr-chat-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "")
      const handle = createChatHandler({
        apiKey: env.OPENAI_API_KEY,
        model: env.OPENAI_MODEL || "gpt-6-luna",
      })

      server.middlewares.use("/api/chat", async (req, res) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) {
            chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk)
          }
          const body = Buffer.concat(chunks).toString("utf8")
          const response = await handle(
            new Request("http://localhost/api/chat", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body,
            })
          )
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          if (response.body) {
            Readable.fromWeb(response.body as never).pipe(res)
          } else {
            res.end()
          }
        } catch (error) {
          res.statusCode = 500
          res.setHeader("content-type", "application/json")
          res.end(JSON.stringify({ error: String(error) }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), react(), chatApi()],
})
