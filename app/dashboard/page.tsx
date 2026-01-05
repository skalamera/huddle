"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, LogOut, Calendar } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"

export const dynamic = 'force-dynamic'

interface Gameplan {
  id: string
  year: number
  year_of?: string
  helpful_quotes?: string[]
}

export default function DashboardPage() {
  const [gameplans, setGameplans] = useState<Gameplan[]>([])
  const [loading, setLoading] = useState(true)
  const [randomQuote, setRandomQuote] = useState<string>("")
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }

      const { data, error } = await supabase
        .from("gameplans")
        .select("id, year, year_of, helpful_quotes")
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
        
        // Get random quote from all gameplans
        const allQuotes = (data || [])
          .flatMap(gp => gp.helpful_quotes || [])
          .filter(q => q && q.trim().length > 0)
        
        if (allQuotes.length > 0) {
          const randomIndex = Math.floor(Math.random() * allQuotes.length)
          setRandomQuote(allQuotes[randomIndex])
        }
      }

      setLoading(false)
    }

    loadData()
  }, [router, toast])

  async function handleLogout() {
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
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
              <h1 className="text-4xl font-bold">Huddle</h1>
              <p className="text-muted-foreground mt-1">Your Personal Gameplan</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Random Quote Display */}
        {randomQuote && (
          <Card className="mb-8 border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="pt-6">
              <p className="text-center text-lg italic text-foreground">
                "{randomQuote}"
              </p>
            </CardContent>
          </Card>
        )}

        {/* Create New Gameplan */}
        <div className="mb-8">
          <Button
            onClick={() => router.push(`/gameplan/create?year=${currentYear}`)}
            className="w-full sm:w-auto"
            size="lg"
          >
            <Plus className="mr-2 h-5 w-5" />
            Create {currentYear} Gameplan
          </Button>
        </div>

        {/* Gameplans List */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gameplans.map((gameplan) => (
            <Card
              key={gameplan.id}
              className="cursor-pointer transition-all hover:shadow-lg"
              onClick={() => router.push(`/gameplan/${gameplan.id}`)}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl">{gameplan.year}</CardTitle>
                  <Calendar className="h-5 w-5 text-muted-foreground" />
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

        {gameplans.length === 0 && (
          <Card className="mt-8">
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>No gameplans yet. Create your first one to get started!</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

