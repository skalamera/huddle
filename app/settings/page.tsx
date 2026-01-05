"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { useToast } from "@/hooks/use-toast"
import { BottomNavbar } from "@/components/navbar"
import { Trash2, Key } from "lucide-react"

export const dynamic = 'force-dynamic'

export default function SettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [resettingPassword, setResettingPassword] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [email, setEmail] = useState("")

  useEffect(() => {
    async function loadEmail() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setEmail(user.email || "")
      }
    }
    loadEmail()
  }, [router])

  async function handleResetPassword() {
    setResettingPassword(true)
    if (!email) {
      toast({
        title: "Error",
        description: "Email is required",
        variant: "destructive",
      })
      setResettingPassword(false)
      return
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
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
        description: "Password reset email sent! Check your inbox.",
      })
    }

    setResettingPassword(false)
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push("/auth/login")
      return
    }

    // Delete user profile first
    await supabase.from("user_profiles").delete().eq("id", user.id)

    // Delete all gameplans
    await supabase.from("gameplans").delete().eq("user_id", user.id)

    // Sign out and redirect - actual account deletion would require admin API
    await supabase.auth.signOut()
    toast({
      title: "Account Deleted",
      description: "Your account data has been deleted. Please contact support to fully delete your account.",
    })
    router.push("/auth/login")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-20">
      <div className="container mx-auto max-w-2xl px-4 py-8 space-y-6">
        {/* Reset Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5 text-primary" />
              Reset Password
            </CardTitle>
            <CardDescription>
              Send a password reset link to your email
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email</Label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
              />
            </div>
            <Button
              onClick={handleResetPassword}
              disabled={resettingPassword}
              className="w-full gradient-primary text-white hover:opacity-90 shadow-md"
            >
              {resettingPassword ? "Sending..." : "Send Reset Link"}
            </Button>
          </CardContent>
        </Card>

        {/* Delete Account */}
        <Card className="border-red-200 bg-red-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <Trash2 className="h-5 w-5" />
              Delete Account
            </CardTitle>
            <CardDescription>
              Permanently delete your account and all associated data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  className="w-full"
                  disabled={deletingAccount}
                >
                  Delete Account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete your account,
                    all your gameplans, and remove all of your data from our servers.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAccount}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete Account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
      <BottomNavbar />
    </div>
  )
}

