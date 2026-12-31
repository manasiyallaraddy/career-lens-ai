
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is not configured."
      });
    }

    const { resume, jobDesc } = req.body || {};

    if (!resume || !jobDesc) {
      return res.status(400).json({
        error: "Resume and job description are required."
      });
    }

    const systemPrompt = `You are an experienced campus recruiter and career advisor specializing in hiring fresh graduates for software and IT positions.

Analyze the student's resume against the given job description.

Focus on programming languages, technical skills, DSA, projects, internships, certifications, problem-solving and communication.

Return ONLY valid JSON with these exact fields:
{
  "ats_score": 0,
  "summary": "Short assessment",
  "strengths": ["Strength 1", "Strength 2", "Strength 3", "Strength 4"],
  "missing_keywords": ["Keyword 1", "Keyword 2", "Keyword 3", "Keyword 4", "Keyword 5"],
  "improvements": ["Improvement 1", "Improvement 2", "Improvement 3"]
}

Rules:
- Score between 0 and 100.
- Only identify genuinely missing keywords.
- Never invent experience or achievements.
- Give practical advice for fresh graduates.
- Be specific and encouraging.
- Return JSON only.`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: systemPrompt +
                "\n\nResume:\n" + resume +
                "\n\nJob Description:\n" + jobDesc
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048,
            responseMimeType: "application/json"
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API error"
      });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error("Empty response from Gemini.");
    }

    return res.status(200).json({ text });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Something went wrong."
    });
  }
}
