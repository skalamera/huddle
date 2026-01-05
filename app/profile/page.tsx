"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { BottomNavbar } from "@/components/navbar"
import { Save } from "lucide-react"
import { mockUserProfile } from "@/lib/mock-data"

export const dynamic = 'force-dynamic'

interface UserProfile {
  name: string
  birthday: string
  profession: string
  email: string
}

export default function ProfilePage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<UserProfile>({
    name: "",
    birthday: "",
    profession: "",
    email: "",
  })

  useEffect(() => {
    async function loadProfile() {
      // Check if demo mode is active
      const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
      
      if (isDemoMode) {
        // Load mock profile
        const storedProfile = sessionStorage.getItem("demoUserProfile")
        if (storedProfile) {
          const profileData = JSON.parse(storedProfile)
          setProfile({
            name: profileData.name || "",
            birthday: profileData.birthday || "",
            profession: profileData.profession || "",
            email: profileData.email || "",
          })
        } else {
          setProfile({
            name: mockUserProfile.name || "",
            birthday: mockUserProfile.birthday || "",
            profession: mockUserProfile.profession || "",
            email: mockUserProfile.email || "",
          })
        }
        setLoading(false)
        return
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push("/auth/login")
        return
      }

      // Load profile
      const { data: profileData } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .single()

      if (profileData) {
        setProfile({
          name: profileData.name || "",
          birthday: profileData.birthday || "",
          profession: profileData.profession || "",
          email: user.email || "",
        })
      } else {
        setProfile({
          name: "",
          birthday: "",
          profession: "",
          email: user.email || "",
        })
      }

      setLoading(false)
    }

    loadProfile()
  }, [router])

  async function handleSave() {
    setSaving(true)
    
    const isDemoMode = typeof window !== 'undefined' && sessionStorage.getItem("demoMode") === "true"
    
    if (isDemoMode) {
      // Update mock profile in sessionStorage
      const updatedProfile = {
        ...mockUserProfile,
        name: profile.name,
        birthday: profile.birthday,
        profession: profile.profession,
        email: profile.email,
      }
      sessionStorage.setItem("demoUserProfile", JSON.stringify(updatedProfile))
      toast({
        title: "Success",
        description: "Profile updated successfully! (Demo Mode)",
      })
      setSaving(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push("/auth/login")
      return
    }

    const { error } = await supabase
      .from("user_profiles")
      .upsert({
        id: user.id,
        name: profile.name,
        birthday: profile.birthday || null,
        profession: profile.profession,
        email: profile.email,
        updated_at: new Date().toISOString(),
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
        description: "Profile updated successfully!",
      })
    }

    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-20">
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-gradient">Profile</CardTitle>
            <CardDescription>Manage your personal information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                placeholder="Your name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={profile.email}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthday">Birthday</Label>
              <Input
                id="birthday"
                type="date"
                value={profile.birthday}
                onChange={(e) => setProfile({ ...profile, birthday: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profession">Profession</Label>
              <Input
                id="profession"
                value={profile.profession}
                onChange={(e) => setProfile({ ...profile, profession: e.target.value })}
                placeholder="e.g., Software Engineer, Designer, etc."
              />
            </div>

            <Button
              onClick={handleSave}
              className="w-full gradient-primary text-white hover:opacity-90 shadow-md"
              disabled={saving}
            >
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>
      </div>
      <BottomNavbar />
    </div>
  )
}

