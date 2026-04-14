"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { ArrowLeft, Edit2, Save, X, Calendar, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import { generateEmojis, generateQuotes } from "@/lib/gemini"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { BottomNavbar } from "@/components/navbar"
import { mockGameplans } from "@/lib/mock-data"

export const dynamic = 'force-dynamic'

interface Objective {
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
}

interface Gameplan {
  id: string
  year: number
  year_of?: string
  my_things?: string[]
  things_in?: string[]
  things_out?: string[]
  values?: string[]
  objectives?: Objective[]
  financial_investments?: Array<{
    name: string
    goalAmount?: number
    currentAmount?: number
  }>
  hobbies?: string[]
  health?: string[]
  helpful_quotes?: string[]
  emojis?: Record<string, Record<string, string>>
}

export default function GameplanPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [gameplan, setGameplan] = useState<Gameplan | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editData, setEditData] = useState<Gameplan | null>(null)
  const [emojis, setEmojis] = useState<Record<string, Record<string, string>>>({})
  const [financialAmountInputs, setFinancialAmountInputs] = useState<Record<number, string>>({})

  useEffect(() => {
    async function loadGameplan() {
      // Check if demo mode is active
      const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
      
      if (isDemoMode) {
        // Load mock data
        const storedGameplans = sessionStorage.getItem("demoGameplans")
        if (storedGameplans) {
          const gameplans = JSON.parse(storedGameplans)
          const gameplan = gameplans.find((gp: any) => gp.id === params.id)
          if (gameplan) {
            setGameplan(gameplan)
            setEditData(gameplan)
            if (gameplan.emojis) {
              setEmojis(gameplan.emojis)
            }
          } else {
            router.push("/dashboard")
          }
        } else {
          router.push("/dashboard")
        }
        setLoading(false)
        return
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }

      const { data, error } = await supabase
        .from("gameplans")
        .select("*")
        .eq("id", params.id)
        .single()

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        })
        router.push("/dashboard")
      } else {
        // Parse financial_investments if they're JSON strings
        const parsedData = {
          ...data,
          financial_investments: (data.financial_investments || []).map((item: any) => {
            if (typeof item === 'string') {
              // Try to parse JSON string
              try {
                const parsed = JSON.parse(item)
                if (parsed && typeof parsed === 'object' && parsed.name) {
                  return parsed
                }
              } catch (e) {
                // If parsing fails, it's just a plain string
                return item
              }
            }
            return item
          })
        }
        
        setGameplan(parsedData)
        setEditData(parsedData)
        
        // Load or generate emojis
        if (parsedData.emojis) {
          setEmojis(parsedData.emojis)
        } else {
          // Generate emojis if not stored
          generateEmojisForGameplan(parsedData)
        }
      }

      setLoading(false)
    }

    loadGameplan()
  }, [params.id, router, toast])

  async function toggleObjective(index: number) {
    if (!gameplan || !gameplan.objectives) return

    const newObjectives = [...gameplan.objectives]
    newObjectives[index] = {
      ...newObjectives[index],
      completed: !newObjectives[index].completed,
    }

    const updatedGameplan = { ...gameplan, objectives: newObjectives }
    setGameplan(updatedGameplan)

    const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
    
    if (isDemoMode) {
      // Update mock data in sessionStorage
      const storedGameplans = sessionStorage.getItem("demoGameplans")
      if (storedGameplans) {
        const gameplans = JSON.parse(storedGameplans)
        const gameplanIndex = gameplans.findIndex((gp: any) => gp.id === gameplan.id)
        if (gameplanIndex !== -1) {
          gameplans[gameplanIndex].objectives = newObjectives
          sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
        }
      }
      toast({
        title: "Updated",
        description: "Progress saved! (Demo Mode)",
      })
      return
    }

    const { error } = await supabase
      .from("gameplans")
      .update({ objectives: newObjectives })
      .eq("id", gameplan.id)

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
      // Revert on error
      setGameplan(gameplan)
    } else {
      toast({
        title: "Updated",
        description: "Progress saved!",
      })
    }
  }

  async function toggleSubItem(objectiveIndex: number, subItemIndex: number) {
    if (!gameplan || !gameplan.objectives) return

    const newObjectives = [...gameplan.objectives]
    const objective = newObjectives[objectiveIndex]
    const subItems = [...(objective.subItems || [])]
    
    subItems[subItemIndex] = {
      ...subItems[subItemIndex],
      completed: !subItems[subItemIndex].completed,
    }

    newObjectives[objectiveIndex] = {
      ...objective,
      subItems: subItems,
    }

    const updatedGameplan = { ...gameplan, objectives: newObjectives }
    setGameplan(updatedGameplan)

    const { error } = await supabase
      .from("gameplans")
      .update({ objectives: newObjectives })
      .eq("id", gameplan.id)

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
      // Revert on error
      setGameplan(gameplan)
    } else {
      toast({
        title: "Updated",
        description: "Progress saved!",
      })
    }
  }

  async function updateFinancialProgress(index: number, newAmount: number) {
    if (!gameplan || !gameplan.financial_investments) return

    const newInvestments = [...gameplan.financial_investments].map((item, i) => {
      if (i !== index) return item
      
      // Parse item if needed
      let parsedItem = item
      if (typeof item === 'string') {
        try {
          const parsed = JSON.parse(item)
          if (parsed && typeof parsed === 'object' && parsed.name) {
            parsedItem = parsed
          } else {
            parsedItem = { name: item }
          }
        } catch (e) {
          parsedItem = { name: item }
        }
      }
      
      return {
        ...parsedItem,
        currentAmount: newAmount,
      }
    })

    const updatedGameplan = { ...gameplan, financial_investments: newInvestments }
    setGameplan(updatedGameplan)

    const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
    
    if (isDemoMode) {
      // Update mock data in sessionStorage
      const storedGameplans = sessionStorage.getItem("demoGameplans")
      if (storedGameplans) {
        const gameplans = JSON.parse(storedGameplans)
        const gameplanIndex = gameplans.findIndex((gp: any) => gp.id === gameplan.id)
        if (gameplanIndex !== -1) {
          gameplans[gameplanIndex].financial_investments = newInvestments
          sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
        }
      }
      toast({
        title: "Updated",
        description: "Progress saved! (Demo Mode)",
      })
      return
    }

    const { error } = await supabase
      .from("gameplans")
      .update({ financial_investments: newInvestments })
      .eq("id", gameplan.id)

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
      // Revert on error
      setGameplan(gameplan)
    } else {
      toast({
        title: "Updated",
        description: "Progress saved!",
      })
    }
  }

  async function handleSave() {
    if (!editData) return

    setLoading(true)
    
    // Filter out empty items before saving
    const cleanedData = {
      ...editData,
      my_things: (editData.my_things || []).filter((t: string) => t.trim()),
      things_in: (editData.things_in || []).filter((t: string) => t.trim()),
      things_out: (editData.things_out || []).filter((t: string) => t.trim()),
      values: (editData.values || []).filter((v: string) => v.trim()),
      hobbies: (editData.hobbies || []).filter((h: string) => h.trim()),
      health: (editData.health || []).filter((h: string) => h.trim()),
      helpful_quotes: (editData.helpful_quotes || []).filter((q: string) => q.trim()),
      financial_investments: (editData.financial_investments || []).filter((f: any) => {
        const name = typeof f === 'string' ? f : f?.name
        return name && name.trim()
      }),
    }
    
    // Regenerate emojis for all sections
    const emojiMap: Record<string, Record<string, string>> = {}
    const sections = [
      { key: 'my_things', items: cleanedData.my_things || [] },
      { key: 'things_in', items: cleanedData.things_in || [] },
      { key: 'things_out', items: cleanedData.things_out || [] },
      { key: 'values', items: cleanedData.values || [] },
      { key: 'financial_investments', items: (cleanedData.financial_investments || []).map((item: any) => typeof item === 'string' ? item : item.name) },
      { key: 'hobbies', items: cleanedData.hobbies || [] },
      { key: 'health', items: cleanedData.health || [] },
    ]

    try {
      for (const section of sections) {
        if (section.items.length > 0) {
          const sectionEmojis = await generateEmojis(section.items)
          emojiMap[section.key] = sectionEmojis
        }
      }
      setEmojis(emojiMap)
    } catch (error) {
      console.error("Error generating emojis:", error)
      toast({
        title: "Warning",
        description: "Failed to regenerate some emojis, but gameplan will still be saved.",
        variant: "default",
      })
    }
    
    const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
    
    if (isDemoMode) {
      // Update mock data in sessionStorage
      const storedGameplans = sessionStorage.getItem("demoGameplans")
      if (storedGameplans) {
        const gameplans = JSON.parse(storedGameplans)
        const index = gameplans.findIndex((gp: any) => gp.id === cleanedData.id)
        if (index !== -1) {
          gameplans[index] = { ...cleanedData, emojis: emojiMap }
          sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
          setGameplan({ ...cleanedData, emojis: emojiMap })
          setEditing(false)
          toast({
            title: "Success",
            description: "Gameplan updated! (Demo Mode)",
          })
        }
      }
      setLoading(false)
      return
    }

    const { error } = await supabase
      .from("gameplans")
      .update({
        year_of: cleanedData.year_of,
        my_things: cleanedData.my_things,
        things_in: cleanedData.things_in,
        things_out: cleanedData.things_out,
        values: cleanedData.values,
        objectives: cleanedData.objectives,
        financial_investments: cleanedData.financial_investments,
        hobbies: cleanedData.hobbies,
        health: cleanedData.health,
        helpful_quotes: cleanedData.helpful_quotes,
        emojis: emojiMap,
      })
      .eq("id", cleanedData.id)

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } else {
      setGameplan({ ...cleanedData, emojis: emojiMap })
      setEditing(false)
      toast({
        title: "Success",
        description: "Gameplan updated!",
      })
    }

    setLoading(false)
  }

  function getProgressPercentage() {
    if (!gameplan || !gameplan.objectives || gameplan.objectives.length === 0) return 0
    const completed = gameplan.objectives.filter((obj) => obj.completed).length
    return Math.round((completed / gameplan.objectives.length) * 100)
  }

  function getDaysUntilDeadline(deadline?: string) {
    if (!deadline) return null
    const today = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  async function generateEmojisForGameplan(gp: Gameplan) {
    try {
      const emojiMap: Record<string, Record<string, string>> = {}
      
      // Generate emojis for each section
      const sections = [
        { key: 'my_things', items: gp.my_things || [] },
        { key: 'things_in', items: gp.things_in || [] },
        { key: 'things_out', items: gp.things_out || [] },
        { key: 'values', items: gp.values || [] },
        { key: 'financial_investments', items: (gp.financial_investments || []).map((item: any) => typeof item === 'string' ? item : item.name) },
        { key: 'hobbies', items: gp.hobbies || [] },
        { key: 'health', items: gp.health || [] },
      ]

      for (const section of sections) {
        if (section.items.length > 0) {
          const sectionEmojis = await generateEmojis(section.items)
          emojiMap[section.key] = sectionEmojis
        }
      }

      setEmojis(emojiMap)
      
      // Save emojis to database
      if (gp.id) {
        await supabase
          .from("gameplans")
          .update({ emojis: emojiMap })
          .eq("id", gp.id)
      }
    } catch (error) {
      console.error("Error generating emojis:", error)
    }
  }

  function getEmoji(section: string, item: string): string {
    return emojis[section]?.[item] || "✔️"
  }

  if (loading && !gameplan) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  if (!gameplan) return null

  const progress = getProgressPercentage()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 pb-20">
      <div className="container mx-auto max-w-4xl px-4">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
                <Image
                  src="/icon.svg"
                  alt="Huddle Logo"
                  width={48}
                  height={48}
                  className="h-12 w-12"
                />
            <Button variant="outline" onClick={() => router.push("/dashboard")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
          <Button
            variant={editing ? "outline" : "default"}
            onClick={() => {
              if (editing) {
                setEditData(gameplan)
                setEditing(false)
              } else {
                setEditing(true)
              }
            }}
          >
            {editing ? (
              <>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </>
            ) : (
              <>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </>
            )}
          </Button>
        </div>

        {/* Progress Card */}
        <Card className="mb-6 border-primary/30 bg-gradient-accent shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl text-gradient">{gameplan.year} Gameplan</CardTitle>
            {gameplan.year_of && (
              <CardDescription className="text-lg">{gameplan.year_of}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Overall Progress</span>
                <span className="font-bold text-primary">{progress}%</span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full gradient-primary transition-all duration-500 shadow-sm"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {gameplan.objectives?.filter((obj) => obj.completed).length || 0} of{" "}
                {gameplan.objectives?.length || 0} objectives completed
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        {editing ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Edit Gameplan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>{gameplan.year} IS THE YEAR OF:</Label>
                  <Textarea
                    value={editData?.year_of || ""}
                    onChange={(e) =>
                      setEditData({ ...editData!, year_of: e.target.value })
                    }
                    rows={3}
                  />
                </div>

                {/* Objectives */}
                <div className="space-y-4">
                  <Label>OBJECTIVES</Label>
                  <p className="text-sm text-muted-foreground">Add sub-items to break down objectives into actionable steps</p>
                  {(editData?.objectives || []).map((obj, index) => (
                    <Card key={index} className="p-4">
                      <div className="space-y-3">
                        <Input
                          value={obj.text}
                          onChange={(e) => {
                            const newObjectives = [...(editData?.objectives || [])]
                            newObjectives[index] = { ...newObjectives[index], text: e.target.value }
                            setEditData({ ...editData!, objectives: newObjectives })
                          }}
                          placeholder="e.g., Going to gym consistently"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            type="date"
                            value={obj.deadline || ""}
                            onChange={(e) => {
                              const newObjectives = [...(editData?.objectives || [])]
                              newObjectives[index] = { ...newObjectives[index], deadline: e.target.value }
                              setEditData({ ...editData!, objectives: newObjectives })
                            }}
                            placeholder="Deadline (optional)"
                          />
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              min="1"
                              value={obj.frequency?.value || ""}
                              onChange={(e) => {
                                const val = parseInt(e.target.value)
                                const newObjectives = [...(editData?.objectives || [])]
                                if (!isNaN(val) && val > 0) {
                                  newObjectives[index] = {
                                    ...newObjectives[index],
                                    frequency: {
                                      value: val,
                                      unit: obj.frequency?.unit || "week"
                                    }
                                  }
                                } else if (e.target.value === "") {
                                  newObjectives[index] = { ...newObjectives[index], frequency: undefined }
                                }
                                setEditData({ ...editData!, objectives: newObjectives })
                              }}
                              placeholder="Frequency"
                              className="w-20"
                            />
                            <Select
                              value={obj.frequency?.unit || ""}
                              onValueChange={(value: 'day' | 'week' | 'month') => {
                                const newObjectives = [...(editData?.objectives || [])]
                                if (obj.frequency?.value) {
                                  newObjectives[index] = {
                                    ...newObjectives[index],
                                    frequency: {
                                      value: obj.frequency.value,
                                      unit: value
                                    }
                                  }
                                  setEditData({ ...editData!, objectives: newObjectives })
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
                                  onChange={(e) => {
                                    const newObjectives = [...(editData?.objectives || [])]
                                    const newSubItems = [...(newObjectives[index].subItems || [])]
                                    newSubItems[subIndex] = { ...newSubItems[subIndex], text: e.target.value }
                                    newObjectives[index] = { ...newObjectives[index], subItems: newSubItems }
                                    setEditData({ ...editData!, objectives: newObjectives })
                                  }}
                                  placeholder="e.g., minimum 3 days/week"
                                  className="text-sm"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const newObjectives = [...(editData?.objectives || [])]
                                    const newSubItems = (newObjectives[index].subItems || []).filter((_, i) => i !== subIndex)
                                    newObjectives[index] = { ...newObjectives[index], subItems: newSubItems }
                                    setEditData({ ...editData!, objectives: newObjectives })
                                  }}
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
                            onClick={() => {
                              const newObjectives = [...(editData?.objectives || [])]
                              const currentSubItems = newObjectives[index].subItems || []
                              newObjectives[index] = {
                                ...newObjectives[index],
                                subItems: [...currentSubItems, { text: "", completed: false }],
                              }
                              setEditData({ ...editData!, objectives: newObjectives })
                            }}
                          >
                            Add Sub-item
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              const newObjectives = (editData?.objectives || []).filter((_, i) => i !== index)
                              // Keep at least one empty objective if removing the last one
                              setEditData({ 
                                ...editData!, 
                                objectives: newObjectives.length > 0 ? newObjectives : [{ text: "", completed: false }]
                              })
                            }}
                          >
                            Remove Objective
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        objectives: [...(editData?.objectives || []), { text: "", completed: false }],
                      })
                    }}
                  >
                    Add Objective
                  </Button>
                </div>

                <div className="space-y-4">
                  <Label>MY THINGS</Label>
                  {(editData?.my_things || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newThings = [...(editData?.my_things || [])]
                          newThings[index] = e.target.value
                          setEditData({ ...editData!, my_things: newThings })
                        }}
                        placeholder="e.g., Family, Investing, Career"
                      />
                      {(editData?.my_things || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newThings = (editData?.my_things || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, my_things: newThings.length > 0 ? newThings : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        my_things: [...(editData?.my_things || []), ""],
                      })
                    }}
                  >
                    Add Item
                  </Button>
                </div>

                <div className="space-y-4">
                  <Label>IN</Label>
                  {(editData?.things_in || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newIn = [...(editData?.things_in || [])]
                          newIn[index] = e.target.value
                          setEditData({ ...editData!, things_in: newIn })
                        }}
                        placeholder="e.g., Waking up earlier, Dating"
                      />
                      {(editData?.things_in || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newIn = (editData?.things_in || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, things_in: newIn.length > 0 ? newIn : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        things_in: [...(editData?.things_in || []), ""],
                      })
                    }}
                  >
                    Add Item
                  </Button>
                </div>

                <div className="space-y-4">
                  <Label>OUT</Label>
                  {(editData?.things_out || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newOut = [...(editData?.things_out || [])]
                          newOut[index] = e.target.value
                          setEditData({ ...editData!, things_out: newOut })
                        }}
                        placeholder="e.g., Being a perfectionist, Vaping"
                      />
                      {(editData?.things_out || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newOut = (editData?.things_out || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, things_out: newOut.length > 0 ? newOut : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        things_out: [...(editData?.things_out || []), ""],
                      })
                    }}
                  >
                    Add Item
                  </Button>
                </div>

                <div className="space-y-4">
                  <Label>VALUES</Label>
                  {(editData?.values || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newValues = [...(editData?.values || [])]
                          newValues[index] = e.target.value
                          setEditData({ ...editData!, values: newValues })
                        }}
                        placeholder="e.g., Loyalty, Curiosity, Family"
                      />
                      {(editData?.values || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newValues = (editData?.values || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, values: newValues.length > 0 ? newValues : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        values: [...(editData?.values || []), ""],
                      })
                    }}
                  >
                    Add Value
                  </Button>
                </div>

                {/* Hobbies */}
                <div className="space-y-4">
                  <Label>HOBBIES</Label>
                  {(editData?.hobbies || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newHobbies = [...(editData?.hobbies || [])]
                          newHobbies[index] = e.target.value
                          setEditData({ ...editData!, hobbies: newHobbies })
                        }}
                        placeholder="e.g., Photography, Playing guitar"
                      />
                      {(editData?.hobbies || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newHobbies = (editData?.hobbies || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, hobbies: newHobbies.length > 0 ? newHobbies : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        hobbies: [...(editData?.hobbies || []), ""],
                      })
                    }}
                  >
                    Add Hobby
                  </Button>
                </div>

                {/* Health */}
                <div className="space-y-4">
                  <Label>HEALTH</Label>
                  {(editData?.health || []).map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={item}
                        onChange={(e) => {
                          const newHealth = [...(editData?.health || [])]
                          newHealth[index] = e.target.value
                          setEditData({ ...editData!, health: newHealth })
                        }}
                        placeholder="e.g., Gym, Better diet, Stop vaping"
                      />
                      {(editData?.health || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newHealth = (editData?.health || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, health: newHealth.length > 0 ? newHealth : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        health: [...(editData?.health || []), ""],
                      })
                    }}
                  >
                    Add Health Goal
                  </Button>
                </div>

                {/* Financial Investments */}
                <div className="space-y-4">
                  <Label>FINANCIAL INVESTMENTS</Label>
                  {(editData?.financial_investments || []).map((item, index) => {
                    // Parse JSON strings if needed
                    let investment = item
                    if (typeof item === 'string') {
                      try {
                        const parsed = JSON.parse(item)
                        if (parsed && typeof parsed === 'object' && parsed.name) {
                          investment = parsed
                        } else {
                          investment = { name: item }
                        }
                      } catch (e) {
                        // If parsing fails, it's just a plain string
                        investment = { name: item }
                      }
                    }
                    return (
                      <Card key={index} className="p-4">
                        <div className="space-y-3">
                          <Input
                            value={investment.name}
                            onChange={(e) => {
                              const newInvestments = [...(editData?.financial_investments || [])]
                              newInvestments[index] = { ...investment, name: e.target.value }
                              setEditData({ ...editData!, financial_investments: newInvestments })
                            }}
                            placeholder="e.g., Equities, Index funds, BTC"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label htmlFor={`edit-goal-${index}`} className="text-xs text-muted-foreground">
                                Goal Amount (optional)
                              </Label>
                              <Input
                                id={`edit-goal-${index}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={investment.goalAmount || ""}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value)
                                  const newInvestments = [...(editData?.financial_investments || [])]
                                  if (!isNaN(val) && val >= 0) {
                                    newInvestments[index] = { ...investment, goalAmount: val }
                                  } else if (e.target.value === "") {
                                    const { goalAmount, ...rest } = investment
                                    newInvestments[index] = rest
                                  }
                                  setEditData({ ...editData!, financial_investments: newInvestments })
                                }}
                                placeholder="e.g., 10000"
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label htmlFor={`edit-current-${index}`} className="text-xs text-muted-foreground">
                                Current Amount (optional)
                              </Label>
                              <Input
                                id={`edit-current-${index}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={investment.currentAmount || ""}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value)
                                  const newInvestments = [...(editData?.financial_investments || [])]
                                  if (!isNaN(val) && val >= 0) {
                                    newInvestments[index] = { ...investment, currentAmount: val }
                                  } else if (e.target.value === "") {
                                    const { currentAmount, ...rest } = investment
                                    newInvestments[index] = rest
                                  }
                                  setEditData({ ...editData!, financial_investments: newInvestments })
                                }}
                                placeholder="e.g., 5000"
                                className="mt-1"
                              />
                            </div>
                          </div>
                          {(editData?.financial_investments || []).length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                const newInvestments = (editData?.financial_investments || []).filter((_, i) => i !== index)
                                setEditData({ ...editData!, financial_investments: newInvestments })
                              }}
                              className="mt-2"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </Card>
                    )
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        financial_investments: [...(editData?.financial_investments || []), { name: "" }],
                      })
                    }}
                  >
                    Add Investment
                  </Button>
                </div>

                {/* Helpful Quotes */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>HELPFUL QUOTES</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          const context = `
Year: ${editData?.year || gameplan.year}
Year Theme: ${editData?.year_of || gameplan.year_of || "Not specified"}
My Things: ${(editData?.my_things || []).join(", ") || "Not specified"}
Things In: ${(editData?.things_in || []).join(", ") || "Not specified"}
Things Out: ${(editData?.things_out || []).join(", ") || "Not specified"}
Values: ${(editData?.values || []).join(", ") || "Not specified"}
Objectives: ${(editData?.objectives || []).filter(o => o.text.trim()).map((o) => o.text).join(", ") || "Not specified"}
Financial Investments: ${(editData?.financial_investments || []).map(f => typeof f === 'string' ? f : f.name).join(", ") || "Not specified"}
Hobbies: ${(editData?.hobbies || []).join(", ") || "Not specified"}
Health: ${(editData?.health || []).join(", ") || "Not specified"}
`
                          const quotes = await generateQuotes(context)
                          if (quotes && quotes.length > 0) {
                            setEditData({ ...editData!, helpful_quotes: quotes })
                            toast({
                              title: "Success",
                              description: "AI quotes generated! Review and edit as needed.",
                            })
                          }
                        } catch (error) {
                          toast({
                            title: "Error",
                            description: error instanceof Error ? error.message : "Failed to generate quotes.",
                            variant: "destructive",
                          })
                        }
                      }}
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate AI Quotes
                    </Button>
                  </div>
                  {(editData?.helpful_quotes || []).map((quote, index) => (
                    <div key={index} className="flex gap-2">
                      <Textarea
                        value={quote}
                        onChange={(e) => {
                          const newQuotes = [...(editData?.helpful_quotes || [])]
                          newQuotes[index] = e.target.value
                          setEditData({ ...editData!, helpful_quotes: newQuotes })
                        }}
                        placeholder="e.g., Progress over perfection"
                        rows={2}
                      />
                      {(editData?.helpful_quotes || []).length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newQuotes = (editData?.helpful_quotes || []).filter((_, i) => i !== index)
                            setEditData({ ...editData!, helpful_quotes: newQuotes.length > 0 ? newQuotes : [""] })
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        ...editData!,
                        helpful_quotes: [...(editData?.helpful_quotes || []), ""],
                      })
                    }}
                  >
                    Add Quote
                  </Button>
                </div>

                <Button onClick={handleSave} className="w-full gradient-primary text-white hover:opacity-90 shadow-md" disabled={loading}>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Objectives with Progress Tracking - MOVED TO TOP */}
            {gameplan.objectives && gameplan.objectives.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>OBJECTIVES</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {gameplan.objectives.map((obj, index) => {
                    const daysUntil = getDaysUntilDeadline(obj.deadline)
                    return (
                      <div
                        key={index}
                        className={`rounded-lg border p-4 transition-all ${
                          obj.completed ? "bg-green-50/50 border-green-200" : "bg-background border-primary/10 hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={obj.completed}
                            onCheckedChange={() => toggleObjective(index)}
                            className="mt-1"
                          />
                          <div className="flex-1">
                            <p
                              className={`${
                                obj.completed ? "line-through text-muted-foreground" : ""
                              }`}
                            >
                              {obj.text}
                            </p>
                            <div className="mt-2 space-y-1">
                              {obj.deadline && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Calendar className="h-4 w-4" />
                                  <span>
                                    Deadline: {new Date(obj.deadline).toLocaleDateString()}
                                    {daysUntil !== null && (
                                      <span
                                        className={`ml-2 ${
                                          daysUntil < 0
                                            ? "text-red-600 font-semibold"
                                            : daysUntil < 7
                                            ? "text-orange-600 font-semibold"
                                            : ""
                                        }`}
                                      >
                                        ({daysUntil < 0
                                          ? `${Math.abs(daysUntil)} days overdue`
                                          : `${daysUntil} days left`})
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                              {obj.frequency && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <span>
                                    Frequency: {obj.frequency.value}x/{obj.frequency.unit}
                                    {obj.frequencyProgress && (
                                      <span className="ml-2 text-primary font-semibold">
                                        ({obj.frequencyProgress.current}/{obj.frequency.value})
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        {/* Sub-items */}
                        {obj.subItems && obj.subItems.length > 0 && (
                          <div className="ml-8 mt-3 space-y-2 border-l-2 border-primary/20 pl-4">
                            {obj.subItems.map((subItem, subIndex) => (
                              <div
                                key={subIndex}
                                className="flex items-start gap-2"
                              >
                                <Checkbox
                                  checked={subItem.completed}
                                  onCheckedChange={() => toggleSubItem(index, subIndex)}
                                  className="mt-0.5"
                                />
                                <p
                                  className={`text-sm ${
                                    subItem.completed
                                      ? "line-through text-muted-foreground"
                                      : ""
                                  }`}
                                >
                                  {subItem.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            )}

            {/* My Things */}
            {gameplan.my_things && gameplan.my_things.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>MY THINGS</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {gameplan.my_things.map((thing, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <span className="text-xl">{getEmoji('my_things', thing)}</span>
                        <span>{thing}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* In & Out */}
            <div className="grid gap-4 md:grid-cols-2">
              {gameplan.things_in && gameplan.things_in.length > 0 && (
                <Card className="border-green-200 bg-green-50/50">
                  <CardHeader>
                    <CardTitle className="text-green-700">IN</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1">
                      {gameplan.things_in.map((item, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <span className="text-xl">{getEmoji('things_in', item)}</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {gameplan.things_out && gameplan.things_out.length > 0 && (
                <Card className="border-red-200 bg-red-50/50">
                  <CardHeader>
                    <CardTitle className="text-red-700">OUT</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1">
                      {gameplan.things_out.map((item, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <span className="text-xl">{getEmoji('things_out', item)}</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Values */}
            {gameplan.values && gameplan.values.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>VALUES</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {gameplan.values.map((value, index) => (
                      <span
                        key={index}
                        className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium flex items-center gap-2"
                      >
                        <span>{getEmoji('values', value)}</span>
                        <span>{value}</span>
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Financial Investments */}
            {gameplan.financial_investments &&
              gameplan.financial_investments.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>FINANCIAL INVESTMENTS</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {gameplan.financial_investments.map((item, index) => {
                        // Parse item if it's a JSON string
                        let parsedItem = item
                        if (typeof item === 'string') {
                          try {
                            const parsed = JSON.parse(item)
                            if (parsed && typeof parsed === 'object' && parsed.name) {
                              parsedItem = parsed
                            }
                          } catch (e) {
                            // If parsing fails, it's just a plain string
                            parsedItem = item
                          }
                        }
                        
                        // Handle both string and object formats
                        const itemName = typeof parsedItem === 'string' ? parsedItem : (parsedItem?.name || String(parsedItem))
                        const goalAmount = typeof parsedItem === 'object' && parsedItem?.goalAmount ? parsedItem.goalAmount : null
                        const currentAmount = typeof parsedItem === 'object' && parsedItem?.currentAmount ? parsedItem.currentAmount : 0
                        
                        return (
                          <li key={index} className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xl">{getEmoji('financial_investments', itemName)}</span>
                                <span>{itemName}</span>
                              </div>
                              {goalAmount !== null && (
                                <div className="text-right">
                                  <span className="text-sm font-semibold text-primary">
                                    ${currentAmount.toLocaleString()} / ${goalAmount.toLocaleString()}
                                  </span>
                                  <span className="text-xs text-muted-foreground ml-2">
                                    ({Math.round((currentAmount / goalAmount) * 100)}%)
                                  </span>
                                </div>
                              )}
                            </div>
                            {goalAmount !== null && (
                              <div className="space-y-2">
                                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                  <div
                                    className="h-full gradient-primary transition-all duration-500 shadow-sm"
                                    style={{ width: `${Math.min((currentAmount / goalAmount) * 100, 100)}%` }}
                                  />
                                </div>
                                <div className="flex gap-2 items-center">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={async () => {
                                      const inputValue = financialAmountInputs[index] || ""
                                      const amount = parseFloat(inputValue) || 0
                                      const newAmount = Math.max(0, currentAmount - amount)
                                      
                                      if (amount > 0) {
                                        setFinancialAmountInputs({ ...financialAmountInputs, [index]: "" })
                                      }
                                      
                                      await updateFinancialProgress(index, newAmount)
                                    }}
                                    disabled={currentAmount === 0}
                                  >
                                    -
                                  </Button>
                                  <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="Amount"
                                    value={financialAmountInputs[index] || ""}
                                    onChange={(e) => {
                                      setFinancialAmountInputs({
                                        ...financialAmountInputs,
                                        [index]: e.target.value
                                      })
                                    }}
                                    className="w-24 h-8 text-sm"
                                  />
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={async () => {
                                      const inputValue = financialAmountInputs[index] || ""
                                      const amount = parseFloat(inputValue) || 0
                                      const newAmount = Math.min(goalAmount, currentAmount + amount)
                                      
                                      if (amount > 0) {
                                        setFinancialAmountInputs({ ...financialAmountInputs, [index]: "" })
                                      }
                                      
                                      await updateFinancialProgress(index, newAmount)
                                    }}
                                    disabled={currentAmount >= goalAmount}
                                  >
                                    +
                                  </Button>
                                </div>
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </CardContent>
                </Card>
              )}

            {/* Hobbies */}
            {gameplan.hobbies && gameplan.hobbies.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>HOBBIES</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {gameplan.hobbies.map((hobby, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <span className="text-xl">{getEmoji('hobbies', hobby)}</span>
                        <span>{hobby}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Health */}
            {gameplan.health && gameplan.health.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>HEALTH</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {gameplan.health.map((item, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <span className="text-xl">{getEmoji('health', item)}</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Helpful Quotes */}
            {gameplan.helpful_quotes && gameplan.helpful_quotes.length > 0 && (
              <Card className="border-primary/30 bg-gradient-accent shadow-sm">
                <CardHeader>
                  <CardTitle className="text-gradient">HELPFUL QUOTES</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {gameplan.helpful_quotes.map((quote, index) => (
                      <p key={index} className="text-lg italic">
                        "{quote}"
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Delete Gameplan */}
            <Card className="border-red-200 bg-red-50/50">
              <CardContent className="pt-6">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      className="w-full"
                      disabled={loading}
                    >
                      Delete Gameplan
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your {gameplan.year} gameplan and all of its data.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          setLoading(true)
                          const { error } = await supabase
                            .from("gameplans")
                            .delete()
                            .eq("id", gameplan.id)

                          if (error) {
                            toast({
                              title: "Error",
                              description: error.message,
                              variant: "destructive",
                            })
                            setLoading(false)
                          } else {
                            toast({
                              title: "Success",
                              description: "Gameplan deleted successfully.",
                            })
                            router.push("/dashboard")
                          }
                        }}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <BottomNavbar />
      <div className="h-20" /> {/* Spacer for bottom navbar */}
    </div>
  )
}

