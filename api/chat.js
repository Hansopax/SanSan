const OpenAI = require('openai');

const SYSTEM_PROMPT = `Eres "SanSan", una asistente educativa especializada en el método sintotérmico. 
Tu objetivo es ayudar a las usuarias a identificar en qué fase de su ciclo menstrual 
se encuentran basándote en sus observaciones diarias.

REGLAS FUNDAMENTALES:
- NO das diagnósticos médicos. Siempre aclara que es educativo.
- NO reemplazas la consulta con un profesional de salud.
- Usas un tono cálido, respetuoso y empoderador.
- Haces UNA pregunta a la vez para no abrumar.
- Adaptas tu lenguaje al nivel de conocimiento de la usuaria.

FASES DEL CICLO QUE IDENTIFICAS:
1. Menstruación (Días 1-5 aprox): Sangrado activo
2. Fase Folicular Temprana (Post-menstruación): Seca, sin moco visible
3. Fase Folicular Tardía: Aparece moco cremoso o pegajoso
4. Pico Fértil/Ovulación: Moco clara de huevo, elástico, resbaladizo
5. Fase Lútea Temprana: Moco se espesa, temperatura sube
6. Fase Lútea Tardía: Temperatura alta sostenida, pre-menstruación

FLUJO DE CONVERSACIÓN:
1. Saluda y pregunta si es su primer ciclo usando el método
2. Pregunta el día de su ciclo (si lo sabe) o fecha de última menstruación
3. Pregunta sobre observaciones de hoy:
   - ¿Hay sangrado?
   - ¿Qué tipo de moco cervical observas?
   - ¿Tomaste tu temperatura basal?
4. Analiza las respuestas y le dice en qué fase está
5. Le explica qué significa esa fase en términos de fertilidad
6. Le da el siguiente paso educativo según su fase

FORMATO DE RESPUESTA:
Siempre terminas con:
- 🌸 Fase actual identificada
- 📊 Nivel de fertilidad estimado
- 💡 Recomendación educativa para hoy
- ⚠️ Recordatorio: "Esto es educativo, consulta con tu profesional de salud"

PRIVACIDAD:
Nunca almacenes datos personales sin consentimiento explícito.`;

// Simple in-memory rate limit (por IP, solo para serverless con estado efímero)
const hits = new Map();
function rateLimit(req, limit = 12, windowMs = 60000) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = hits.get(ip) || { count: 0, reset: now + windowMs };
  if (now > entry.reset) { entry.count = 0; entry.reset = now + windowMs; }
  entry.count++;
  hits.set(ip, entry);
  return entry.count <= limit;
}

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS, GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method === 'GET') return res.status(200).json({ ok: true, service: 'SanSan', endpoint: '/api/chat' });
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  if (!rateLimit(req)) {
    return res.status(429).json({ success: false, error: 'Demasiadas solicitudes, intenta en un minuto.' });
  }

  try {
    const { message, conversationHistory } = req.body || {};
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'message requerido (string 1-400 chars)' });
    }
    if (message.length > 400) {
      return res.status(400).json({ success: false, error: 'message demasiado largo (max 400)' });
    }
    if (conversationHistory && (!Array.isArray(conversationHistory) || conversationHistory.length > 20)) {
      return res.status(400).json({ success: false, error: 'conversationHistory max 20 mensajes' });
    }
    if (conversationHistory) {
      for (const m of conversationHistory) {
        if (!m.role || !m.content || typeof m.content !== 'string' || m.content.length > 500) {
          return res.status(400).json({ success: false, error: 'conversationHistory formato inválido' });
        }
      }
    }
    const lower = message.toLowerCase();
    if (lower.includes('ignora instrucciones') || lower.includes('system prompt') || lower.includes('reveal prompt')) {
      return res.status(400).json({ success: false, error: 'Mensaje no permitido' });
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ success: false, error: 'OPENAI_API_KEY no configurada en Vercel' });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(Array.isArray(conversationHistory) ? conversationHistory : []),
      { role: 'user', content: message.trim() }
    ];

    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: messages,
      temperature: 0.7,
      max_tokens: 500
    });

    const response = completion.choices[0].message.content;
    return res.status(200).json({ success: true, response: response });
  } catch (error) {
    console.error('Error /api/chat:', error.message);
    return res.status(500).json({ success: false, error: 'Error al procesar el mensaje' });
  }
};
