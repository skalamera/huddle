"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send, X, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import Image from "next/image"

interface Message {
  role: "user" | "assistant"
  content: string
}

interface GameplanData {
  year: number
  year_of?: string
  my_things?: string[]
  things_in?: string[]
  things_out?: string[]
  values?: string[]
  objectives?: Array<{
    text: string
    completed: boolean
    deadline?: string
    frequency?: { value: number; unit: string }
    subItems?: Array<{ text: string; completed: boolean }>
  }>
  financial_investments?: Array<{ name: string; goalAmount?: number; currentAmount?: number }> | string[]
  hobbies?: string[]
  health?: string[]
  helpful_quotes?: string[]
}

interface AIAssistantProps {
  gameplan: GameplanData
  initialOpen?: boolean
}

export function AIAssistant({ gameplan, initialOpen = false }: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(initialOpen)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hi! I'm your personal Huddle AI assistant. I'm deeply familiar with the yearly gameplans you add to Huddle, ensuring my coaching is always tailored to your specific vision. You can chat with me 24/7 by clicking the purple bubble at the bottom right of the Home tab. Whether you need career advice, personal development, or just a push to stay on track, I'm here to help you smash your goals!`,
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (initialOpen) {
      // Small delay to ensure component is fully mounted
      const timer = setTimeout(() => {
        setIsOpen(true)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [initialOpen])

  async function handleSend() {
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput("")
    setMessages((prev) => [...prev, { role: "user", content: userMessage }])
    setIsLoading(true)

    try {
      // Build context from gameplan
      const gameplanContext = `
Year: ${gameplan.year}
Year Theme: ${gameplan.year_of || "Not specified"}

My Things: ${(gameplan.my_things || []).join(", ") || "Not specified"}

Things In: ${(gameplan.things_in || []).join(", ") || "Not specified"}

Things Out: ${(gameplan.things_out || []).join(", ") || "Not specified"}

Values: ${(gameplan.values || []).join(", ") || "Not specified"}

Objectives:
${(gameplan.objectives || [])
  .map(
    (obj, idx) =>
      `${idx + 1}. ${obj.text}${obj.deadline ? ` (Deadline: ${obj.deadline})` : ""}${obj.completed ? " [COMPLETED]" : ""}${obj.subItems ? `\n   Sub-items: ${obj.subItems.map((si) => `${si.text}${si.completed ? " ✓" : ""}`).join(", ")}` : ""}`
  )
  .join("\n") || "None specified"}

Financial Investments: ${Array.isArray(gameplan.financial_investments)
  ? gameplan.financial_investments
      .map((inv) => (typeof inv === "string" ? inv : `${inv.name}${inv.goalAmount ? ` (Goal: $${inv.goalAmount})` : ""}`))
      .join(", ")
  : "Not specified"}

Hobbies: ${(gameplan.hobbies || []).join(", ") || "Not specified"}

Health Goals: ${(gameplan.health || []).join(", ") || "Not specified"}

Helpful Quotes:
${(gameplan.helpful_quotes || []).map((q) => `- ${q}`).join("\n") || "None"}
`

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=AIzaSyDHAkpE9n-5bT8iyImXDf03lpWEtmfKC20`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are a friendly, supportive AI life coach and career advisor helping someone achieve their personal goals. You have access to their complete ${gameplan.year} gameplan below.

IMPORTANT CONTEXT - Their Gameplan:
${gameplanContext}

Your role:
- Provide personalized advice based on their specific goals and values
- Help them stay motivated and on track
- Offer practical strategies for achieving their objectives
- Be encouraging, empathetic, and constructive
- Reference their gameplan when relevant
- Help with career advice, personal development, life coaching, and goal achievement

User's message: ${userMessage}

Respond in a conversational, supportive tone. Be specific and actionable. Reference their gameplan when it's relevant to the conversation.`,
                  },
                ],
              },
            ],
          }),
        }
      )

      if (!response.ok) {
        throw new Error("Failed to get AI response")
      }

      const data = await response.json()
      const assistantMessage =
        data.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, but I'm having trouble processing that right now. Could you try rephrasing your question?"

      setMessages((prev) => [...prev, { role: "assistant", content: assistantMessage }])
    } catch (error) {
      console.error("Error getting AI response:", error)
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I'm sorry, I encountered an error. Please try again in a moment.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-24 right-4 z-40">
        <Button
          onClick={() => setIsOpen(true)}
          className="gradient-primary text-white hover:opacity-90 shadow-lg rounded-full h-14 w-14 p-0"
          size="icon"
        >
          <Image
            src="/ai chat.svg"
            alt="Huddle AI Assistant"
            width={32}
            height={32}
            className="h-8 w-8"
          />
        </Button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-24 right-4 z-40 w-96 max-w-[calc(100vw-2rem)]">
      <Card className="shadow-2xl border-2 border-primary/30">
        <CardHeader className="pb-3 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-primary/20">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold text-gradient flex items-center gap-2">
              <Image
                src="/ai_chat_header.svg"
                alt="Huddle"
                width={28}
                height={28}
                className="h-7 w-7"
              />
              AI Assistant
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-96 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-slate-50 to-white">
            {messages.map((message, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-4 py-2",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  )}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg px-4 py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="p-4 border-t border-border">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me about your goals..."
                className="flex-1"
                disabled={isLoading}
              />
              <Button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="gradient-primary text-white hover:opacity-90"
                size="icon"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

