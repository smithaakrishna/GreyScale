const GEMINI_API_KEY = "AIzaSyDWixnbR6-i7tTBHty9LOvAILvVSzOJgAw"; // quoted string

export async function getMatrix(profile) {
  const prompt = `
You are a vision science assistant.
User has ${profile.type} color vision deficiency (Severity: ${profile.severity}, Score: ${profile.score}/${profile.max}).

Generate a 4x5 SVG feColorMatrix for color correction (Daltonization). 
The matrix should be an array of 20 numbers.
Return ONLY valid JSON in this exact format:
{
  "matrix": [1,0,0,0,0, 0,1,0,0,0, 0,0,1,0,0, 0,0,0,1,0]
}
`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ]
      })
    }
  );

  const data = await res.json();
  console.log("Gemini raw response:", data);

  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    throw new Error("Gemini returned no valid response");
  }

  const text = data.candidates[0].content.parts[0].text;
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const parsed = JSON.parse(cleaned);

  // Validation for 20 elements (4x5 matrix)
  if (!Array.isArray(parsed.matrix) || parsed.matrix.length !== 20) {
    throw new Error("Invalid matrix format: expected 20 elements");
  }

  return parsed.matrix;
}

