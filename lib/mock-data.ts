export interface SubItem {
  text: string
  completed: boolean
}

export interface Objective {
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
  subItems?: SubItem[]
}

export interface FinancialInvestment {
  name: string
  goalAmount?: number
}

export interface Gameplan {
  id: string
  year: number
  year_of?: string
  my_things?: string[]
  things_in?: string[]
  things_out?: string[]
  values?: string[]
  objectives?: Objective[]
  financial_investments?: FinancialInvestment[]
  hobbies?: string[]
  health?: string[]
  helpful_quotes?: string[]
  emojis?: Record<string, Record<string, string>>
  created_at?: string
  updated_at?: string
}

export const mockGameplans: Gameplan[] = [
  {
    id: "demo-2026",
    year: 2026,
    year_of: "Getting physically fit, excelling at work, building meaningful relationships, and achieving financial independence",
    my_things: [
      "Family",
      "Investing",
      "Career Growth",
      "Health & Fitness",
      "Personal Development",
      "Creative Projects"
    ],
    things_in: [
      "Waking up at 5:30 AM",
      "Daily meditation",
      "Regular gym sessions",
      "Reading before bed",
      "Weekly date nights",
      "Networking events"
    ],
    things_out: [
      "Being a perfectionist",
      "Vaping",
      "Procrastination",
      "Negative self-talk",
      "Social media scrolling",
      "Late night snacking"
    ],
    values: [
      "Loyalty",
      "Curiosity",
      "Family First",
      "Integrity",
      "Growth Mindset",
      "Authenticity"
    ],
    objectives: [
      {
        text: "Going to gym consistently",
        completed: false,
        deadline: "2026-12-31",
        frequency: {
          value: 4,
          unit: "week"
        },
        frequencyProgress: {
          current: 2,
          periodStart: new Date().toISOString()
        },
        subItems: [
          { text: "Minimum 3 days/week", completed: true },
          { text: "Progressive overload on main lifts", completed: false },
          { text: "Cardio 2x per week", completed: true },
          { text: "Track all workouts", completed: true }
        ]
      },
      {
        text: "Complete advanced certification",
        completed: false,
        deadline: "2026-06-30",
        subItems: [
          { text: "Finish online course modules", completed: true },
          { text: "Pass practice exams", completed: false },
          { text: "Schedule final exam", completed: false },
          { text: "Submit certification application", completed: false }
        ]
      },
      {
        text: "Save $50,000 for down payment",
        completed: false,
        deadline: "2026-12-31",
        frequency: {
          value: 1,
          unit: "month"
        },
        frequencyProgress: {
          current: 0,
          periodStart: new Date().toISOString()
        },
        subItems: [
          { text: "Set up automatic transfers", completed: true },
          { text: "Reduce monthly expenses by 20%", completed: false },
          { text: "Increase income through side projects", completed: false }
        ]
      },
      {
        text: "Read 24 books this year",
        completed: false,
        deadline: "2026-12-31",
        frequency: {
          value: 2,
          unit: "month"
        },
        frequencyProgress: {
          current: 1,
          periodStart: new Date().toISOString()
        },
        subItems: [
          { text: "Read 30 minutes daily", completed: true },
          { text: "Join book club", completed: true },
          { text: "Mix fiction and non-fiction", completed: false }
        ]
      },
      {
        text: "Launch side business",
        completed: false,
        deadline: "2026-09-30",
        subItems: [
          { text: "Validate business idea", completed: true },
          { text: "Create business plan", completed: true },
          { text: "Build MVP", completed: false },
          { text: "Get first 10 customers", completed: false },
          { text: "Set up legal structure", completed: false }
        ]
      }
    ],
    financial_investments: [
      { name: "S&P 500 Index Fund", goalAmount: 25000 },
      { name: "Individual Stocks", goalAmount: 10000 },
      { name: "Cryptocurrency (BTC)", goalAmount: 5000 },
      { name: "Real Estate REITs", goalAmount: 15000 },
      { name: "Emergency Fund", goalAmount: 20000 },
      { name: "Roth IRA", goalAmount: 7000 }
    ],
    hobbies: [
      "Photography",
      "Playing guitar",
      "Rock climbing",
      "Cooking new recipes",
      "Traveling to new countries",
      "Writing blog posts"
    ],
    health: [
      "Gym 4x per week",
      "Better diet with meal prep",
      "Stop vaping",
      "Get 8 hours sleep",
      "Annual physical exam",
      "Mental health therapy sessions"
    ],
    helpful_quotes: [
      "Progress over perfection",
      "Move with urgency",
      "Think less, act more",
      "The best time to plant a tree was 20 years ago. The second best time is now.",
      "Success is the sum of small efforts repeated day in and day out",
      "You don't have to be great to start, but you have to start to be great",
      "Discipline is choosing between what you want now and what you want most"
    ],
    emojis: {
      my_things: {
        "Family": "👨‍👩‍👧‍👦",
        "Investing": "📈",
        "Career Growth": "💼",
        "Health & Fitness": "💪",
        "Personal Development": "📚",
        "Creative Projects": "🎨"
      },
      things_in: {
        "Waking up at 5:30 AM": "🌅",
        "Daily meditation": "🧘",
        "Regular gym sessions": "🏋️",
        "Reading before bed": "📖",
        "Weekly date nights": "💑",
        "Networking events": "🤝"
      },
      things_out: {
        "Being a perfectionist": "🚫",
        "Vaping": "💨",
        "Procrastination": "⏰",
        "Negative self-talk": "💭",
        "Social media scrolling": "📱",
        "Late night snacking": "🍪"
      },
      values: {
        "Loyalty": "🤝",
        "Curiosity": "🔍",
        "Family First": "❤️",
        "Integrity": "✨",
        "Growth Mindset": "🌱",
        "Authenticity": "💎"
      },
      financial_investments: {
        "S&P 500 Index Fund": "📊",
        "Individual Stocks": "📈",
        "Cryptocurrency (BTC)": "₿",
        "Real Estate REITs": "🏢",
        "Emergency Fund": "💰",
        "Roth IRA": "💵"
      },
      hobbies: {
        "Photography": "📸",
        "Playing guitar": "🎸",
        "Rock climbing": "🧗",
        "Cooking new recipes": "👨‍🍳",
        "Traveling to new countries": "✈️",
        "Writing blog posts": "✍️"
      },
      health: {
        "Gym 4x per week": "🏋️",
        "Better diet with meal prep": "🥗",
        "Stop vaping": "🚭",
        "Get 8 hours sleep": "😴",
        "Annual physical exam": "🏥",
        "Mental health therapy sessions": "🧠"
      }
    },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "demo-2025",
    year: 2025,
    year_of: "Building strong foundations, learning new skills, and establishing healthy habits",
    my_things: [
      "Learning",
      "Health",
      "Relationships",
      "Financial Stability",
      "Career"
    ],
    things_in: [
      "Morning routines",
      "Exercise",
      "Quality time with loved ones",
      "Budgeting",
      "Professional development"
    ],
    things_out: [
      "Stress eating",
      "Staying up too late",
      "Impulse purchases",
      "Skipping workouts",
      "Negative thinking"
    ],
    values: [
      "Honesty",
      "Perseverance",
      "Compassion",
      "Excellence",
      "Balance"
    ],
    objectives: [
      {
        text: "Complete online course",
        completed: true,
        deadline: "2025-03-15",
        subItems: [
          { text: "Watch all video lectures", completed: true },
          { text: "Complete assignments", completed: true },
          { text: "Pass final exam", completed: true }
        ]
      },
      {
        text: "Run 5K race",
        completed: false,
        deadline: "2025-05-20",
        frequency: {
          value: 3,
          unit: "week"
        },
        frequencyProgress: {
          current: 1,
          periodStart: new Date().toISOString()
        },
        subItems: [
          { text: "Follow training plan", completed: true },
          { text: "Build up to 5K distance", completed: false },
          { text: "Register for race", completed: false }
        ]
      }
    ],
    financial_investments: [
      { name: "401(k) Contribution", goalAmount: 22500 },
      { name: "High Yield Savings", goalAmount: 10000 }
    ],
    hobbies: [
      "Hiking",
      "Learning Spanish",
      "Gardening",
      "Yoga",
      "Chess"
    ],
    health: [
      "Regular exercise",
      "Balanced nutrition",
      "Adequate sleep",
      "Stress management",
      "Regular checkups"
    ],
    helpful_quotes: [
      "Small steps lead to big changes",
      "Consistency beats intensity",
      "You are capable of more than you know"
    ],
    emojis: {
      my_things: {
        "Learning": "📖",
        "Health": "💚",
        "Relationships": "👥",
        "Financial Stability": "💵",
        "Career": "💼"
      },
      things_in: {
        "Morning routines": "🌄",
        "Exercise": "🏃",
        "Quality time with loved ones": "❤️",
        "Budgeting": "📊",
        "Professional development": "🎓"
      },
      things_out: {
        "Stress eating": "🍔",
        "Staying up too late": "🌙",
        "Impulse purchases": "🛒",
        "Skipping workouts": "😴",
        "Negative thinking": "☁️"
      },
      values: {
        "Honesty": "💎",
        "Perseverance": "🔥",
        "Compassion": "💝",
        "Excellence": "⭐",
        "Balance": "⚖️"
      },
      financial_investments: {
        "401(k) Contribution": "💼",
        "High Yield Savings": "🏦"
      },
      hobbies: {
        "Hiking": "🥾",
        "Learning Spanish": "🇪🇸",
        "Gardening": "🌱",
        "Yoga": "🧘",
        "Chess": "♟️"
      },
      health: {
        "Regular exercise": "💪",
        "Balanced nutrition": "🥗",
        "Adequate sleep": "😴",
        "Stress management": "🧘",
        "Regular checkups": "🏥"
      }
    },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

export const mockUserProfile = {
  id: "demo-user-id",
  name: "Demo User",
  birthday: "1990-05-15",
  profession: "Software Engineer",
  email: "demo@huddle.app"
}

