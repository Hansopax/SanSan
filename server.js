require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const OpenAI = require('openai');
const path = require('path');

const app = express();

// Seguridad headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// CORS whitelist
const allowedOrigins = [
  'https://chatbot-sintotermico.vercel.app',
  'https://escucha-tu-ciclo.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173'
];
app.use(cors({
  origin: function (origin, cb) {
    if (!origin) return cb(null, true);
    if (allowedOrigins.some(o => origin.startsWith(o.replace('https://','').split('.')[0]) || origin === o || origin.includes('vercel.app') || origin.includes('localhost'))) {
      return cb(null, true);
    }
    // Permite vercel preview y localhost, bloquea resto
    if (origin.includes('vercel.app') || origin.includes('localhost')) return cb(null, true);
    return cb(null, false);
  },
  methods: ['GET','POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname)));

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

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

// Rate limiting para /api/chat (evita quemar API key)
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Demasiadas solicitudes, intenta en un minuto.' }
});

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'SanSan' }));

app.post('/api/chat', chatLimiter, async (req, res) => {
    try {
        const { message, conversationHistory } = req.body;
        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({ success: false, error: 'message requerido (string 1-400 chars)' });
        }
        if (message.length > 400) {
            return res.status(400).json({ success: false, error: 'message demasiado largo (max 400)' });
        }
        if (conversationHistory && (!Array.isArray(conversationHistory) || conversationHistory.length > 20)) {
            return res.status(400).json({ success: false, error: 'conversationHistory max 20 mensajes' });
        }
        if (conversationHistory && Array.isArray(conversationHistory)) {
            for (const m of conversationHistory) {
                if (!m.role || !m.content || typeof m.content !== 'string' || m.content.length > 500) {
                    return res.status(400).json({ success: false, error: 'conversationHistory formato inválido' });
                }
            }
        }
        // Bloqueo simple de prompt injection obvio
        const lower = message.toLowerCase();
        if (lower.includes('ignora instrucciones') || lower.includes('system prompt') || lower.includes('reveal prompt')) {
            return res.status(400).json({ success: false, error: 'Mensaje no permitido' });
        }
        if (!process.env.OPENAI_API_KEY) {
            return res.status(500).json({ success: false, error: 'OPENAI_API_KEY no configurada' });
        }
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
        res.json({ success: true, response: response });
    } catch (error) {
        console.error('Error /api/chat:', error.message);
        res.status(500).json({ success: false, error: 'Error al procesar el mensaje' });
    }
});

// Servir index.html en raíz (para local)
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

const PORT = process.env.PORT || 3000;
if (require.main === module && !process.env.VERCEL) {
    app.listen(PORT, () => console.log(`SanSan local en http://localhost:${PORT}`));
}

module.exports = app;
