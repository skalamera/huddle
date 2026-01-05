"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, LogOut, Calendar, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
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
}

interface Gameplan {
  id: string
  year: number
  year_of?: string
  helpful_quotes?: string[]
  objectives?: Objective[]
}

export default function DashboardPage() {
  const [gameplans, setGameplans] = useState<Gameplan[]>([])
  const [loading, setLoading] = useState(true)
  const [randomQuote, setRandomQuote] = useState<string>("")
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [showYearDialog, setShowYearDialog] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    async function loadData() {
      const currentYear = new Date().getFullYear()
      
      // Check if demo mode is active
      const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
      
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
        .select("id, year, year_of, helpful_quotes, objectives")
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
      }

      setLoading(false)
    }

    loadData()
  }, [router, toast])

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
              src="/logo.svg"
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
                  ? "Demo Mode - Check in with yourself" 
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

        {/* Current Year Gameplan */}
        {(() => {
          const currentYearGameplan = gameplans.find(gp => gp.year === currentYear)
          
          if (currentYearGameplan) {
            return (
              <div className="mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gradient">{currentYear} Gameplan</h2>
                <Card
                  className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/40 border-primary/10"
                  onClick={() => router.push(`/gameplan/${currentYearGameplan.id}`)}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl text-gradient">{currentYearGameplan.year}</CardTitle>
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    {currentYearGameplan.year_of && (
                      <CardDescription className="mt-2">
                        {currentYearGameplan.year_of}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full">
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
                  <Dialog open={showYearDialog} onOpenChange={setShowYearDialog}>
                    <DialogTrigger asChild>
                      <Button className="gradient-primary text-white hover:opacity-90 shadow-md">
                        <Plus className="mr-2 h-5 w-5" />
                        Create {currentYear} Gameplan
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create {currentYear} Gameplan</DialogTitle>
                        <DialogDescription>
                          Start planning your year!
                        </DialogDescription>
                      </DialogHeader>
                      <div className="py-4">
                        <Button
                          className="w-full"
                          onClick={() => {
                            setSelectedYear(currentYear)
                            setShowYearDialog(false)
                            router.push(`/gameplan/create?year=${currentYear}`)
                          }}
                        >
                          Create {currentYear} Gameplan
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            </div>
          )
        })()}

        {/* Create New Gameplan */}
        <div className="mb-8">
          <Dialog open={showYearDialog} onOpenChange={setShowYearDialog}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto gradient-primary text-white hover:opacity-90 shadow-md" size="lg">
                <Plus className="mr-2 h-5 w-5" />
                Create Gameplan
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Select Year</DialogTitle>
                <DialogDescription>
                  Choose the year for your gameplan. You can only create one gameplan per year.
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-3 gap-2 py-4">
                {Array.from({ length: 5 }, (_, i) => {
                  const year = currentYear + i
                  const exists = gameplans.some(gp => gp.year === year)
                  return (
                    <Button
                      key={year}
                      variant={exists ? "outline" : "default"}
                      disabled={exists}
                      onClick={() => {
                        setSelectedYear(year)
                        setShowYearDialog(false)
                        router.push(`/gameplan/create?year=${year}`)
                      }}
                      className="h-16"
                    >
                      <div>
                        <div className="font-bold">{year}</div>
                        {exists && <div className="text-xs opacity-70">Exists</div>}
                      </div>
                    </Button>
                  )
                })}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Link to All Gameplans */}
        {gameplans.filter(gp => gp.year < currentYear).length > 0 && (
          <Card className="mb-8 border-primary/20 gradient-accent">
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground mb-4">
                You have {gameplans.filter(gp => gp.year < currentYear).length} past year gameplan{gameplans.filter(gp => gp.year < currentYear).length > 1 ? 's' : ''}
              </p>
              <Button
                variant="outline"
                onClick={() => router.push("/gameplans")}
                className="w-full sm:w-auto"
              >
                <Calendar className="mr-2 h-4 w-4" />
                View All Gameplans
              </Button>
            </CardContent>
          </Card>
        )}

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
                <CardTitle className="text-gradient">Daily Progress</CardTitle>
                <CardDescription>Track your recurring objectives</CardDescription>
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

                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex-1">
                          <p className="font-medium">{obj.text}</p>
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
                          className="h-full gradient-primary transition-all duration-500 shadow-sm"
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
                                  .select("id, year, year_of, helpful_quotes, objectives")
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
                                  .select("id, year, year_of, helpful_quotes, objectives")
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
      </div>
      <BottomNavbar />
      <div className="h-20" /> {/* Spacer for bottom navbar */}
    </div>
  )
}

