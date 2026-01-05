export async function generateQuotes(context: string): Promise<string[]> {
  try {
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
                  text: `You are a motivational quote generator. Based on the following personal goals, values, and objectives, generate 5-7 unique, inspiring, and relevant motivational quotes.

IMPORTANT: Return ONLY the quotes, one per line. Do NOT include numbers, bullets, or any other formatting. Just the quotes themselves, each on its own line.

Context:
${context}

Generate quotes that are:
- Concise and memorable
- Actionable and inspiring
- Directly relevant to the goals mentioned
- Unique (not generic)

Quotes:`,
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Gemini API error:', errorText)
      throw new Error('Failed to generate quotes')
    }

    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    if (!text) {
      console.error('Empty response from Gemini:', data)
      throw new Error('Empty response from API')
    }
    
    // Extract quotes from the response - more robust parsing
    const lines = text.split('\n')
    const quotes = lines
      .map((line: string) => line.trim())
      .filter((line: string) => {
        // Filter out empty lines, numbers, bullets, and common prefixes
        if (!line || line.length < 5) return false
        if (line.match(/^(quotes?:|quote|here are|suggestions?:)/i)) return false
        if (line.match(/^\d+[\.\)\-\s]/)) return false
        if (line.match(/^[\-\*\•\◦]\s/)) return false
        return true
      })
      .map((line: string) => {
        // Remove quotes and common prefixes
        return line
          .replace(/^["'`]|["'`]$/g, '')
          .replace(/^quote\s*\d*:?\s*/i, '')
          .trim()
      })
      .filter((line: string) => line.length > 5 && line.length < 200)
      .slice(0, 7)

    if (quotes.length === 0) {
      console.error('No quotes extracted from:', text)
      throw new Error('No valid quotes found in response')
    }

    return quotes
  } catch (error) {
    console.error('Error generating quotes:', error)
    throw error // Don't return fallback quotes, let the UI handle it
  }
}

export async function generateEmojis(items: string[]): Promise<Record<string, string>> {
  try {
    const itemsText = items.filter(item => item.trim()).join('\n')
    
    if (!itemsText) {
      return {}
    }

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
                  text: `For each item below, suggest ONE appropriate emoji that represents it. Return ONLY a JSON object where keys are the items and values are single emojis. No explanations, no extra text.

Items:
${itemsText}

Return format (example):
{"Family": "👨‍👩‍👧‍👦", "Investing": "📈", "Career": "💼"}`,
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to generate emojis')
    }

    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    // Try to extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      try {
        const emojiMap = JSON.parse(jsonMatch[0])
        return emojiMap
      } catch (e) {
        console.error('Failed to parse emoji JSON:', e)
      }
    }

    return {}
  } catch (error) {
    console.error('Error generating emojis:', error)
    return {}
  }
}

export async function generateEmojiForText(text: string): Promise<string> {
  try {
    if (!text || !text.trim()) {
      return "✨"
    }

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
                  text: `Suggest ONE perfect emoji that represents this theme or goal. Return ONLY the emoji, nothing else.

Theme: ${text.trim()}

Emoji:`,
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to generate emoji')
    }

    const data = await response.json()
    const emojiText = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    // Extract emoji from response (might have quotes or extra text)
    const emojiMatch = emojiText.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u)
    if (emojiMatch) {
      return emojiMatch[0]
    }

    // Fallback emojis based on common themes
    const lowerText = text.toLowerCase()
    if (lowerText.includes('fit') || lowerText.includes('health') || lowerText.includes('gym')) return "💪"
    if (lowerText.includes('work') || lowerText.includes('career') || lowerText.includes('job')) return "💼"
    if (lowerText.includes('relationship') || lowerText.includes('family') || lowerText.includes('love')) return "❤️"
    if (lowerText.includes('money') || lowerText.includes('financial') || lowerText.includes('invest')) return "💰"
    if (lowerText.includes('learn') || lowerText.includes('grow') || lowerText.includes('develop')) return "🌱"
    if (lowerText.includes('travel') || lowerText.includes('adventure') || lowerText.includes('explore')) return "✈️"
    
    return "✨"
  } catch (error) {
    console.error('Error generating emoji:', error)
    return "✨"
  }
}
