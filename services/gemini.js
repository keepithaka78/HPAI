const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

async function analyzeText(text) {
  const prompt = `HPAI 정보를 JSON으로 분석하세요. { "date": "발생일시", "address": "발생주소", "farmName": "농장명", "owner": "농장주", "type": "축종", "scale": "수수(숫자)", "symptom": "증상", "category": "구분(살처분/예방적 살처분/의심신고 중 하나)" } 원문: ${text}`;

  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const result = await response.json();
  const cleanText = result.candidates[0].content.parts[0].text
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();

  return JSON.parse(cleanText);
}

module.exports = { analyzeText };
