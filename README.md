# Huddle - Your Personal Gameplan

A modern, interactive web application for creating and tracking your yearly gameplans and goals. Built with Next.js 14, TypeScript, Tailwind CSS, and Supabase.

## Features

- 🔐 **Authentication**: Secure username/password login system
- 📝 **Gameplan Creation**: Multi-step wizard to create comprehensive yearly gameplans
- 🎯 **Progress Tracking**: Interactive checkboxes and deadline tracking for objectives
- 🤖 **AI-Powered Quotes**: Gemini AI suggests motivational quotes based on your goals
- 📊 **Dashboard**: View and manage multiple gameplans by year
- 📱 **Mobile-Friendly**: Responsive design that works on all devices
- ✨ **Modern UI**: Sleek, minimal interface built with Radix UI and Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Gemini API key (for quote generation)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/skalamera/huddle.git
cd huddle
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
huddle/
├── app/                    # Next.js app directory
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Main dashboard
│   ├── gameplan/          # Gameplan creation and viewing
│   └── layout.tsx         # Root layout
├── components/            # React components
│   └── ui/               # UI component library
├── lib/                   # Utility functions
│   ├── supabase.ts       # Supabase client
│   ├── gemini.ts         # Gemini API integration
│   └── utils.ts          # Utility functions
└── hooks/                 # Custom React hooks
```

## Database Schema

The application uses Supabase PostgreSQL with the following main table:

- **gameplans**: Stores user gameplans with all sections (year, theme, objectives, quotes, etc.)

## Deployment

The application is deployed on Vercel. To deploy:

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

## Technologies Used

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **Supabase** - Backend as a service (Auth + Database)
- **Radix UI** - Accessible component primitives
- **Gemini API** - AI-powered quote generation
- **Lucide React** - Icon library

## License

MIT

