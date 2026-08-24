class ChatbotWidget {
    constructor() {
        this.isOpen = false;
        this.awaitingTemperature = false;
        this.conversationState = {
            step: 0,
            userData: {
                firstCycle: null,
                objective: null,
                lastPeriod: null,
                bleeding: null,
                mucus: null,
                temperature: null,
                symptoms: []
            }
        };
        this.init();
    }

    init() {
        this.toggleBtn = document.getElementById('chatbot-toggle');
        this.closeBtn = document.getElementById('chatbot-close');
        this.window = document.getElementById('chatbot-window');
        this.messages = document.getElementById('chatbot-messages');
        this.input = document.getElementById('chatbot-input');
        this.sendBtn = document.getElementById('chatbot-send');
        this.quickReplies = document.getElementById('quick-replies');

        if (!this.toggleBtn || !this.window || !this.messages || !this.input) return;

        // Toggle único: evita bug doble listener que paralizaba el inicio
        this.toggleBtn.addEventListener('click', () => {
            this.toggle();
            if (this.isOpen && this.messages.children.length === 0) {
                this.startConversation();
            }
        });
        this.closeBtn.addEventListener('click', () => this.close());
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        // También Enter con keydown para compatibilidad
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
    }

    toggle() {
        this.isOpen = !this.isOpen;
        this.window.classList.toggle('hidden', !this.isOpen);
        if (this.isOpen) setTimeout(() => this.input.focus(), 150);
    }

    close() {
        this.isOpen = false;
        this.window.classList.add('hidden');
    }

    resetConversation() {
        this.conversationState = {
            step: 0,
            userData: { firstCycle: null, objective: null, lastPeriod: null, bleeding: null, mucus: null, temperature: null, symptoms: [] }
        };
        this.awaitingTemperature = false;
        this.input.type = 'text';
        this.input.step = '';
        this.input.placeholder = 'Escribe tu mensaje...';
        this.messages.innerHTML = '';
        this.hideQuickReplies();
        this.startConversation();
    }

    addMessage(text, type = 'bot') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        if (type === 'user') {
            messageDiv.textContent = text;
        } else {
            messageDiv.innerHTML = text;
        }
        this.messages.appendChild(messageDiv);
        this.messages.scrollTop = this.messages.scrollHeight;
    }

    showTyping() {
        if (document.getElementById('typing-indicator')) return;
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot typing-indicator';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = '<span></span><span></span><span></span>';
        this.messages.appendChild(typingDiv);
        this.messages.scrollTop = this.messages.scrollHeight;
    }

    hideTyping() {
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    }

    showQuickReplies(options) {
        if (!this.quickReplies) return;
        this.quickReplies.innerHTML = '';
        options.forEach(option => {
            const btn = document.createElement('button');
            btn.className = 'quick-reply';
            btn.type = 'button';
            btn.textContent = option;
            btn.addEventListener('click', () => {
                this.quickReplies.innerHTML = '';
                this.handleUserInput(option);
            });
            this.quickReplies.appendChild(btn);
        });
    }

    hideQuickReplies() {
        if (this.quickReplies) this.quickReplies.innerHTML = '';
    }

    async startConversation() {
        this.addMessage('¡Hola! Soy SanSan, tu asistente del método sintotérmico 🍉');
        await this.delay(450);
        this.addMessage('Para ayudarte a identificar tu fase actual, necesito hacerte algunas preguntas cortas.');
        await this.delay(450);
        this.askFirstCycle();
    }

    askFirstCycle() {
        this.addMessage('¿Es tu primer ciclo usando el método sintotérmico?');
        this.showQuickReplies([
            'Sí, es mi primero',
            'No, ya llevo registrando',
            'No sé por dónde empezar'
        ]);
    }

    async sendMessage() {
        const text = this.input.value.trim();
        if (!text) return;
        this.addMessage(text, 'user');
        this.input.value = '';
        this.hideQuickReplies();
        await this.processUserInput(text);
    }

    async handleUserInput(text) {
        this.addMessage(text, 'user');
        this.hideQuickReplies();
        await this.processUserInput(text);
    }

    async processUserInput(text) {
        this.showTyping();
        await this.delay(700);
        this.hideTyping();

        const step = this.conversationState.step;
        // Si está esperando temperatura numérica, procesar como tal
        if (step === 5 && this.awaitingTemperature) {
            this.handleTemperatureValue(text);
            return;
        }
        if (step >= 8) {
            this.handlePostResult(text);
            return;
        }
        switch(step) {
            case 0: this.handleFirstCycle(text); break;
            case 1: this.handleObjective(text); break;
            case 2: this.handleLastPeriod(text); break;
            case 3: this.handleBleeding(text); break;
            case 4: this.handleMucus(text); break;
            case 5: this.handleTemperature(text); break;
            case 6: this.handleSymptoms(text); break;
            case 7: this.analyzeAndRespond(); break;
            default: this.handlePostResult(text); break;
        }
    }

    handleFirstCycle(text) {
        this.conversationState.userData.firstCycle = text;
        this.conversationState.step = 1;
        this.addMessage('¿Cuál es tu objetivo principal al usar este método?');
        this.showQuickReplies([
            'Conocer mi cuerpo',
            'Buscar embarazo',
            'Evitar embarazo',
            'Regular mi ciclo'
        ]);
    }

    handleObjective(text) {
        this.conversationState.userData.objective = text;
        this.conversationState.step = 2;
        this.addMessage('¿Cuándo fue el primer día de tu última menstruación?');
        this.showQuickReplies([
            'Hace 1-3 días',
            'Hace 4-7 días',
            'Hace 8-14 días',
            'Hace más de 14 días',
            'No recuerdo'
        ]);
    }

    handleLastPeriod(text) {
        this.conversationState.userData.lastPeriod = text;
        this.conversationState.step = 3;
        this.addMessage('¿Tienes sangrado activo hoy?');
        this.showQuickReplies([
            'Sí, abundante',
            'Sí, ligero (spotting)',
            'No, ya terminó',
            'No he sangrado'
        ]);
    }

    handleBleeding(text) {
        this.conversationState.userData.bleeding = text;
        this.conversationState.step = 4;
        this.addMessage('¿Qué tipo de moco cervical observas hoy?');
        this.showQuickReplies([
            'Seca (no noto nada)',
            'Pegajosa o cremosa',
            'Húmeda o acuosa',
            'Clara y elástica',
            'No estoy segura'
        ]);
    }

    handleMucus(text) {
        this.conversationState.userData.mucus = text;
        this.conversationState.step = 5;
        this.addMessage('¿Tomaste tu temperatura basal esta mañana?');
        this.showQuickReplies(['Sí', 'No', 'A veces se me olvida']);
    }

    handleTemperature(text) {
        const t = text.toLowerCase().trim();
        if (t === 'sí' || t === 'si' || t.includes('sí') || t === 'si,') {
            this.awaitingTemperature = true;
            this.addMessage('¿Cuánto marcó tu temperatura? (ej: 36.5°C) — escribe el número o toca Omitir');
            this.input.type = 'number';
            this.input.step = '0.1';
            this.input.placeholder = '36.5';
            this.input.focus();
            this.showQuickReplies(['Omitir', '36.4', '36.7', '37.0']);
            // No avanza paso aún, espera valor numérico
            return;
        } else {
            // No / a veces / cualquier otro
            this.conversationState.userData.temperature = null;
            this.awaitingTemperature = false;
            this.input.type = 'text';
            this.input.placeholder = 'Escribe tu mensaje...';
            this.conversationState.step = 6;
            this.addMessage('¿Has notado algún otro síntoma hoy?');
            this.showQuickReplies([
                'Dolor de ovarios',
                'Sensibilidad en los senos',
                'Cambios de humor',
                'Ninguno'
            ]);
        }
    }

    handleTemperatureValue(text) {
        const v = text.trim().toLowerCase();
        if (v === 'omitir' || v === 'no' || v === 'skip') {
            this.conversationState.userData.temperature = null;
        } else {
            const num = parseFloat(text.replace(',', '.'));
            if (!isNaN(num) && num >= 34 && num <= 42) {
                this.conversationState.userData.temperature = num;
                this.addMessage(`Perfecto, registré ${num.toFixed(1)}°C.`);
            } else if (!isNaN(num)) {
                this.addMessage(`Registré ${num}°C. Si es correcto, continuemos.`);
                this.conversationState.userData.temperature = num;
            } else {
                this.addMessage('No entendí el número, lo dejamos sin temperatura por hoy.');
                this.conversationState.userData.temperature = null;
            }
        }
        this.awaitingTemperature = false;
        this.input.type = 'text';
        this.input.step = '';
        this.input.placeholder = 'Escribe tu mensaje...';
        this.hideQuickReplies();
        this.conversationState.step = 6;
        this.addMessage('¿Has notado algún otro síntoma hoy?');
        this.showQuickReplies([
            'Dolor de ovarios',
            'Sensibilidad en los senos',
            'Cambios de humor',
            'Ninguno'
        ]);
    }

    handleSymptoms(text) {
        this.conversationState.userData.symptoms = [text];
        this.conversationState.step = 7;
        this.analyzeAndRespond();
    }

    analyzeAndRespond() {
        const d = this.conversationState.userData;
        const bleeding = (d.bleeding || '').toLowerCase();
        const mucus = (d.mucus || '').toLowerCase();
        const objective = (d.objective || '').toLowerCase();
        const temp = d.temperature;

        let phase = '';
        let fertility = '';
        let recommendation = '';
        let extra = '';

        if (bleeding.includes('abundante') || bleeding.includes('ligero') || bleeding.includes('spotting') && mucus.includes('seca') === false) {
            // Si hay sangrado activo, prioridad menstruación
            if (bleeding.includes('abundante') || bleeding.includes('ligero') || bleeding.includes('spotting')) {
                phase = 'Menstruación';
                fertility = 'Baja';
                recommendation = 'Registra tu sangrado. Es el día 1 de tu ciclo. Observa flujo y anota temperatura si puedes.';
                extra = temp ? ` Tu temp ${temp}°C puede estar ligeramente más alta por el sangrado.` : '';
            }
        }
        if (!phase) {
            if (mucus.includes('seca') || mucus.includes('no noto')) {
                phase = 'Fase Folicular Temprana';
                fertility = 'Baja';
                recommendation = 'Período post-menstrual. Moco aún no fértil. Buen momento para repasar las reglas de la gráfica.';
            } else if (mucus.includes('pegajosa') || mucus.includes('cremosa')) {
                phase = 'Fase Folicular Tardía';
                fertility = 'Moderada';
                recommendation = 'La fertilidad está aumentando. Observa 2 veces al día: sensación + aspecto del moco.';
            } else if (mucus.includes('clara') || mucus.includes('elástica') || mucus.includes('elastica')) {
                phase = 'Pico Fértil / Ovulación';
                fertility = 'Alta';
                recommendation = objective.includes('buscar') || objective.includes('embarazo') && !objective.includes('evitar')
                    ? 'Momento ideal si buscas embarazo. Mantén registro de temp para confirmar ovulación mañana.'
                    : 'Si evitas embarazo, usa protección o abstinencia hasta 3 días después del pico + 3 temps altas (doble comprobación).';
            } else if (mucus.includes('húmeda') || mucus.includes('humeda') || mucus.includes('acuosa')) {
                phase = 'Fase Folicular Tardía';
                fertility = 'Moderada-Alta';
                recommendation = 'La ovulación se acerca (1-2 días). Revisa moco + cérvix mañana a la misma hora.';
            } else {
                phase = 'Fase Lútea';
                fertility = 'Baja (post-ovulación)';
                recommendation = 'Si tu temp subió 0.2°C 3 días seguidos, la fase fértil ya cerró. Sigue midiendo a la misma hora.';
            }
        }
        if (temp && temp >= 37.0 && phase.includes('Lútea')) extra = ` Temp ${temp}°C alta confirma fase lútea.`;
        if (temp && temp < 36.3) extra += ' Temp baja: verifica que mediste antes de levantarte.';

        this.addMessage(`
            <strong>🌸 Fase identificada: ${phase}</strong><br><br>
            <strong>📊 Nivel de fertilidad:</strong> ${fertility}${extra ? '<br><em>'+extra+'</em>' : ''}<br><br>
            <strong>💡 Recomendación para hoy:</strong><br>
            ${recommendation}<br><br>
            <em>⚠️ Recuerda: Esto es educativo. Consulta con tu profesional de salud para decisiones importantes.</em>
        `);

        this.showQuickReplies([
            '¿Qué hago mañana?',
            'Ver más información',
            'Empezar de nuevo'
        ]);
        this.conversationState.step = 8;
    }

    handlePostResult(text) {
        const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        if (t.includes('empezar') || t.includes('nuevo') || t.includes('reiniciar') || t.includes('de nuevo')) {
            this.addMessage('¡Vamos de nuevo! 🔄');
            this.delay(400).then(() => this.resetConversation());
            return;
        }
        if (t.includes('manana') || t.includes('mañana') || t.includes('siguiente') || t.includes('hago')) {
            this.addMessage('Para <strong>mañana</strong>:<br>• Mide temp a la misma hora antes de levantarte<br>• Observa moco 2 veces (mañana/tarde)<br>• Anota todo en tu gráfica<br>• Si ves moco clara/elástica, es pico fértil → aplica doble comprobación.');
            this.showQuickReplies(['Ver más información', 'Empezar de nuevo']);
            return;
        }
        if (t.includes('informacion') || t.includes('info') || t.includes('mas') || t.includes('ver')) {
            this.addMessage('Más info en la página:<br>• <a href="#senales">Tus 3 señales</a> — temp, moco, cérvix<br>• <a href="#grafica">Tu gráfica</a> — 4 reglas doble comprobación<br>• <a href="#consejos">Consejos</a> — errores comunes<br>• <a href="#efectividad">Efectividad</a> — datos reales');
            this.showQuickReplies(['¿Qué hago mañana?', 'Empezar de nuevo']);
            return;
        }
        if (t.includes('recomend')) {
            this.addMessage('Recomendaciones generales:<br>• Mismo termómetro basal 2 decimales<br>• Misma hora ±30min<br>• Anota atípicos (alcohol, desvelo, fiebre)<br>• 2-3 ciclos de aprendizaje antes de decidir como anticonceptivo');
            this.showQuickReplies(['Empezar de nuevo', '¿Qué hago mañana?']);
            return;
        }
        // Fallback: texto libre post-resultado
        this.addMessage('Gracias por contarme. Si quieres, puedo ayudarte con otra consulta. Elige una opción:');
        this.showQuickReplies(['¿Qué hago mañana?', 'Ver más información', 'Empezar de nuevo']);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Inicializar el widget
document.addEventListener('DOMContentLoaded', () => {
    new ChatbotWidget();
});
