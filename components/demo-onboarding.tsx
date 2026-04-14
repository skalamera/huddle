"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight, Target, Calendar, TrendingUp, Sparkles, CheckCircle2, Newspaper, FileText, BarChart3, Bot, Hand } from "lucide-react"
import { cn } from "@/lib/utils"
import Image from "next/image"

interface DemoOnboardingProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const slides = [
  {
    title: "Welcome to Huddle!",
    description: "Your personal gameplan companion and AI assistant for achieving your goals",
    content: (
      <div className="space-y-4 text-center">
        <div className="flex justify-center mb-6">
          <Image
            src="/icon.svg"
            alt="Huddle Logo"
            width={120}
            height={120}
            className="h-24 w-24"
          />
        </div>
        <p className="text-lg text-muted-foreground">
          Huddle helps you create yearly gameplans, track your progress, and stay motivated on your journey to success.
        </p>
      </div>
    ),
  },
  {
    title: "Create Your Gameplan",
    description: "Set your year theme, objectives, and goals",
    content: (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-primary/20 bg-gradient-accent">
            <Target className="h-8 w-8 text-primary mb-2" />
            <h3 className="font-semibold mb-1">Objectives</h3>
            <p className="text-sm text-muted-foreground">Set goals with deadlines and track progress</p>
          </div>
          <div className="p-4 rounded-lg border border-primary/20 bg-gradient-accent">
            <Calendar className="h-8 w-8 text-primary mb-2" />
            <h3 className="font-semibold mb-1">Year Theme</h3>
            <p className="text-sm text-muted-foreground">Define what your year is all about</p>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-primary/20 bg-gradient-accent">
          <CheckCircle2 className="h-8 w-8 text-primary mb-2" />
          <h3 className="font-semibold mb-1">Track Everything</h3>
          <p className="text-sm text-muted-foreground">Values, hobbies, health goals, financial investments, and more</p>
        </div>
      </div>
    ),
  },
  {
    title: "Track Your Progress",
    description: "Monitor deadlines and daily habits",
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-lg border border-orange-200 bg-orange-50/50">
          <Calendar className="h-8 w-8 text-orange-600 mb-2" />
          <h3 className="font-semibold mb-2">Upcoming Deadlines</h3>
          <p className="text-sm text-muted-foreground mb-3">Never miss an important deadline</p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Complete certification</span>
              <span className="font-semibold">Jun 29</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Launch business</span>
              <span className="font-semibold">Sep 15</span>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-primary/30 bg-gradient-accent">
          <TrendingUp className="h-8 w-8 text-primary mb-2" />
          <h3 className="font-semibold mb-2">Daily Progress</h3>
          <p className="text-sm text-muted-foreground">Track recurring objectives with frequency goals</p>
          <div className="mt-3 h-2 w-full rounded-full bg-muted">
            <div className="h-full gradient-primary rounded-full" style={{ width: "65%" }} />
          </div>
          <p className="text-xs text-muted-foreground mt-2">13/20 workouts this week</p>
        </div>
      </div>
    ),
  },
  {
    title: "AI-Powered Features",
    description: "Get personalized help and inspiration",
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-lg border border-primary/30 bg-gradient-accent">
          <div className="inline-flex items-center justify-center rounded-full gradient-primary p-3 mb-3 w-14 h-14">
            <Image
              src="/ai chat.svg"
              alt="AI Assistant"
              width={32}
              height={32}
              className="h-8 w-8"
            />
          </div>
          <h3 className="font-semibold mb-2">AI Assistant</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Chat with your personal AI coach about your goals, get career advice, and stay motivated.
          </p>
          <div className="bg-background rounded p-3 text-sm">
            <p className="text-muted-foreground italic">"How can I stay consistent with my gym routine?"</p>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-primary/20 bg-gradient-accent">
          <Sparkles className="h-8 w-8 text-primary mb-2" />
          <h3 className="font-semibold mb-2">Smart Suggestions</h3>
          <p className="text-sm text-muted-foreground">
            AI-generated quotes and emojis tailored to your gameplan
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Personalized News",
    description: "Stay informed with articles relevant to your goals",
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-lg border border-primary/30 bg-gradient-accent">
          <Newspaper className="h-8 w-8 text-primary mb-2" />
          <h3 className="font-semibold mb-2">AI-Generated Keywords</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Our AI analyzes your gameplan and generates relevant search keywords to find articles that matter to you.
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">fitness trends</span>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">investment strategies</span>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">career growth</span>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-primary/20 bg-gradient-accent">
          <h3 className="font-semibold mb-2">Relevant Articles</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Get curated news articles from Google News that align with your objectives, values, and interests.
          </p>
          <div className="bg-background rounded p-3 text-sm space-y-2">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-medium text-xs">Latest Fitness Trends for 2026</p>
                <p className="text-xs text-muted-foreground mt-1">TechCrunch • 2 hours ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    title: "You're All Set!",
    description: "Start exploring your demo gameplan",
    content: (
      <div className="space-y-4 text-center">
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-gradient-primary p-6">
            <CheckCircle2 className="h-12 w-12 text-white" />
          </div>
        </div>
        <p className="text-lg text-muted-foreground">
          You now have access to a complete demo gameplan with sample data. Explore all the features and see how Huddle can help you achieve your goals!
        </p>
        <div className="grid grid-cols-3 gap-2 mt-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-gradient">2</div>
            <div className="text-xs text-muted-foreground">Gameplans</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gradient">5+</div>
            <div className="text-xs text-muted-foreground">Objectives</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gradient">∞</div>
            <div className="text-xs text-muted-foreground">Possibilities</div>
          </div>
        </div>
      </div>
    ),
  },
]

export function DemoOnboarding({ open, onOpenChange }: DemoOnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [dontShowAgain, setDontShowAgain] = useState(false)

  useEffect(() => {
    if (open) {
      setCurrentSlide(0)
      setDontShowAgain(false)
    }
  }, [open])

  function handleNext() {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1)
    } else {
      // Set flag to open AI assistant when dashboard loads
      if (typeof window !== 'undefined') {
        sessionStorage.setItem("openAIAssistant", "true")
      }
      handleClose()
    }
  }

  function handlePrevious() {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1)
    }
  }

  function handleClose() {
    if (dontShowAgain) {
      localStorage.setItem("demoOnboardingSeen", "true")
    }
    onOpenChange(false)
  }

  const isLastSlide = currentSlide === slides.length - 1

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0 [&>button]:hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <DialogTitle className="text-2xl font-bold text-gradient flex items-center justify-center gap-2">
            {currentSlide === 0 && <Hand className="h-6 w-6 text-primary" />}
            {currentSlide === 1 && <FileText className="h-6 w-6 text-primary" />}
            {currentSlide === 2 && <BarChart3 className="h-6 w-6 text-primary" />}
            {currentSlide === 3 && <Bot className="h-6 w-6 text-primary" />}
            {currentSlide === 4 && <Newspaper className="h-6 w-6 text-primary" />}
            {currentSlide === 5 && <CheckCircle2 className="h-6 w-6 text-primary" />}
            {slides[currentSlide].title}
          </DialogTitle>
          <DialogDescription className="mt-2 text-base">
            {slides[currentSlide].description}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {slides[currentSlide].content}
        </div>

        <div className="px-6 py-4 border-t bg-muted/30">
          {/* Progress dots */}
          <div className="flex justify-center gap-2 mb-4">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={cn(
                  "h-2 rounded-full transition-all",
                  index === currentSlide
                    ? "w-8 bg-primary"
                    : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                )}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mb-3">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentSlide === 0}
              className="flex items-center gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <Button
              onClick={handleNext}
              className="gradient-primary text-white hover:opacity-90 flex items-center gap-2"
            >
              {isLastSlide ? "Get Started" : "Next"}
              {!isLastSlide && <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>

          {/* Don't show again checkbox */}
          <div className="flex items-center justify-center gap-2">
            <Checkbox
              id="dont-show-again"
              checked={dontShowAgain}
              onCheckedChange={(checked) => setDontShowAgain(checked === true)}
            />
            <Label
              htmlFor="dont-show-again"
              className="text-sm text-muted-foreground cursor-pointer"
            >
              Don't show this again
            </Label>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

