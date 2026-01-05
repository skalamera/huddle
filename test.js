// Using built-in fetch (Node.js 18+)
async function getDayFromGemini() {
    const apiKey = 'AIzaSyDHAkpE9n-5bT8iyImXDf03lpWEtmfKC20';
    // Use gemini-2.5-flash-lite (available model)
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`;
    const prompt = "What day is it? Please just respond with the name of the day only (e.g., Monday).";
    
    const body = {
        contents: [
            {
                parts: [
                    { text: prompt }
                ]
            }
        ]
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error('API Response:', errorText);
        throw new Error(`Gemini API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    // The day should be in data.candidates[0].content.parts[0].text (typical API response)
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text;
}

// Example usage, prints the day:
getDayFromGemini().then(console.log).catch(console.error);

