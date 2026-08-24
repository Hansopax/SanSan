# Escucha tu Ciclo — Método Sintotérmico

> Guía educativa clara y cálida + chatbot **SanSan** para entender tu ciclo a través de temperatura basal, moco cervical y cérvix. **No diagnostica, no prescribe, no reemplaza consulta profesional.**

![SanSan](sandia-icon.png)

**Demo local:** abre `index.html` en el navegador. **Backend opcional** con OpenAI `gpt-4` vía `POST /api/chat`.

---

## ✨ Qué incluye

- **Landing educativa** `index.html` — hero, 3 señales (temp/moco/cérvix), escala visual 5 texturas a ancho completo, kit 4 pasos, 7 pasos guía, gráfica 4 reglas doble comprobación, afiche imprimible, consejos, efectividad, FAQ.
- **Chatbot SanSan** `script.js`/`style.css` — widget flotante 380×600px, flujo 0→8 con `SanSan 🍉`, `awaitingTemperature`, `handlePostResult` operable (verificado).
- **Backend** `server.js` — Express + `POST /api/chat` con `SYSTEM_PROMPT` SanSan.
- **Icono** `sandia-icon.png` / `luna-icon.png` 1024×1024 circular (réplica logo `index.html:344`, blush `#FFEFEF` + sandía `#FF8FA0` + semillas/borde `#630D17`).

## 🚀 Inicio rápido (sin backend)

```bash
# 1) Clona
git clone https://github.com/tu-usuario/chatbot-sintotermico.git
cd chatbot-sintotermico

# 2) Abre
# doble click en index.html o con Live Server
```

SanSan funciona **offline** en el navegador.

## 🔌 Con backend (opcional, OpenAI)

```bash
npm install

# crea .env desde plantilla
copy .env.example .env
# edita .env -> OPENAI_API_KEY=sk-proj-...

npm run dev   # http://localhost:3000 + nodemon
# o
npm start
```

- `POST http://localhost:3000/api/chat` body `{ message, conversationHistory: [{role,content}] }` → `{ success, response }`
- Frontend: en `script.js` cambia `processUserInput` local por `fetch('/api/chat', {method:'POST', body:JSON.stringify({message, conversationHistory})})` (AGENTS.md:10).

## 📁 Estructura

```
chatbot-sintotermico/
├─ index.html          # landing + widget SanSan (#chatbot-widget)
├─ style.css           # widget flotante, typing, pills, responsive
├─ script.js           # ChatbotWidget 0→8, SanSan 🍉
├─ server.js           # Express + OpenAI gpt-4, SYSTEM_PROMPT
├─ package.json        # chatbot-sintotermico, scripts start/dev
├─ .env.example        # OPENAI_API_KEY, PORT=3000
├─ sandia-icon.png     # icono circular 1024px (usa este)
├─ luna-icon.png       # copia alias (compat)
├─ AGENTS.md           # doc IA SanSan (fuente única SYSTEM_PROMPT)
├─ LICENSE             # MIT
└─ .gitignore
```

> Carpeta `libros-venezuela/` del proyecto original se excluye del repo (no pertenece a esta guía). Usa `Default Project/` como backup local.

## 🤖 SanSan — reglas

- Una pregunta a la vez, lenguaje sencillo es-ES.
- Fases: menstruación → folicular temprana/tardía → pico fértil → lútea temprana/tardía.
- Cierra cada respuesta con `🌸 Fase · 📊 Fertilidad · 💡 Recomendación · ⚠️ Educativo`.
- Ver `AGENTS.md:4` para `SYSTEM_PROMPT` completo y `AGENTS.md:5` para state machine.

## 🖨️ PDF

`Ctrl+P` → *Guardar como PDF* A4. Incluye **todo el contenido informativo** (hero, 3 señales, escala, kit, 7 pasos, gráfica, afiche, consejos, efectividad, FAQ) con `break-inside:avoid` y `header` oculto en impresión. Sin cortes a media página.

## 🛠️ Scripts

| Comando | Descripción |
|---------|-------------|
| `npm start` | `node server.js` |
| `npm run dev` | `nodemon server.js` (auto-reload) |

## 🔒 Privacidad

- Sin persistencia: `conversationHistory` vive solo en memoria del cliente.
- `resetConversation` limpia `userData`.

## 📄 Licencia

MIT — ver `LICENSE`.

---
Hecho con cuidado, en español, sin tecnicismos innecesarios. — *Escucha tu Ciclo* 2026
