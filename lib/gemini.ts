export async function generateQuotes(context: string): Promise<string[]> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=AIzaSyBwsUUYP4X25zDH_2qjGUXh89VgAFFfKlU`,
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
                  text: `Based on the following personal goals and values, suggest 5-7 motivational quotes that would be relevant and inspiring. Make them concise, actionable, and relatable. Return ONLY the quotes, one per line, without numbering or bullet points.

Context:
${context}

Quotes:`,
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to generate quotes')
    }

    const data = await response.json()
    const text = data.candidates[0]?.content?.parts[0]?.text || ''
    
    // Extract quotes from the response
    const quotes = text
      .split('\n')
      .map((line: string) => line.trim())
      .filter((line: string) => line.length > 0 && !line.match(/^\d+[\.\)]/))
      .map((line: string) => line.replace(/^["']|["']$/g, '').trim())
      .filter((line: string) => line.length > 0)
      .slice(0, 7)

    return quotes.length > 0 ? quotes : [
      "Progress over perfection",
      "Move with urgency",
      "Think less, act more"
    ]
  } catch (error) {
    console.error('Error generating quotes:', error)
    return [
      "Progress over perfection",
      "Move with urgency",
      "Think less, act more"
    ]
  }
}

