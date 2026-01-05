"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateQuotes, generateEmojis } from "@/lib/gemini"
import Image from "next/image"
import Link from "next/link"
import { BottomNavbar } from "@/components/navbar"

interface GameplanData {
  year: number
  year_of: string
  my_things: string[]
  things_in: string[]
  things_out: string[]
  values: string[]
  objectives: Array<{
    text: string
    completed: boolean
    deadline?: string
    frequency?: {
      value: number
      unit: 'day' | 'week' | 'month'
    }
    frequencyProgress?: {
      current: number
      periodStart: string
    }
    subItems?: Array<{
      text: string
      completed: boolean
    }>
  }>
  financial_investments: Array<{
    name: string
    goalAmount?: number
  }>
  hobbies: string[]
  health: string[]
  helpful_quotes: string[]
}

const STEPS = [
  "Year & Theme",
  "Objectives",
  "My Things",
  "In & Out",
  "Values",
  "Financial Investments",
  "Hobbies",
  "Health",
  "Helpful Quotes",
]

export const dynamic = 'force-dynamic'

function CreateGameplanPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { toast } = useToast()
  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [generatingQuotes, setGeneratingQuotes] = useState(false)
  
  const [data, setData] = useState<GameplanData>({
    year: parseInt(searchParams.get("year") || new Date().getFullYear().toString()),
    year_of: "",
    my_things: [""],
    things_in: [""],
    things_out: [""],
    values: [""],
    objectives: [{ text: "", completed: false, subItems: [{ text: "", completed: false }] }],
    financial_investments: [{ name: "" }],
    hobbies: [""],
    health: [""],
    helpful_quotes: [""],
  })

  const [tempInputs, setTempInputs] = useState<Record<string, string[]>>({
    my_things: [""],
    things_in: [""],
    things_out: [""],
    values: [""],
    financial_investments: [""],
    hobbies: [""],
    health: [""],
    helpful_quotes: [""],
  })

  const [financialInvestmentGoals, setFinancialInvestmentGoals] = useState<Record<number, number>>({})

  useEffect(() => {
    async function checkAuth() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
      }
    }
    checkAuth()
  }, [router])

  function updateArrayField(field: keyof typeof tempInputs, index: number, value: string) {
    const newArray = [...tempInputs[field]]
    newArray[index] = value
    setTempInputs({ ...tempInputs, [field]: newArray })
  }

  function addArrayItem(field: keyof typeof tempInputs) {
    setTempInputs({ ...tempInputs, [field]: [...tempInputs[field], ""] })
  }

  function removeArrayItem(field: keyof typeof tempInputs, index: number) {
    const newArray = tempInputs[field].filter((_, i) => i !== index)
    setTempInputs({ ...tempInputs, [field]: newArray.length > 0 ? newArray : [""] })
  }

  function handlePaste(field: keyof typeof tempInputs, e: React.ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    e.preventDefault()
    const pastedText = e.clipboardData.getData('text')
    
    // Check if the pasted text contains commas
    if (pastedText.includes(',')) {
      // Split by comma and clean up each value
      const parsedValues = pastedText
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
      
      if (parsedValues.length > 0) {
        // Replace current inputs with parsed values
        setTempInputs({ ...tempInputs, [field]: parsedValues })
        toast({
          title: "Pasted",
          description: `Added ${parsedValues.length} item${parsedValues.length > 1 ? 's' : ''} from comma-separated values.`,
        })
      }
    } else {
      // If no commas, just paste normally into the current field
      const target = e.currentTarget as HTMLInputElement | HTMLTextAreaElement
      const start = target.selectionStart || 0
      const end = target.selectionEnd || 0
      const currentValue = tempInputs[field][0] || ""
      const newValue = currentValue.substring(0, start) + pastedText + currentValue.substring(end)
      updateArrayField(field, 0, newValue)
    }
  }

  function updateObjective(index: number, field: string, value: any) {
    const newObjectives = [...data.objectives]
    if (field === "text") {
      newObjectives[index] = { ...newObjectives[index], text: value }
    } else if (field === "deadline") {
      newObjectives[index] = { ...newObjectives[index], deadline: value }
    } else if (field === "frequency") {
      newObjectives[index] = { ...newObjectives[index], frequency: value }
    } else if (field === "subItems") {
      newObjectives[index] = { ...newObjectives[index], subItems: value }
    }
    setData({ ...data, objectives: newObjectives })
  }

  function addSubItem(objectiveIndex: number) {
    const newObjectives = [...data.objectives]
    const currentSubItems = newObjectives[objectiveIndex].subItems || []
    newObjectives[objectiveIndex] = {
      ...newObjectives[objectiveIndex],
      subItems: [...currentSubItems, { text: "", completed: false }],
    }
    setData({ ...data, objectives: newObjectives })
  }

  function removeSubItem(objectiveIndex: number, subItemIndex: number) {
    const newObjectives = [...data.objectives]
    const currentSubItems = newObjectives[objectiveIndex].subItems || []
    newObjectives[objectiveIndex] = {
      ...newObjectives[objectiveIndex],
      subItems: currentSubItems.filter((_, i) => i !== subItemIndex),
    }
    setData({ ...data, objectives: newObjectives })
  }

  function updateSubItem(objectiveIndex: number, subItemIndex: number, text: string) {
    const newObjectives = [...data.objectives]
    const currentSubItems = [...(newObjectives[objectiveIndex].subItems || [])]
    currentSubItems[subItemIndex] = { ...currentSubItems[subItemIndex], text }
    newObjectives[objectiveIndex] = {
      ...newObjectives[objectiveIndex],
      subItems: currentSubItems,
    }
    setData({ ...data, objectives: newObjectives })
  }

  function addObjective() {
    setData({
      ...data,
      objectives: [...data.objectives, { text: "", completed: false }],
    })
  }

  function removeObjective(index: number) {
    setData({
      ...data,
      objectives: data.objectives.filter((_, i) => i !== index),
    })
  }

  async   function handleNext() {
    // Save current step data
    if (currentStep === 0) {
      // Year & Theme - already saved
    } else if (currentStep === 1) {
      // Objectives - already saved
    } else if (currentStep === 2) {
      setData({ ...data, my_things: tempInputs.my_things.filter((t) => t.trim()) })
    } else if (currentStep === 3) {
      setData({
        ...data,
        things_in: tempInputs.things_in.filter((t) => t.trim()),
        things_out: tempInputs.things_out.filter((t) => t.trim()),
      })
    } else if (currentStep === 4) {
      setData({ ...data, values: tempInputs.values.filter((v) => v.trim()) })
    } else if (currentStep === 5) {
      setData({
        ...data,
        financial_investments: tempInputs.financial_investments
          .filter((f) => f.trim())
          .map((name, index) => {
            const goalAmount = financialInvestmentGoals[index]
            return {
              name: name.trim(),
              ...(goalAmount ? { goalAmount } : {}),
            }
          }),
      })
    } else if (currentStep === 6) {
      setData({ ...data, hobbies: tempInputs.hobbies.filter((h) => h.trim()) })
    } else if (currentStep === 7) {
      setData({ ...data, health: tempInputs.health.filter((h) => h.trim()) })
    } else if (currentStep === 8) {
      setData({
        ...data,
        helpful_quotes: tempInputs.helpful_quotes.filter((q) => q.trim()),
      })
    }

    if (currentStep === STEPS.length - 1) {
      await handleSubmit()
    } else {
      setCurrentStep(currentStep + 1)
    }
  }

  async function generateAIQuotes() {
    setGeneratingQuotes(true)
    try {
      const context = `
Year: ${data.year}
Year Theme: ${data.year_of || "Not specified"}
My Things: ${data.my_things.filter(t => t.trim()).join(", ") || "Not specified"}
Things In: ${data.things_in.filter(t => t.trim()).join(", ") || "Not specified"}
Things Out: ${data.things_out.filter(t => t.trim()).join(", ") || "Not specified"}
Values: ${data.values.filter(v => v.trim()).join(", ") || "Not specified"}
Objectives: ${data.objectives.filter(o => o.text.trim()).map((o) => o.text).join(", ") || "Not specified"}
Financial Investments: ${data.financial_investments.map(f => f.name).join(", ") || "Not specified"}
Hobbies: ${data.hobbies.filter(h => h.trim()).join(", ") || "Not specified"}
Health: ${data.health.filter(h => h.trim()).join(", ") || "Not specified"}
`

      const quotes = await generateQuotes(context)
      if (quotes && quotes.length > 0) {
        setTempInputs({
          ...tempInputs,
          helpful_quotes: quotes,
        })
        toast({
          title: "Success",
          description: "AI quotes generated! Review and edit as needed.",
        })
      } else {
        throw new Error("No quotes generated")
      }
    } catch (error) {
      console.error("Quote generation error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate quotes. Please try again.",
        variant: "destructive",
      })
    }
    setGeneratingQuotes(false)
  }

  async function handleSubmit() {
    setLoading(true)

    // Final data preparation
    const finalData = {
      ...data,
      helpful_quotes: tempInputs.helpful_quotes.filter((q) => q.trim()),
      financial_investments: tempInputs.financial_investments
        .filter((f) => f.trim())
        .map((name, index) => {
          const goalAmount = financialInvestmentGoals[index]
          return {
            name: name.trim(),
            ...(goalAmount ? { goalAmount } : {}),
          }
        }),
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push("/auth/login")
      return
    }

    // Generate emojis for all sections
    const emojiMap: Record<string, Record<string, string>> = {}
    const sections = [
      { key: 'my_things', items: finalData.my_things.filter(t => t.trim()) },
      { key: 'things_in', items: finalData.things_in.filter(t => t.trim()) },
      { key: 'things_out', items: finalData.things_out.filter(t => t.trim()) },
      { key: 'values', items: finalData.values.filter(v => v.trim()) },
      { key: 'financial_investments', items: finalData.financial_investments.map(f => f.name) },
      { key: 'hobbies', items: finalData.hobbies.filter(h => h.trim()) },
      { key: 'health', items: finalData.health.filter(h => h.trim()) },
    ]

    for (const section of sections) {
      if (section.items.length > 0) {
        try {
          const sectionEmojis = await generateEmojis(section.items)
          emojiMap[section.key] = sectionEmojis
        } catch (error) {
          console.error(`Error generating emojis for ${section.key}:`, error)
        }
      }
    }

    const { error } = await supabase.from("gameplans").insert({
      user_id: user.id,
      year: finalData.year,
      year_of: finalData.year_of,
      my_things: finalData.my_things,
      things_in: finalData.things_in,
      things_out: finalData.things_out,
      values: finalData.values,
      objectives: finalData.objectives,
      financial_investments: finalData.financial_investments,
      hobbies: finalData.hobbies,
      health: finalData.health,
      helpful_quotes: finalData.helpful_quotes,
      emojis: emojiMap,
    })

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Gameplan created successfully!",
      })
      router.push("/dashboard")
    }

    setLoading(false)
  }

  function renderStep() {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                type="number"
                value={data.year}
                onChange={(e) => setData({ ...data, year: parseInt(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="year_of">{data.year} IS THE YEAR OF:</Label>
              <Textarea
                id="year_of"
                placeholder="Getting physically fit, excelling at work..."
                value={data.year_of}
                onChange={(e) => setData({ ...data, year_of: e.target.value })}
                rows={4}
              />
            </div>
          </div>
        )

      case 1:
        return (
          <div className="space-y-4">
            <Label>OBJECTIVES</Label>
            <p className="text-sm text-muted-foreground">Add sub-items to break down objectives into actionable steps</p>
            {data.objectives.map((obj, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <Input
                    value={obj.text}
                    onChange={(e) => updateObjective(index, "text", e.target.value)}
                    placeholder="e.g., Going to gym consistently"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      value={obj.deadline || ""}
                      onChange={(e) => updateObjective(index, "deadline", e.target.value)}
                      placeholder="Deadline (optional)"
                    />
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="1"
                        value={obj.frequency?.value || ""}
                        onChange={(e) => {
                          const val = parseInt(e.target.value)
                          if (!isNaN(val) && val > 0) {
                            updateObjective(index, "frequency", {
                              value: val,
                              unit: obj.frequency?.unit || "week"
                            })
                          } else if (e.target.value === "") {
                            updateObjective(index, "frequency", undefined)
                          }
                        }}
                        placeholder="Frequency"
                        className="w-20"
                      />
                      <Select
                        value={obj.frequency?.unit || ""}
                        onValueChange={(value: 'day' | 'week' | 'month') => {
                          if (obj.frequency?.value) {
                            updateObjective(index, "frequency", {
                              value: obj.frequency.value,
                              unit: value
                            })
                          }
                        }}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Unit" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="day">x/day</SelectItem>
                          <SelectItem value="week">x/week</SelectItem>
                          <SelectItem value="month">x/month</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                        {/* Sub-items */}
                        {obj.subItems && obj.subItems.length > 0 && (
                          <div className="ml-4 space-y-2 border-l-2 border-primary/20 pl-4">
                      <p className="text-sm font-medium text-muted-foreground">Sub-items:</p>
                      {obj.subItems.map((subItem, subIndex) => (
                        <div key={subIndex} className="flex gap-2">
                          <Input
                            value={subItem.text}
                            onChange={(e) => updateSubItem(index, subIndex, e.target.value)}
                            placeholder="e.g., minimum 3 days/week"
                            className="text-sm"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeSubItem(index, subIndex)}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSubItem(index)}
                    >
                      Add Sub-item
                    </Button>
                    {data.objectives.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => removeObjective(index)}
                      >
                        Remove Objective
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
            <Button type="button" variant="outline" onClick={addObjective}>
              Add Objective
            </Button>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <Label>MY THINGS</Label>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
            {tempInputs.my_things.map((item, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => updateArrayField("my_things", index, e.target.value)}
                  onPaste={(e) => index === 0 && handlePaste("my_things", e)}
                  placeholder="e.g., Family, Investing, Career"
                />
                {tempInputs.my_things.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeArrayItem("my_things", index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => addArrayItem("my_things")}>
              Add Item
            </Button>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <Label>IN</Label>
              <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
              {tempInputs.things_in.map((item, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={item}
                    onChange={(e) => updateArrayField("things_in", index, e.target.value)}
                    onPaste={(e) => index === 0 && handlePaste("things_in", e)}
                    placeholder="e.g., Waking up earlier, Dating"
                  />
                  {tempInputs.things_in.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => removeArrayItem("things_in", index)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => addArrayItem("things_in")}>
                Add Item
              </Button>
            </div>

            <div className="space-y-4">
              <Label>OUT</Label>
              <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
              {tempInputs.things_out.map((item, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={item}
                    onChange={(e) => updateArrayField("things_out", index, e.target.value)}
                    onPaste={(e) => index === 0 && handlePaste("things_out", e)}
                    placeholder="e.g., Being a perfectionist, Vaping"
                  />
                  {tempInputs.things_out.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => removeArrayItem("things_out", index)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => addArrayItem("things_out")}>
                Add Item
              </Button>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <Label>VALUES</Label>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
            {tempInputs.values.map((item, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => updateArrayField("values", index, e.target.value)}
                  onPaste={(e) => index === 0 && handlePaste("values", e)}
                  placeholder="e.g., Loyalty, Curiosity, Family"
                />
                {tempInputs.values.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeArrayItem("values", index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => addArrayItem("values")}>
              Add Value
            </Button>
          </div>
        )

      case 5:
        return (
          <div className="space-y-4">
            <Label>FINANCIAL INVESTMENTS</Label>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
            {tempInputs.financial_investments.map((item, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <Input
                    value={item}
                    onChange={(e) =>
                      updateArrayField("financial_investments", index, e.target.value)
                    }
                    onPaste={(e) => index === 0 && handlePaste("financial_investments", e)}
                    placeholder="e.g., Equities, Index funds, BTC"
                  />
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Label htmlFor={`goal-${index}`} className="text-xs text-muted-foreground">
                        Goal Amount (optional)
                      </Label>
                      <Input
                        id={`goal-${index}`}
                        type="number"
                        min="0"
                        step="0.01"
                        value={financialInvestmentGoals[index] || ""}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value)
                          if (!isNaN(val) && val >= 0) {
                            setFinancialInvestmentGoals({ ...financialInvestmentGoals, [index]: val })
                          } else if (e.target.value === "") {
                            const newGoals = { ...financialInvestmentGoals }
                            delete newGoals[index]
                            setFinancialInvestmentGoals(newGoals)
                          }
                        }}
                        placeholder="e.g., 10000"
                        className="mt-1"
                      />
                    </div>
                    {tempInputs.financial_investments.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          removeArrayItem("financial_investments", index)
                          const newGoals = { ...financialInvestmentGoals }
                          delete newGoals[index]
                          // Reindex remaining goals
                          const reindexedGoals: Record<number, number> = {}
                          Object.keys(newGoals).forEach((key) => {
                            const keyNum = parseInt(key)
                            if (keyNum > index) {
                              reindexedGoals[keyNum - 1] = newGoals[keyNum]
                            } else if (keyNum < index) {
                              reindexedGoals[keyNum] = newGoals[keyNum]
                            }
                          })
                          setFinancialInvestmentGoals(reindexedGoals)
                        }}
                        className="mt-6"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => addArrayItem("financial_investments")}
            >
              Add Investment
            </Button>
          </div>
        )

      case 6:
        return (
          <div className="space-y-4">
            <Label>HOBBIES</Label>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
            {tempInputs.hobbies.map((item, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => updateArrayField("hobbies", index, e.target.value)}
                  onPaste={(e) => index === 0 && handlePaste("hobbies", e)}
                  placeholder="e.g., Racing, Producing music"
                />
                {tempInputs.hobbies.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeArrayItem("hobbies", index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => addArrayItem("hobbies")}>
              Add Hobby
            </Button>
          </div>
        )

      case 7:
        return (
          <div className="space-y-4">
            <Label>HEALTH</Label>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple items at once</p>
            {tempInputs.health.map((item, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => updateArrayField("health", index, e.target.value)}
                  onPaste={(e) => index === 0 && handlePaste("health", e)}
                  placeholder="e.g., Gym, Better diet, Stop vaping"
                />
                {tempInputs.health.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeArrayItem("health", index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => addArrayItem("health")}>
              Add Health Goal
            </Button>
          </div>
        )

      case 8:
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>HELPFUL QUOTES</Label>
              <Button
                type="button"
                variant="outline"
                onClick={generateAIQuotes}
                disabled={generatingQuotes}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                {generatingQuotes ? "Generating..." : "Generate AI Quotes"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">Tip: Paste comma-separated values to add multiple quotes at once</p>
            {tempInputs.helpful_quotes.map((quote, index) => (
              <div key={index} className="flex gap-2">
                <Textarea
                  value={quote}
                  onChange={(e) => updateArrayField("helpful_quotes", index, e.target.value)}
                  onPaste={(e) => index === 0 && handlePaste("helpful_quotes", e)}
                  placeholder="e.g., Progress over perfection"
                  rows={2}
                />
                {tempInputs.helpful_quotes.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeArrayItem("helpful_quotes", index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => addArrayItem("helpful_quotes")}
            >
              Add Quote
            </Button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 pb-20">
      <div className="container mx-auto max-w-2xl px-4">
        <div className="mb-6 flex justify-center">
          <Link href="/dashboard">
            <Image
              src="/logo.svg"
              alt="Huddle Logo"
              width={80}
              height={80}
              className="h-20 w-20 cursor-pointer hover:opacity-80 transition-opacity"
            />
          </Link>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Create {data.year} Gameplan</CardTitle>
            <CardDescription>
              Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep]}
            </CardDescription>
                <div className="mt-4 flex gap-2">
                  {STEPS.map((step, index) => (
                    <div
                      key={index}
                      className={`h-2 flex-1 rounded transition-all ${
                        index <= currentStep ? "gradient-primary shadow-sm" : "bg-muted"
                      }`}
                    />
                  ))}
                </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderStep()}

            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                disabled={currentStep === 0}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>
              <Button
                type="button"
                onClick={handleNext}
                disabled={loading}
                className="gradient-primary text-white hover:opacity-90 shadow-md"
              >
                {currentStep === STEPS.length - 1 ? (
                  "Create Gameplan"
                ) : (
                  <>
                    Next
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <BottomNavbar />
    </div>
  )
}

export default function CreateGameplanPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    }>
      <CreateGameplanPageContent />
    </Suspense>
  )
}

