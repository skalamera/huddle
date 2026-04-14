// Utility functions for fetching and parsing Google News RSS feeds

export interface NewsArticle {
  title: string
  link: string
  pubDate: string
  source: string
  snippet?: string
}

/**
 * Parse RSS XML feed and extract articles
 */
export function parseRSSFeed(xmlText: string): NewsArticle[] {
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml')
  
  const items = xmlDoc.querySelectorAll('item')
  const articles: NewsArticle[] = []
  
  items.forEach((item) => {
    const title = item.querySelector('title')?.textContent || ''
    const link = item.querySelector('link')?.textContent || ''
    const pubDate = item.querySelector('pubDate')?.textContent || ''
    const source = item.querySelector('source')?.textContent || item.querySelector('source')?.getAttribute('url') || ''
    const description = item.querySelector('description')?.textContent || ''
    
    // Extract snippet from description (remove HTML tags)
    const snippet = description
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim()
      .substring(0, 150)
    
    if (title && link) {
      articles.push({
        title,
        link,
        pubDate,
        source: source || 'Google News',
        snippet: snippet || undefined,
      })
    }
  })
  
  return articles
}

/**
 * Fetch Google News RSS feed via Next.js API route
 */
export async function fetchGoogleNewsRSS(query: string, maxResults: number = 20): Promise<NewsArticle[]> {
  try {
    // Use Next.js API route to avoid CORS issues
    const response = await fetch(`/api/news?q=${encodeURIComponent(query)}&max=${maxResults}`)
    
    if (!response.ok) {
      throw new Error('Failed to fetch news feed')
    }
    
    const data = await response.json()
    
    if (data.error) {
      throw new Error(data.error)
    }
    
    return data.articles || []
  } catch (error) {
    console.error('Error fetching Google News RSS:', error)
    throw error
  }
}

/**
 * Generate search keywords from gameplan using Gemini AI
 */
export async function generateNewsKeywords(gameplan: {
  year_of?: string
  objectives?: Array<{ text: string }>
  values?: string[]
  hobbies?: string[]
  health?: string[]
  financial_investments?: Array<{ name: string }> | string[]
  my_things?: string[]
}): Promise<string[]> {
  try {
    // Build context from gameplan
    const context = `
Year Theme: ${gameplan.year_of || 'Not specified'}
Objectives: ${(gameplan.objectives || []).map(o => o.text).join(', ') || 'Not specified'}
Values: ${(gameplan.values || []).join(', ') || 'Not specified'}
Hobbies: ${(gameplan.hobbies || []).join(', ') || 'Not specified'}
Health Goals: ${(gameplan.health || []).join(', ') || 'Not specified'}
Financial Investments: ${(gameplan.financial_investments || []).map(f => typeof f === 'string' ? f : f.name).join(', ') || 'Not specified'}
My Things: ${(gameplan.my_things || []).join(', ') || 'Not specified'}
`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=AIzaSyDHAkpE9n-5bT8iyImXDf03lpWEtmfKC20`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Based on the following personal gameplan, generate 3-5 relevant search keywords for finding news articles that would be helpful and inspiring for achieving these goals.

IMPORTANT: Return ONLY a JSON array of keyword strings. No explanations, no extra text. Just the JSON array.

Example format:
["fitness trends", "investment strategies", "career development"]

Gameplan:
${context}

Keywords (JSON array):`,
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to generate keywords')
    }

    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    // Extract JSON array from response
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      try {
        const keywords = JSON.parse(jsonMatch[0])
        if (Array.isArray(keywords) && keywords.length > 0) {
          return keywords.slice(0, 5) // Limit to 5 keywords
        }
      } catch (e) {
        console.error('Failed to parse keywords JSON:', e)
      }
    }

    // Fallback: generate simple keywords from gameplan data
    const fallbackKeywords: string[] = []
    if (gameplan.year_of) fallbackKeywords.push(gameplan.year_of)
    if (gameplan.objectives && gameplan.objectives.length > 0) {
      fallbackKeywords.push(gameplan.objectives[0].text)
    }
    if (gameplan.values && gameplan.values.length > 0) {
      fallbackKeywords.push(gameplan.values[0])
    }
    if (gameplan.hobbies && gameplan.hobbies.length > 0) {
      fallbackKeywords.push(gameplan.hobbies[0])
    }
    
    return fallbackKeywords.slice(0, 5)
  } catch (error) {
    console.error('Error generating keywords:', error)
    // Return fallback keywords
    const fallbackKeywords: string[] = []
    if (gameplan.year_of) fallbackKeywords.push(gameplan.year_of)
    if (gameplan.objectives && gameplan.objectives.length > 0) {
      fallbackKeywords.push(gameplan.objectives[0].text)
    }
    return fallbackKeywords
  }
}

