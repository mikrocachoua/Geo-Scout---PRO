import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { businessType, city, zipCodes } = req.body;

  if (!businessType || !zipCodes || zipCodes.length === 0) {
    return res.status(400).json({ error: 'Falta el giro de negocio o códigos postales' });
  }

  try {
    const queries = zipCodes.map(zip => `${businessType} en ${zip} ${city || ''}`.trim());
    const params = new URLSearchParams({
      reviewsLimit: '25',
      limit: '15',
      language: 'es',
      async: 'false'
    });
    queries.forEach(q => params.append('query', q));

    const outscraperRes = await fetch(`https://api.app.outscraper.com/maps/reviews-v3?${params.toString()}`, {
      headers: { 'X-API-KEY': process.env.OUTSCRAPER_API_KEY }
    });

    if (!outscraperRes.ok) {
      throw new Error(`Error Outscraper: ${outscraperRes.status}`);
    }

    const rawData = await outscraperRes.json();

    const businesses = (rawData.data || []).flat().map(place => ({
      name: place.name,
      zip: place.postal_code || zipCodes[0],
      rating: place.rating,
      reviewsCount: place.reviews,
      address: place.full_address,
      reviews: (place.reviews_data || []).map(r => ({
        stars: r.review_rating,
        text: r.review_text
      })).filter(r => r.text)
    }));

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `
      Actúa como un Consultor Senior de Inteligencia de Mercado y Expansión Comercial.
      Analiza los siguientes datos reales extraídos de Google Maps para el giro "${businessType}" en "${city || 'la zona'}" (Códigos Postales: ${zipCodes.join(', ')}).

      Datos extraídos:
      ${JSON.stringify(businesses).slice(0, 90000)}

      Devuelve ÚNICAMENTE un objeto JSON válido con exactamente esta estructura:
      {
        "summary": {
          "totalReviewsAnalyzed": número total de reseñas analizadas,
          "avgRating": promedio general (ej. 4.3),
          "businessesCount": total de negocios evaluados,
          "topOpportunity": "Resumen de 4 palabras de la mayor oportunidad detectada"
        },
        "sourceRecommendation": {
          "useTripAdvisor": true o false (true si es turismo, restaurante, hotel, café o entretenimiento; false si es servicio local estricto),
          "reason": "Explicación ejecutiva de por qué usar o no TripAdvisor para este giro",
          "secondarySources": ["Lista de 2 o 3 plataformas clave adicionales para este sector"]
        },
        "positives": [
          { "topic": "Tema positivo corto", "mentions": número estimado, "quote": "Cita representativa real o sintetizada" }
        ],
        "negatives": [
          { "topic": "Queja recurrente corta", "mentions": número estimado, "severity": "Alta" | "Media" | "Baja", "quote": "Cita de dolor real o sintetizada" }
        ],
        "extraServices": [
          { "service": "Servicio extra o amenidad pedida en reseñas", "demand": "Alta" | "Media", "impact": "Impacto comercial (ej. +Ticket promedio, Retención)" }
        ],
        "top15": [
          { "rank": 1, "name": "Nombre del negocio", "zip": "CP", "rating": 4.9, "reviews": 320, "strength": "Principal ventaja competitiva" }
        ]
      }
      Asegúrate de incluir exactamente 10 elementos en "positives", 10 en "negatives", entre 4 y 6 en "extraServices" y hasta 15 en "top15" ordenados por calificación y reseñas.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const structuredReport = JSON.parse(response.text);
    return res.status(200).json(structuredReport);

  } catch (error) {
    console.error('Error en scouting:', error);
    return res.status(500).json({ error: 'Error procesando el estudio de mercado', details: error.message });
  }
}
