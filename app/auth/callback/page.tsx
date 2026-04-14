"use client"

import { useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import Image from "next/image"

export const dynamic = 'force-dynamic'

function CallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    async function handleCallback() {
      // Get the hash from the URL (Supabase email confirmation uses hash)
      const hash = window.location.hash
      
      if (hash) {
        // Extract access_token and refresh_token from hash
        const params = new URLSearchParams(hash.substring(1))
        const accessToken = params.get('access_token')
        const refreshToken = params.get('refresh_token')

        if (accessToken && refreshToken) {
          // Clear demo mode data when establishing real session
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem("demoMode")
            sessionStorage.removeItem("demoGameplans")
            sessionStorage.removeItem("demoUserProfile")
          }

          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })

          if (error) {
            router.push(`/auth/login?error=${encodeURIComponent(error.message)}`)
          } else {
            router.push('/dashboard')
          }
        } else {
          router.push('/auth/login?error=Invalid confirmation link')
        }
      } else {
        // Check for code parameter (OAuth flow)
        const code = searchParams.get('code')
        if (code) {
          // Clear demo mode data when establishing real session
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem("demoMode")
            sessionStorage.removeItem("demoGameplans")
            sessionStorage.removeItem("demoUserProfile")
          }

          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) {
            router.push(`/auth/login?error=${encodeURIComponent(error.message)}`)
          } else {
            router.push('/dashboard')
          }
        } else {
          router.push('/auth/login')
        }
      }
    }

    handleCallback()
  }, [router, searchParams])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Image
            src="/logo.svg"
            alt="Huddle Logo"
            width={80}
            height={80}
            className="h-20 w-20 animate-pulse"
          />
        </div>
        <h2 className="text-2xl font-semibold">Confirming your email...</h2>
        <p className="text-muted-foreground">Please wait while we verify your account.</p>
      </div>
    </div>
  )
}

export default function CallbackPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Image
              src="/icon.svg"
              alt="Huddle Logo"
              width={80}
              height={80}
              className="h-20 w-20 animate-pulse"
            />
          </div>
          <h2 className="text-2xl font-semibold">Loading...</h2>
        </div>
      </div>
    }>
      <CallbackContent />
    </Suspense>
  )
}

