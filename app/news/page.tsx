"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ExternalLink, RefreshCw, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import { BottomNavbar } from "@/components/navbar"
import { fetchGoogleNewsRSS, generateNewsKeywords, NewsArticle } from "@/lib/news"
import { mockGameplans } from "@/lib/mock-data"

export const dynamic = 'force-dynamic'

interface Gameplan {
  id: string
  year: number
  year_of?: string
  objectives?: Array<{ text: string }>
  values?: string[]
  hobbies?: string[]
  health?: string[]
  financial_investments?: Array<{ name: string }> | string[]
  my_things?: string[]
}

export default function NewsPage() {
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [keywords, setKeywords] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentGameplan, setCurrentGameplan] = useState<Gameplan | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    async function loadNews() {
      setLoading(true)
      
      try {
        const currentYear = new Date().getFullYear()
        
        // Check if demo mode is active
        const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
        
        let gameplan: Gameplan | null = null
        
        if (isDemoMode) {
          // Load mock data
          const storedGameplans = sessionStorage.getItem("demoGameplans")
          if (storedGameplans) {
            const gameplans = JSON.parse(storedGameplans)
            gameplan = gameplans.find((gp: any) => gp.year === currentYear) || gameplans[0] || null
          }
        } else {
          // Check for real session first
          const { data: { session } } = await supabase.auth.getSession()
          
          if (!session) {
            router.push("/auth/login")
            return
          }

          // Fetch current year gameplan
          const { data, error } = await supabase
            .from("gameplans")
            .select("id, year, year_of, objectives, values, hobbies, health, financial_investments, my_things")
            .eq("year", currentYear)
            .order("created_at", { ascending: false })
            .limit(1)
            .single()

          if (!error && data) {
            gameplan = data
          } else {
            // Fallback to most recent gameplan
            const { data: allData } = await supabase
              .from("gameplans")
              .select("id, year, year_of, objectives, values, hobbies, health, financial_investments, my_things")
              .order("year", { ascending: false })
              .limit(1)
              .single()
            
            if (allData) {
              gameplan = allData
            }
          }
        }

        if (!gameplan) {
          toast({
            title: "No Gameplan Found",
            description: "Create a gameplan to get personalized news recommendations.",
            variant: "destructive",
          })
          setLoading(false)
          return
        }

        setCurrentGameplan(gameplan)

        // Generate keywords from gameplan
        const generatedKeywords = await generateNewsKeywords(gameplan)
        setKeywords(generatedKeywords)

        if (generatedKeywords.length === 0) {
          toast({
            title: "No Keywords Generated",
            description: "Could not generate search keywords from your gameplan.",
            variant: "destructive",
          })
          setLoading(false)
          return
        }

        // Fetch news for each keyword (combine results)
        const allArticles: NewsArticle[] = []
        
        for (const keyword of generatedKeywords.slice(0, 3)) {
          try {
            const keywordArticles = await fetchGoogleNewsRSS(keyword, 5)
            allArticles.push(...keywordArticles)
          } catch (error) {
            console.error(`Error fetching news for keyword "${keyword}":`, error)
          }
        }

        // Remove duplicates based on title
        const uniqueArticles = allArticles.filter((article, index, self) =>
          index === self.findIndex((a) => a.title === article.title)
        )

        // Sort by date (newest first)
        uniqueArticles.sort((a, b) => {
          const dateA = new Date(a.pubDate).getTime()
          const dateB = new Date(b.pubDate).getTime()
          return dateB - dateA
        })

        setArticles(uniqueArticles.slice(0, 20)) // Limit to 20 articles
      } catch (error) {
        console.error('Error loading news:', error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load news articles.",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadNews()
  }, [router, toast])

  async function handleRefresh() {
    setRefreshing(true)
    
    try {
      if (!currentGameplan) return

      // Regenerate keywords
      const generatedKeywords = await generateNewsKeywords(currentGameplan)
      setKeywords(generatedKeywords)

      if (generatedKeywords.length === 0) {
        toast({
          title: "No Keywords Generated",
          description: "Could not generate search keywords from your gameplan.",
          variant: "destructive",
        })
        setRefreshing(false)
        return
      }

      // Fetch fresh news
      const allArticles: NewsArticle[] = []
      
      for (const keyword of generatedKeywords.slice(0, 3)) {
        try {
          const keywordArticles = await fetchGoogleNewsRSS(keyword, 5)
          allArticles.push(...keywordArticles)
        } catch (error) {
          console.error(`Error fetching news for keyword "${keyword}":`, error)
        }
      }

      // Remove duplicates
      const uniqueArticles = allArticles.filter((article, index, self) =>
        index === self.findIndex((a) => a.title === article.title)
      )

      // Sort by date
      uniqueArticles.sort((a, b) => {
        const dateA = new Date(a.pubDate).getTime()
        const dateB = new Date(b.pubDate).getTime()
        return dateB - dateA
      })

      setArticles(uniqueArticles.slice(0, 20))
      
      toast({
        title: "Refreshed",
        description: "News articles updated successfully.",
      })
    } catch (error) {
      console.error('Error refreshing news:', error)
      toast({
        title: "Error",
        description: "Failed to refresh news articles.",
        variant: "destructive",
      })
    } finally {
      setRefreshing(false)
    }
  }

  function formatDate(dateString: string): string {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffTime = Math.abs(now.getTime() - date.getTime())
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

      if (diffDays === 0) return 'Today'
      if (diffDays === 1) return 'Yesterday'
      if (diffDays < 7) return `${diffDays} days ago`
      
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })
    } catch {
      return dateString
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Image
              src="/icon.svg"
              alt="Huddle Logo"
              width={64}
              height={64}
              className="h-16 w-16 animate-pulse"
            />
          </div>
          <div className="animate-pulse text-muted-foreground">Loading personalized news...</div>
        </div>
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
              <h1 className="text-4xl font-bold text-gradient">News</h1>
              <p className="text-muted-foreground mt-1">Personalized articles for your goals</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing || !currentGameplan}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Keywords */}
        {keywords.length > 0 && (
          <Card className="mb-6 border-primary/20 bg-gradient-accent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Sparkles className="h-4 w-4" />
                Search Keywords
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {keywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Articles */}
        {articles.length > 0 ? (
          <div className="space-y-4">
            {articles.map((article, index) => (
              <Card
                key={index}
                className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/40 border-primary/10"
                onClick={() => window.location.href = article.link}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{article.title}</CardTitle>
                      {article.snippet && (
                        <CardDescription className="line-clamp-2">
                          {article.snippet}
                        </CardDescription>
                      )}
                    </div>
                    <ExternalLink className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{article.source}</span>
                    <span>{formatDate(article.pubDate)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>No articles found. Try refreshing or check your gameplan.</p>
            </CardContent>
          </Card>
        )}
      </div>
      <BottomNavbar />
      <div className="h-20" /> {/* Spacer for bottom navbar */}
    </div>
  )
}

