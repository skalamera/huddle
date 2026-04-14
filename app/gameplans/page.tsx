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
import { Calendar, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import { BottomNavbar } from "@/components/navbar"
import { mockGameplans } from "@/lib/mock-data"

export const dynamic = 'force-dynamic'

interface Gameplan {
  id: string
  year: number
  year_of?: string
}

export default function AllGameplansPage() {
  const [gameplans, setGameplans] = useState<Gameplan[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [showYearDialog, setShowYearDialog] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    async function loadData() {
      // Check if demo mode is active
      const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
      
      if (isDemoMode) {
        // Load mock data
        const storedGameplans = sessionStorage.getItem("demoGameplans")
        if (storedGameplans) {
          const gameplans = JSON.parse(storedGameplans)
          setGameplans(gameplans)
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
        .select("id, year, year_of")
        .order("year", { ascending: false })

      if (error) {
        console.error("Supabase error:", error)
        if (!error.message.includes("schema cache")) {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          })
        }
        setGameplans([])
      } else {
        setGameplans(data || [])
      }

      setLoading(false)
    }

    loadData()
  }, [router, toast])

  const currentYear = new Date().getFullYear()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  const currentYearGameplans = gameplans.filter(gp => gp.year === currentYear)
  const futureYearGameplans = gameplans.filter(gp => gp.year > currentYear)
  const pastYearGameplans = gameplans.filter(gp => gp.year < currentYear)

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
              <h1 className="text-4xl font-bold text-gradient">All Gameplans</h1>
              <p className="text-muted-foreground mt-1">View all your gameplans</p>
            </div>
          </div>
        </div>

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

        {/* Current Year Gameplans */}
        {currentYearGameplans.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gradient">{currentYear} Gameplans</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentYearGameplans.map((gameplan) => (
                <Card
                  key={gameplan.id}
                  className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/40 border-primary/10"
                  onClick={() => router.push(`/gameplan/${gameplan.id}`)}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl text-gradient">{gameplan.year}</CardTitle>
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    {gameplan.year_of && (
                      <CardDescription className="mt-2">
                        {gameplan.year_of}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full">
                      View Gameplan
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Future Year Gameplans */}
        {futureYearGameplans.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gradient">Future Gameplans</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {futureYearGameplans.map((gameplan) => (
                <Card
                  key={gameplan.id}
                  className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/40 border-primary/10"
                  onClick={() => router.push(`/gameplan/${gameplan.id}`)}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl text-gradient">{gameplan.year}</CardTitle>
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    {gameplan.year_of && (
                      <CardDescription className="mt-2">
                        {gameplan.year_of}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full">
                      View Gameplan
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Past Year Gameplans */}
        {pastYearGameplans.length > 0 && (
          <div>
            <h2 className="text-2xl font-semibold mb-4 text-gradient">Past Gameplans</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pastYearGameplans.map((gameplan) => (
                <Card
                  key={gameplan.id}
                  className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/40 border-primary/10 opacity-90"
                  onClick={() => router.push(`/gameplan/${gameplan.id}`)}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl text-gradient">{gameplan.year}</CardTitle>
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    {gameplan.year_of && (
                      <CardDescription className="mt-2">
                        {gameplan.year_of}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full">
                      View Gameplan
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {gameplans.length === 0 && (
          <Card className="mt-8">
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>No gameplans yet. Create your first one to get started!</p>
            </CardContent>
          </Card>
        )}
      </div>
      <BottomNavbar />
      <div className="h-20" /> {/* Spacer for bottom navbar */}
    </div>
  )
}

