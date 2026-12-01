import { createChatHandler } from "../server/chat.ts"

export async function POST(request: Request): Promise<Response> {
  const handle = createChatHandler({
    apiKey: process.env.OPENAI_API_KEY ?? "",
    model: process.env.OPENAI_MODEL || "gpt-6-luna",
  })
  return handle(request)
}
