# AGENTS.md — Inteligencia Artificial SanSan

> Método sintotérmico — Chatbot educativo. Este archivo documenta **todo lo relacionado a la IA de SanSan** para agentes, maintainers y automatización.

## 1) Identidad
- **Nombre**: **SanSan** (antes `Luna`) — ver `index.html:868`, `script.js:95`, `server.js:14`.
- **Icono**: `sandia-icon.png` / `luna-icon.png` (1024×1024 circular, réplica del logo `index.html:344`). Botón `style.css:16` 64px, `object-fit:cover` 100%.
- **Tono**: cálido, respetuoso, empoderador, sin tecnicismos. Una pregunta a la vez.
- **Idioma**: `es-ES`.

## 2) Objetivo de la IA
Ayudar a la usuaria a **identificar en qué fase del ciclo está** a partir de observaciones diarias (sangrado, moco cervical, temperatura basal, síntomas), explicar nivel de fertilidad y dar recomendación educativa del día. **No diagnostica, no prescribe, no reemplaza consulta profesional.**

## 3) Arquitectura

```
Frontend                Backend (opcional)
index.html ─┬─ style.css
            ├─ script.js  (ChatbotWidget, flujo local 0..8, fallback sin red)
            └─ sandia-icon.png
                         server.js ── OpenAI gpt-4 (SYSTEM_PROMPT)
                         package.json (express/cors/openai/dotenv)
```

- **Modo local (actual por defecto)**: `script.js:1` class `ChatbotWidget` funciona offline, sin backend. Toda la lógica está en el navegador.
- **Modo remoto (opt-in)**: `server.js:1` expone `POST /api/chat` con `gpt-4`. Frontend puede migrar a `fetch` si se desea. Ambos modos comparten mismo `SYSTEM_PROMPT`.

## 4) System Prompt (fuente única)

`server.js:14`
```text
Eres "SanSan", una asistente educativa especializada en el método sintotérmico.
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
Nunca almacenes datos personales sin consentimiento explícito.
```

> Cualquier agente que modifique personalidad debe editar `server.js:14` **y** `script.js:95`/`script.js:311` para mantener paridad local/remoto.

## 5) Flujo conversacional (state machine)

`script.js:4` `conversationState = { step, userData: { firstCycle, objective, lastPeriod, bleeding, mucus, temperature, symptoms } }`

| Step | Pregunta (`addMessage`) | QuickReplies | Handler | Siguiente |
|------|-------------------------|--------------|---------|-----------|
| 0 | `¿Es tu primer ciclo...?` `script.js:102` | Sí, es mi primero / No, ya llevo / No sé por dónde empezar | `handleFirstCycle:184` | 1 |
| 1 | `¿Cuál es tu objetivo...?` | Conocer mi cuerpo / Buscar embarazo / Evitar embarazo / Regular mi ciclo | `handleObjective:193` | 2 |
| 2 | `¿Cuándo fue... última menstruación?` | Hace 1-3 / 4-7 / 8-14 / +14 / No recuerdo | `handleLastPeriod:204` | 3 |
| 3 | `¿Tienes sangrado activo hoy?` | Sí abundante / Sí ligero / No ya terminó / No he sangrado | `handleBleeding:216` | 4 |
| 4 | `¿Qué tipo de moco...?` | Seca / Pegajosa o cremosa / Húmeda / Clara y elástica / No estoy segura | `handleMucus:229` | 5 |
| 5 | `¿Tomaste temp basal?` | Sí / No / A veces se me olvida | `handleTemperature:236` → `handleTemperatureValue:269` si `Sí` (awaitingTemperature) | 6 |
| 6 | `¿Algún otro síntoma?` | Dolor ovarios / Senos / Humor / Ninguno | `handleSymptoms:294` | 7→8 |
| 7-8 | `analyzeAndRespond:299` → 🌸 Fase + 📊 Fertilidad + 💡 Recomendación + ⚠️ | `¿Qué hago mañana?` / `Ver más información` / `Empezar de nuevo` | `handlePostResult:369` | 8 loop o `resetConversation:63` |

**Fixes críticos recientes**:
- `script.js:29` toggle único (antes doble listener paralizaba bienvenida)
- `script.js:4` `awaitingTemperature` para input numérico `type=number` no bloqueante
- `script.js:369` post-resultado operable (`Empezar de nuevo` → `resetConversation`, `Qué hago mañana`, `Ver más información` con enlaces `#senales/#grafica`)

## 6) Lógica de fases (local)

`script.js:311` `analyzeAndRespond` — reglas simplificadas educativas:

- **Menstruación**: `bleeding` incluye `abundante/ligero/spotting`
- **Folicular Temprana**: `mucus` `seca`
- **Folicular Tardía**: `pegajosa/cremosa` → fertilidad `Moderada`
- **Pico Fértil**: `clara/elástica` → `Alta` ; recomienda según `objective` (buscar vs evitar + doble comprobación 3 días pico + 3 temps)
- **Húmeda/acuosa**: `Moderada-Alta`
- **Lútea**: fallback; si `temp >=37.0` confirma; si `temp<36.3` avisa medición

Guards: `(d.bleeding||'').toLowerCase()` para no crashear en `null` `script.js:338`.

## 7) Backend

`server.js:1` — Express + CORS
- `POST /api/chat` `server.js:40` body `{ message, conversationHistory: [{role,content}] }` → `openai.chat.completions.create({model:'gpt-4', temperature:0.7, max_tokens:500, messages:[system, ...history, user]})`
- Env: `OPENAI_API_KEY` en `.env` (ver `.env.example`), `PORT=3000`
- `package.json:1` `chatbot-sintotermico` scripts `start: node server.js`, `dev: nodemon server.js`

**Privacidad**: no persistencia; `conversationHistory` es efímero en memoria del cliente.

## 8) Frontend UI

- **Widget** `index.html:868` `#chatbot-widget` fixed `bottom:20 right:20` `z-index:1000`
- **Ventana** `style.css:40` 380×600px `hidden` + `slideUp`
- **Header** `style.css:72` gradient `#ff6b9d→#ff8fab`, `header-icon` 40px circle `object-fit:cover`
- **Mensajes** `style.css:124` `.message.bot` blanco / `.user` `#ff6b9d` + `typing-indicator:266`
- **Input** `style.css:210` `input-wrapper` + `chatbot-input:focus #ff6b9d`
- **Footer** `⚠️ Herramienta educativa...` `index.html:908`

## 9) Reglas de seguridad / no-goals

- Nunca diagnosticar, prescribir, estimar fecha exacta de ovulación como verdad.
- Siempre cerrar con `⚠️` + fertilidad + recomendación + disclaimer.
- No almacenar `userData` sin consentimiento; `resetConversation` limpia.
- No prometer eficacia anticonceptiva sin formación; referir a formación completa del método (sin marcas).
- No cambiar idioma ni tono sin actualizar `AGENTS.md` + `SYSTEM_PROMPT`.

## 10) Cómo extender

- **Conectar a backend**: en `script.js` reemplazar `processUserInput` local por `fetch('/api/chat', {method:'POST', body:JSON.stringify({message, conversationHistory})})`. Mantener fallback local si fetch falla.
- **Nuevas intents**: añadir a `SYSTEM_PROMPT` fases + añadir `keys`/`showQuickReplies` y rama en `handlePostResult`.
- **Icono**: reemplazar `sandia-icon.png`/`luna-icon.png` (1024×1024 PNG transparente, círculo `blush #FFEFEF`, sandía `#FF8FA0` + borde `#630D17`, semillas `#630D17`). Generado en `style.css:16` `overflow:hidden` para ajuste circular perfecto.

## 11) Testing manual

1. Abrir `index.html` → click `chatbot-toggle` → debe aparecer `¡Hola! Soy SanSan 🍉` `script.js:95`.
2. Probar flujo `0→8` con quick-replies cada paso; en `step 5` elegir `Sí → 36.7 → Omitir` y verificar que no se paraliza.
3. En resultado probar las 3 opciones post-resultado y `Empezar de nuevo` debe resetear a `step 0`.
4. `npm install && npm run dev` → `POST http://localhost:3000/api/chat` con `OPENAI_API_KEY`.

## 12) Historial relevante

- `Luna → SanSan` rename (2026-08-23).
- Icono migrado `server.js` unrealistic → verde realista → réplica logo `index.html:344` centrada `sy=center-sH` (`68109 bytes`).
- Fix parálisis `awaitingTemperature` + `handlePostResult` + `toggle` único.

---
*Última actualización: 2026-08-23 — SanSan v1.0 local-first, backend opcional gpt-4.*
