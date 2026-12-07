import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { businessType, city, zipCodes } = req.body;

  if (!businessType || !zipCodes || zipCodes.length === 0) {
    return res.status(400).json({ error: 'Falta el giro de negocio o códigos postales' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en Vercel' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `
      Actúa como Consultor Senior de Inteligencia de Mercado.
      Busca en Google negocios reales del giro "${businessType}" en "${city || 'México'}" dentro de los códigos postales: ${zipCodes.join(', ')}.
      Analiza sus calificaciones, reseñas de clientes y oferta comercial.

      Devuelve ÚNICAMENTE un JSON válido (sin markdown ni texto extra) con esta estructura exacta:
      {
        "summary": {
          "totalReviewsAnalyzed": 450,
          "avgRating": 4.4,
          "businessesCount": 18,
          "topOpportunity": "Oportunidad clave en 4 palabras"
        },
        "sourceRecommendation": {
          "useTripAdvisor": true,
          "reason": "Por qué usar o no TripAdvisor para este giro en esta zona",
          "secondarySources": ["Google Maps", "Instagram / Facebook", "Directorio sectorial"]
        },
        "positives": [
          { "topic": "Elogio 1", "mentions": 45, "quote": "Cita representativa" }
        ],
        "negatives": [
          { "topic": "Queja 1", "mentions": 20, "severity": "Alta", "quote": "Cita representativa" }
        ],
        "extraServices": [
          { "service": "Servicio extra pedido", "demand": "Alta", "impact": "+Ticket promedio" }
        ],
        "top15": [
          { "rank": 1, "name": "Nombre real", "zip": "${zipCodes[0]}", "rating": 4.8, "reviews": 210, "strength": "Ventaja principal" }
        ]
      }
      Incluye 10 items en "positives", 10 en "negatives", 5 en "extraServices" y hasta 15 negocios reales en "top15".
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const rawText = response.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('La IA no devolvió un formato JSON válido');
    }

    const structuredReport = JSON.parse(jsonMatch[0]);
    return res.status(200).json(structuredReport);

  } catch (error) {
    console.error('Error en scouting:', error);
    return res.status(500).json({ error: error.message || 'Error procesando el estudio de mercado' });
  }
}
