"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { LogOut, Calendar, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import { BottomNavbar } from "@/components/navbar"
import { mockGameplans } from "@/lib/mock-data"
import { generateEmojiForText } from "@/lib/gemini"
import { AIAssistant } from "@/components/ai-assistant"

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
}

interface Gameplan {
  id: string
  year: number
  year_of?: string
  my_things?: string[]
  things_in?: string[]
  things_out?: string[]
  values?: string[]
  helpful_quotes?: string[]
  objectives?: Objective[]
  financial_investments?: Array<{ name: string; goalAmount?: number; currentAmount?: number }> | string[]
  hobbies?: string[]
  health?: string[]
  emojis?: Record<string, Record<string, string>>
}

export default function DashboardPage() {
  const [gameplans, setGameplans] = useState<Gameplan[]>([])
  const [loading, setLoading] = useState(true)
  const [randomQuote, setRandomQuote] = useState<string>("")
  const [yearThemeEmoji, setYearThemeEmoji] = useState<string>("")
  const [shouldOpenAI, setShouldOpenAI] = useState(false)
  const [financialAmountInputs, setFinancialAmountInputs] = useState<Record<string, string>>({})
  const router = useRouter()
  const { toast } = useToast()
  const resetCheckedRef = useRef(false)

  // Check for AI assistant flag on mount and after data loads
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const flag = sessionStorage.getItem("openAIAssistant") === "true"
      if (flag) {
        // Wait a bit for gameplan data to load, then set the flag
        const timer = setTimeout(() => {
          setShouldOpenAI(true)
          sessionStorage.removeItem("openAIAssistant")
        }, 500)
        return () => clearTimeout(timer)
      }
    }
  }, [gameplans.length]) // Re-check when gameplans are loaded

  // Auto-reset frequency progress when period changes (only check once after data loads)
  useEffect(() => {
    if (gameplans.length === 0 || resetCheckedRef.current) return
    
    const currentYear = new Date().getFullYear()
    const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
    if (!currentYearGameplan) return
    
    const now = new Date()
    let needsUpdate = false
    const updatedObjectives = (currentYearGameplan.objectives || []).map(obj => {
      if (!obj.frequency || obj.completed) return obj
      
      const unit = obj.frequency.unit
      let progress = obj.frequencyProgress?.current || 0
      let periodStart = obj.frequencyProgress?.periodStart || now.toISOString()
      let shouldReset = false
      
      if (unit === 'day') {
        const lastPeriod = new Date(periodStart)
        if (lastPeriod.toDateString() !== now.toDateString()) {
          progress = 0
          periodStart = now.toISOString()
          shouldReset = true
        }
      } else if (unit === 'week') {
        const lastPeriod = new Date(periodStart)
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - now.getDay())
        weekStart.setHours(0, 0, 0, 0)
        if (lastPeriod < weekStart) {
          progress = 0
          periodStart = weekStart.toISOString()
          shouldReset = true
        }
      } else if (unit === 'month') {
        const lastPeriod = new Date(periodStart)
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        if (lastPeriod.getMonth() !== now.getMonth() || lastPeriod.getFullYear() !== now.getFullYear()) {
          progress = 0
          periodStart = monthStart.toISOString()
          shouldReset = true
        }
      }
      
      if (shouldReset) {
        needsUpdate = true
        return {
          ...obj,
          frequencyProgress: {
            current: progress,
            periodStart: periodStart
          }
        }
      }
      
      return obj
    })
    
    if (needsUpdate) {
      resetCheckedRef.current = true
      const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
      
      if (isDemoMode) {
        const storedGameplans = sessionStorage.getItem("demoGameplans")
        if (storedGameplans) {
          const gameplans = JSON.parse(storedGameplans)
          const gameplan = gameplans.find((gp: any) => gp.id === currentYearGameplan.id)
          if (gameplan) {
            gameplan.objectives = updatedObjectives
            sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
            setGameplans(gameplans)
          }
        }
      } else {
        supabase
          .from("gameplans")
          .update({ objectives: updatedObjectives })
          .eq("id", currentYearGameplan.id)
          .then(() => {
            supabase
              .from("gameplans")
              .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
              .order("year", { ascending: false })
              .then(({ data }) => {
                if (data) {
                  setGameplans(data)
                  resetCheckedRef.current = true
                }
              })
          })
      }
    } else {
      resetCheckedRef.current = true
    }
  }, [gameplans.length]) // Only run when gameplans are initially loaded

  useEffect(() => {
    async function loadData() {
      const currentYear = new Date().getFullYear()
      
      // Check for real session first - if exists, clear demo mode
      const { data: { session } } = await supabase.auth.getSession()
      
      // Clear demo mode if real session exists
      if (session && session.access_token !== "demo-token") {
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem("demoMode")
          sessionStorage.removeItem("demoGameplans")
          sessionStorage.removeItem("demoUserProfile")
        }
      }
      
      // Check if demo mode is active (only if no real session or demo token)
      const isDemoMode = (!session || session.access_token === "demo-token") &&
        typeof window !== 'undefined' &&
        sessionStorage.getItem("demoMode") === "true"
      
      if (isDemoMode) {
        // Load mock data
        const storedGameplans = sessionStorage.getItem("demoGameplans")
        if (storedGameplans) {
          const gameplans = JSON.parse(storedGameplans)
          setGameplans(gameplans)
          
          // Get random quote from current year gameplan, fallback to all gameplans
          const currentYearGameplan = gameplans.find((gp: any) => gp.year === currentYear)
          let allQuotes: string[] = []
          
          if (currentYearGameplan) {
            const quotes = currentYearGameplan.helpful_quotes || []
            allQuotes = quotes
              .map((q: any) => typeof q === 'string' ? q : String(q))
              .filter((q: string) => q && q.trim().length > 0)
          }
          
          // Fallback to all gameplans if current year has no quotes
          if (allQuotes.length === 0) {
            allQuotes = gameplans
              .flatMap((gp: any) => gp.helpful_quotes || [])
              .filter((q: string) => q && q.trim().length > 0)
          }
          
        if (allQuotes.length > 0) {
          const randomIndex = Math.floor(Math.random() * allQuotes.length)
          setRandomQuote(allQuotes[randomIndex])
        }
        
        // Generate emoji for current year theme
        const currentYearGp = gameplans.find((gp: any) => gp.year === currentYear)
        if (currentYearGp?.year_of) {
          try {
            const emoji = await generateEmojiForText(currentYearGp.year_of)
            setYearThemeEmoji(emoji)
          } catch (error) {
            console.error('Error generating theme emoji:', error)
            setYearThemeEmoji("✨")
          }
        }
        }
        setLoading(false)
        return
      }

      // Re-check session (already checked above, but ensure we have it)
      if (!session) {
        router.push("/auth/login")
        return
      }

      const { data, error } = await supabase
        .from("gameplans")
        .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
        .order("year", { ascending: false })

      if (error) {
        console.error("Supabase error:", error)
        // Don't show toast for schema cache errors - they're usually transient
        if (!error.message.includes("schema cache")) {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          })
        }
        // Still set empty array so UI doesn't break
        setGameplans([])
      } else {
        setGameplans(data || [])
        
        // Get random quote from current year gameplan, fallback to all gameplans
        const currentYearGameplan = (data || []).find((gp: any) => gp.year === currentYear)
        let allQuotes: string[] = []
        
        if (currentYearGameplan) {
          const quotes = currentYearGameplan.helpful_quotes || []
          allQuotes = quotes
            .map((q: any) => typeof q === 'string' ? q : String(q))
            .filter((q: string) => q && q.trim().length > 0)
        }
        
        // Fallback to all gameplans if current year has no quotes
        if (allQuotes.length === 0) {
          allQuotes = (data || [])
            .flatMap((gp: any) => {
              const quotes = gp.helpful_quotes || []
              return quotes
                .map((q: any) => typeof q === 'string' ? q : String(q))
                .filter((q: string) => q && q.trim().length > 0)
            })
        }
        
        if (allQuotes.length > 0) {
          const randomIndex = Math.floor(Math.random() * allQuotes.length)
          setRandomQuote(allQuotes[randomIndex])
        } else {
          setRandomQuote("")
        }
        
        // Generate emoji for current year theme
        if (currentYearGameplan?.year_of) {
          try {
            const emoji = await generateEmojiForText(currentYearGameplan.year_of)
            setYearThemeEmoji(emoji)
          } catch (error) {
            console.error('Error generating theme emoji:', error)
            setYearThemeEmoji("✨")
          }
        }
      }

      setLoading(false)
    }

    loadData()
  }, [router, toast])

  async function handleLogout() {
    // Clear demo mode if active
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem("demoMode")
      sessionStorage.removeItem("demoGameplans")
      sessionStorage.removeItem("demoUserProfile")
    }
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  const currentYear = new Date().getFullYear()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Image
              src="/icon.svg"
              alt="Huddle Logo"
              width={64}
              height={64}
              className="h-16 w-16"
              priority
            />
            <div>
              <h1 className="text-4xl font-bold text-gradient">Huddle</h1>
              <p className="text-muted-foreground mt-1">
                {typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true" 
                  ? "Check in with yourself" 
                  : "Check in with yourself"}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Random Quote Display */}
        {randomQuote && (
          <Card className="mb-8 border-primary/30 bg-gradient-accent shadow-sm">
            <CardContent className="pt-6">
              <p className="text-center text-lg italic text-foreground">
                "{randomQuote}"
              </p>
            </CardContent>
          </Card>
        )}

        {/* Current Year Gameplan */}
        {(() => {
          const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
          
          if (currentYearGameplan) {
            return (
              <div className="mb-8">
                <Card
                  className="cursor-pointer transition-all hover:shadow-xl hover:border-primary/50 border-2 border-primary/30 bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden"
                  onClick={() => router.push(`/gameplan/${currentYearGameplan.id}`)}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-6xl leading-none">{yearThemeEmoji || "✨"}</span>
                        <div>
                          <CardTitle className="text-5xl font-extrabold text-gradient mb-1 leading-tight">
                            {currentYearGameplan.year}
                          </CardTitle>
                          <p className="text-xs font-semibold text-primary/70 uppercase tracking-wider">
                            IS THE YEAR OF
                          </p>
                        </div>
                      </div>
                      <Calendar className="h-6 w-6 text-primary/60" />
                    </div>
                    {currentYearGameplan.year_of && (
                      <div className="pl-2">
                        <p className="text-2xl font-bold text-foreground leading-relaxed">
                          {currentYearGameplan.year_of}
                        </p>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button variant="outline" className="w-full border-primary/30 hover:bg-primary/5">
                      View Gameplan
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )
          }
          
          return (
            <div className="mb-8">
              <h2 className="text-2xl font-semibold mb-4 text-gradient">{currentYear} Gameplan</h2>
              <Card className="border-primary/20 gradient-accent">
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <p className="mb-4">No {currentYear} gameplan yet.</p>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/gameplans")}
                    className="w-full sm:w-auto"
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    Go to Gameplans to Create One
                  </Button>
                </CardContent>
              </Card>
            </div>
          )
        })()}

        {/* Upcoming Deadlines */}
        {gameplans.length > 0 && (() => {
          // Only show deadlines from current year gameplan
          const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
          if (!currentYearGameplan) return null
          
          const upcomingDeadlines = (currentYearGameplan.objectives || [])
            .filter(obj => obj.deadline && !obj.completed)
            .map(obj => ({
              ...obj,
              year: currentYearGameplan.year,
              gameplanId: currentYearGameplan.id,
            }))
            .filter(obj => {
              const deadline = new Date(obj.deadline!)
              const today = new Date()
              today.setHours(0, 0, 0, 0)
              return deadline >= today
            })
            .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
            .slice(0, 5)

          if (upcomingDeadlines.length > 0) {
            return (
              <Card className="mb-8 border-orange-200 bg-orange-50/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Upcoming Deadlines
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {upcomingDeadlines.map((obj, idx) => {
                      const deadline = new Date(obj.deadline!)
                      const today = new Date()
                      today.setHours(0, 0, 0, 0)
                      const daysUntil = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded hover:bg-orange-100/50 cursor-pointer"
                          onClick={() => router.push(`/gameplan/${obj.gameplanId}`)}
                        >
                          <div className="flex-1">
                            <p className="text-sm font-medium">{obj.text}</p>
                            <p className="text-xs text-muted-foreground">{obj.year} Gameplan</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold">
                              {deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </p>
                            <p className={`text-xs ${daysUntil < 7 ? 'text-red-600' : daysUntil < 30 ? 'text-orange-600' : 'text-muted-foreground'}`}>
                              {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          }
          return null
        })()}


        {/* Frequency-based Objectives Progress */}
        {(() => {
          // Only show frequency objectives from current year gameplan
          const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
          if (!currentYearGameplan) return null
          
          const frequencyObjectives = (currentYearGameplan.objectives || [])
            .filter(obj => obj.frequency && !obj.completed)
            .map(obj => ({
              ...obj,
              year: currentYearGameplan.year,
              gameplanId: currentYearGameplan.id,
            }))

          if (frequencyObjectives.length === 0) return null

          return (
            <Card className="mt-8 border-primary/30 bg-gradient-accent shadow-sm">
              <CardHeader>
                <CardTitle className="text-gradient">Frequency Progress</CardTitle>
                <CardDescription>Track your daily, weekly, and monthly objectives</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {frequencyObjectives.map((obj, idx) => {
                  const progress = obj.frequencyProgress?.current || 0
                  const target = obj.frequency!.value
                  const unit = obj.frequency!.unit
                  const percentage = Math.min((progress / target) * 100, 100)
                  
                  const getPeriodLabel = () => {
                    const now = new Date()
                    if (unit === 'day') return 'Today'
                    if (unit === 'week') {
                      const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()))
                      return `This Week (${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`
                    }
                    if (unit === 'month') {
                      return `This Month (${now.toLocaleDateString('en-US', { month: 'long' })})`
                    }
                    return ''
                  }

                  const getFrequencyBadge = () => {
                    if (unit === 'day') {
                      return (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          Daily
                        </span>
                      )
                    }
                    if (unit === 'week') {
                      return (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                          Weekly
                        </span>
                      )
                    }
                    if (unit === 'month') {
                      return (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200">
                          Monthly
                        </span>
                      )
                    }
                    return null
                  }

                  const getProgressBarColor = () => {
                    if (unit === 'day') {
                      return 'bg-gradient-to-r from-blue-500 to-blue-600'
                    }
                    if (unit === 'week') {
                      return 'bg-gradient-to-r from-purple-500 to-purple-600'
                    }
                    if (unit === 'month') {
                      return 'bg-gradient-to-r from-pink-500 to-pink-600'
                    }
                    return 'gradient-primary'
                  }

                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium">{obj.text}</p>
                            {getFrequencyBadge()}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {getPeriodLabel()} • {target}x/{unit}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{progress}/{target}</p>
                        </div>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full ${getProgressBarColor()} transition-all duration-500 shadow-sm`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const gameplan = gameplans.find(gp => gp.id === obj.gameplanId)
                            if (!gameplan) return

                            const newProgress = Math.max(0, progress - 1)
                            const updatedObjectives = gameplan.objectives!.map(o => 
                              o.text === obj.text && o.frequency
                                ? {
                                    ...o,
                                    frequencyProgress: {
                                      current: newProgress,
                                      periodStart: obj.frequencyProgress?.periodStart || new Date().toISOString()
                                    }
                                  }
                                : o
                            )

                            const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
                            
                            if (isDemoMode) {
                              // Update mock data in sessionStorage
                              const storedGameplans = sessionStorage.getItem("demoGameplans")
                              if (storedGameplans) {
                                const gameplans = JSON.parse(storedGameplans)
                                const gameplan = gameplans.find((gp: any) => gp.id === obj.gameplanId)
                                if (gameplan) {
                                  gameplan.objectives = updatedObjectives
                                  sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
                                  setGameplans(gameplans)
                                }
                              }
                            } else {
                              const { error } = await supabase
                                .from("gameplans")
                                .update({ objectives: updatedObjectives })
                                .eq("id", obj.gameplanId)

                              if (!error) {
                                const { data } = await supabase
                                  .from("gameplans")
                                  .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
                                  .order("year", { ascending: false })
                                setGameplans(data || [])
                              } else {
                                toast({
                                  title: "Error",
                                  description: error.message,
                                  variant: "destructive",
                                })
                              }
                            }
                          }}
                          disabled={progress === 0}
                        >
                          -
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const gameplan = gameplans.find(gp => gp.id === obj.gameplanId)
                            if (!gameplan) return

                            const newProgress = Math.min(target, progress + 1)
                            const now = new Date()
                            let periodStart = obj.frequencyProgress?.periodStart || now.toISOString()
                            
                            // Reset if period changed
                            if (unit === 'day') {
                              const lastPeriod = new Date(periodStart)
                              if (lastPeriod.toDateString() !== now.toDateString()) {
                                periodStart = now.toISOString()
                              }
                            } else if (unit === 'week') {
                              const lastPeriod = new Date(periodStart)
                              const weekStart = new Date(now)
                              weekStart.setDate(now.getDate() - now.getDay())
                              weekStart.setHours(0, 0, 0, 0)
                              if (lastPeriod < weekStart) {
                                periodStart = weekStart.toISOString()
                              }
                            } else if (unit === 'month') {
                              const lastPeriod = new Date(periodStart)
                              const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
                              if (lastPeriod.getMonth() !== now.getMonth() || lastPeriod.getFullYear() !== now.getFullYear()) {
                                periodStart = monthStart.toISOString()
                              }
                            }

                            const updatedObjectives = gameplan.objectives!.map(o => 
                              o.text === obj.text && o.frequency
                                ? {
                                    ...o,
                                    frequencyProgress: {
                                      current: newProgress,
                                      periodStart: periodStart
                                    }
                                  }
                                : o
                            )

                            const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
                            
                            if (isDemoMode) {
                              // Update mock data in sessionStorage
                              const storedGameplans = sessionStorage.getItem("demoGameplans")
                              if (storedGameplans) {
                                const gameplans = JSON.parse(storedGameplans)
                                const gameplan = gameplans.find((gp: any) => gp.id === obj.gameplanId)
                                if (gameplan) {
                                  gameplan.objectives = updatedObjectives
                                  sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
                                  setGameplans(gameplans)
                                }
                              }
                            } else {
                              const { error } = await supabase
                                .from("gameplans")
                                .update({ objectives: updatedObjectives })
                                .eq("id", obj.gameplanId)

                              if (!error) {
                                const { data } = await supabase
                                  .from("gameplans")
                                  .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
                                  .order("year", { ascending: false })
                                setGameplans(data || [])
                              } else {
                                toast({
                                  title: "Error",
                                  description: error.message,
                                  variant: "destructive",
                                })
                              }
                            }
                          }}
                          disabled={progress >= target}
                        >
                          +
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-auto"
                          onClick={() => router.push(`/gameplan/${obj.gameplanId}`)}
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )
        })()}

        {/* Financial Goals Progress */}
        {(() => {
          // Only show financial goals from current year gameplan
          const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
          if (!currentYearGameplan) return null
          
          const getEmoji = (itemName: string): string => {
            return currentYearGameplan.emojis?.financial_investments?.[itemName] || "✔️"
          }
          
          const financialGoals = (currentYearGameplan.financial_investments || [])
            .map((item) => {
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
              return parsedItem
            })
            .filter((item: any) => item.goalAmount && item.goalAmount > 0)
            .map((item: any) => ({
              name: typeof item === 'string' ? item : item.name,
              goalAmount: item.goalAmount,
              currentAmount: item.currentAmount || 0,
              gameplanId: currentYearGameplan.id,
            }))

          if (financialGoals.length === 0) return null

          return (
            <Card className="mt-8 border-primary/30 bg-gradient-accent shadow-sm">
              <CardHeader>
                <CardTitle className="text-gradient">Financial Goals</CardTitle>
                <CardDescription>Track your investment progress</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {financialGoals.map((goal, idx) => {
                  const percentage = Math.min((goal.currentAmount / goal.goalAmount) * 100, 100)
                  
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex-1">
                          <p className="font-medium flex items-center gap-2">
                            <span className="text-xl">{getEmoji(goal.name)}</span>
                            {goal.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ${goal.currentAmount.toLocaleString()} / ${goal.goalAmount.toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{Math.round(percentage)}%</p>
                        </div>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full gradient-primary transition-all duration-500 shadow-sm"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex gap-2 items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const gameplan = gameplans.find(gp => gp.id === goal.gameplanId)
                            if (!gameplan) return

                            const inputValue = financialAmountInputs[goal.name] || ""
                            const amount = parseFloat(inputValue) || 0
                            const newAmount = Math.max(0, goal.currentAmount - amount)
                            
                            if (amount > 0) {
                              setFinancialAmountInputs({ ...financialAmountInputs, [goal.name]: "" })
                            }
                            
                            const updatedInvestments = (gameplan.financial_investments || []).map((item: any) => {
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
                              const itemName = typeof parsedItem === 'string' ? parsedItem : parsedItem.name
                              if (itemName === goal.name) {
                                return { ...parsedItem, currentAmount: newAmount }
                              }
                              return parsedItem
                            })

                            const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
                            
                            if (isDemoMode) {
                              const storedGameplans = sessionStorage.getItem("demoGameplans")
                              if (storedGameplans) {
                                const gameplans = JSON.parse(storedGameplans)
                                const gameplan = gameplans.find((gp: any) => gp.id === goal.gameplanId)
                                if (gameplan) {
                                  gameplan.financial_investments = updatedInvestments
                                  sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
                                  setGameplans(gameplans)
                                }
                              }
                            } else {
                              const { error } = await supabase
                                .from("gameplans")
                                .update({ financial_investments: updatedInvestments })
                                .eq("id", goal.gameplanId)

                              if (!error) {
                                const { data } = await supabase
                                  .from("gameplans")
                                  .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
                                  .order("year", { ascending: false })
                                setGameplans(data || [])
                              } else {
                                toast({
                                  title: "Error",
                                  description: error.message,
                                  variant: "destructive",
                                })
                              }
                            }
                          }}
                          disabled={goal.currentAmount === 0}
                        >
                          -
                        </Button>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Amount"
                          value={financialAmountInputs[goal.name] || ""}
                          onChange={(e) => {
                            setFinancialAmountInputs({
                              ...financialAmountInputs,
                              [goal.name]: e.target.value
                            })
                          }}
                          className="w-24 h-8 text-sm"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const gameplan = gameplans.find(gp => gp.id === goal.gameplanId)
                            if (!gameplan) return

                            const inputValue = financialAmountInputs[goal.name] || ""
                            const amount = parseFloat(inputValue) || 0
                            const newAmount = Math.min(goal.goalAmount, goal.currentAmount + amount)
                            
                            if (amount > 0) {
                              setFinancialAmountInputs({ ...financialAmountInputs, [goal.name]: "" })
                            }
                            
                            const updatedInvestments = (gameplan.financial_investments || []).map((item: any) => {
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
                              const itemName = typeof parsedItem === 'string' ? parsedItem : parsedItem.name
                              if (itemName === goal.name) {
                                return { ...parsedItem, currentAmount: newAmount }
                              }
                              return parsedItem
                            })

                            const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
                            
                            if (isDemoMode) {
                              const storedGameplans = sessionStorage.getItem("demoGameplans")
                              if (storedGameplans) {
                                const gameplans = JSON.parse(storedGameplans)
                                const gameplan = gameplans.find((gp: any) => gp.id === goal.gameplanId)
                                if (gameplan) {
                                  gameplan.financial_investments = updatedInvestments
                                  sessionStorage.setItem("demoGameplans", JSON.stringify(gameplans))
                                  setGameplans(gameplans)
                                }
                              }
                            } else {
                              const { error } = await supabase
                                .from("gameplans")
                                .update({ financial_investments: updatedInvestments })
                                .eq("id", goal.gameplanId)

                              if (!error) {
                                const { data } = await supabase
                                  .from("gameplans")
                                  .select("id, year, year_of, my_things, things_in, things_out, values, helpful_quotes, objectives, financial_investments, hobbies, health, emojis")
                                  .order("year", { ascending: false })
                                setGameplans(data || [])
                              } else {
                                toast({
                                  title: "Error",
                                  description: error.message,
                                  variant: "destructive",
                                })
                              }
                            }
                          }}
                          disabled={goal.currentAmount >= goal.goalAmount}
                        >
                          +
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-auto"
                          onClick={() => router.push(`/gameplan/${goal.gameplanId}`)}
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )
        })()}
      </div>
      <BottomNavbar />
      <div className="h-20" /> {/* Spacer for bottom navbar */}
      
      {/* AI Assistant */}
      {(() => {
        const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
        if (!currentYearGameplan) return null
        
        return (
          <AIAssistant
            gameplan={{
              year: currentYearGameplan.year,
              year_of: currentYearGameplan.year_of,
              my_things: currentYearGameplan.my_things,
              things_in: currentYearGameplan.things_in,
              things_out: currentYearGameplan.things_out,
              values: currentYearGameplan.values,
              objectives: currentYearGameplan.objectives,
              financial_investments: currentYearGameplan.financial_investments,
              hobbies: currentYearGameplan.hobbies,
              health: currentYearGameplan.health,
              helpful_quotes: currentYearGameplan.helpful_quotes,
            }}
            initialOpen={shouldOpenAI}
          />
        )
      })()}
    </div>
  )
}

