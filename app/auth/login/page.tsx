"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import { mockGameplans, mockUserProfile } from "@/lib/mock-data"
import { DemoOnboarding } from "@/components/demo-onboarding"

export const dynamic = 'force-dynamic'

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [showDemoOnboarding, setShowDemoOnboarding] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    // Check for error in URL params
    const error = new URLSearchParams(window.location.search).get('error')
    if (error) {
      toast({
        title: "Error",
        description: decodeURIComponent(error),
        variant: "destructive",
      })
    }
  }, [toast])

      async function handleLogin(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)

        // Clear demo mode data when logging in with real credentials
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem("demoMode")
          sessionStorage.removeItem("demoGameplans")
          sessionStorage.removeItem("demoUserProfile")
        }

        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          })
        } else {
          router.push("/dashboard")
        }

        setLoading(false)
      }

          async function handleDemoMode() {
            // Check if user has seen onboarding before
            const hasSeenOnboarding = typeof window !== 'undefined' && localStorage.getItem("demoOnboardingSeen") === "true"
            
            // Store demo mode flag in sessionStorage
            sessionStorage.setItem("demoMode", "true")
            sessionStorage.setItem("demoGameplans", JSON.stringify(mockGameplans))
            sessionStorage.setItem("demoUserProfile", JSON.stringify(mockUserProfile))
            
            // Create a mock session
            await supabase.auth.setSession({
              access_token: "demo-token",
              refresh_token: "demo-refresh-token",
            })
            
            // Show onboarding if user hasn't seen it
            if (!hasSeenOnboarding) {
              setShowDemoOnboarding(true)
            } else {
              router.push("/dashboard")
            }
          }

          function handleOnboardingComplete() {
            setShowDemoOnboarding(false)
            router.push("/dashboard")
          }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/30 p-4">
      <Card className="w-full max-w-md border-primary/20 shadow-lg">
        <CardHeader className="space-y-4">
          <div className="flex justify-center">
            <Image
              src="/icon.svg"
              alt="Huddle Logo"
              width={120}
              height={120}
              className="h-24 w-24"
              priority
            />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-3xl font-bold text-center text-gradient">Huddle</CardTitle>
            <CardDescription className="text-center">
              Sign in to your account
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
                <Button type="submit" className="w-full gradient-primary text-white hover:opacity-90 shadow-md" disabled={loading}>
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
          </form>
          <div className="mt-4 space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or</span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full border-primary/20 hover:bg-primary/5"
              onClick={handleDemoMode}
            >
              Try Demo Mode
            </Button>
            <div className="text-center text-sm">
              <span className="text-muted-foreground">Don't have an account? </span>
              <Link href="/auth/signup" className="text-primary hover:underline">
                Sign up
              </Link>
            </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Demo Onboarding Modal */}
          <DemoOnboarding
            open={showDemoOnboarding}
            onOpenChange={(open) => {
              if (!open) {
                handleOnboardingComplete()
              } else {
                setShowDemoOnboarding(open)
              }
            }}
          />
        </div>
      )
    }

