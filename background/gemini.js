const GEMINI_API_KEY = "AIzaSyCWnbDTyeLLNH4JnIeCodHP873SgiNJZBI"; // quoted string

export async function getMatrix(profile) {
  const prompt = `
You are a vision science assistant.
User has ${profile.type} color vision deficiency (Severity: ${profile.severity}, Score: ${profile.score}/${profile.max}).

Generate a 4x5 SVG feColorMatrix for color correction (Daltonization). 
The matrix should be an array of 20 numbers.
`;

  const schema = {
    type: "OBJECT",
    properties: {
      matrix: {
        type: "ARRAY",
        items: { type: "NUMBER" }
      }
    },
    required: ["matrix"]
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          thinkingConfig: {
            includeThoughts: true
          }
        }
      })
    }
  );

  const data = await res.json();
  console.log("Gemini raw response:", data);

  if (!data.candidates?.[0]?.content?.parts) {
    throw new Error("Gemini returned no valid response");
  }

  const parts = data.candidates[0].content.parts;

  // Log thoughts for debugging
  const thoughts = parts.filter(p => p.thought).map(p => p.text).join("\n");
  if (thoughts) console.log("Gemini Thoughts:", thoughts);

  // Extract the JSON answer
  const answerPart = parts.find(p => !p.thought);
  if (!answerPart || !answerPart.text) {
    throw new Error("Gemini generated thoughts but no answer");
  }

  const parsed = JSON.parse(answerPart.text);

  // Validation for 20 elements (4x5 matrix)
  if (!Array.isArray(parsed.matrix) || parsed.matrix.length !== 20) {
    throw new Error("Invalid matrix format: expected 20 elements");
  }

  return parsed.matrix;
}

