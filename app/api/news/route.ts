import { NextRequest, NextResponse } from 'next/server'
import { XMLParser } from 'fast-xml-parser'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q')
  const maxResults = parseInt(searchParams.get('max') || '20')

  if (!query) {
    return NextResponse.json(
      { error: 'Query parameter "q" is required' },
      { status: 400 }
    )
  }

  try {
    // Encode the query for URL
    const encodedQuery = encodeURIComponent(query)
    
    // Google News RSS endpoint
    const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=en-US&gl=US&ceid=US:en`
    
    // Fetch the RSS feed (server-side, no CORS issues)
    const response = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Huddle/1.0)',
      },
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch RSS feed: ${response.statusText}`)
    }

    const xmlText = await response.text()

    // Parse the RSS feed
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
    })

    const jsonObj = parser.parse(xmlText)
    const items = jsonObj?.rss?.channel?.item || []

    // Transform to our article format
    const articles = items.slice(0, maxResults).map((item: any) => {
      // Google News RSS format
      const title = item.title || ''
      const link = item.link || ''
      const pubDate = item.pubDate || ''
      const source = item.source?.['@_url'] || item.source || 'Google News'
      const description = item.description || ''
      
      // Extract snippet from description (remove HTML tags)
      const snippet = description
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .trim()
        .substring(0, 150)

      return {
        title,
        link,
        pubDate,
        source,
        snippet: snippet || undefined,
      }
    })

    return NextResponse.json({ articles })
  } catch (error) {
    console.error('Error fetching Google News RSS:', error)
    return NextResponse.json(
      { error: 'Failed to fetch news articles' },
      { status: 500 }
    )
  }
}

