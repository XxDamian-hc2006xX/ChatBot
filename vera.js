/* ══════════════════════════════════════
   vera.js — Lógica del chatbot Vera
   Llama al backend propio (app.py), que a su vez
   llama a la API de Gemini de forma segura.
══════════════════════════════════════ */

/* ─── 1. CATÁLOGO DE CURSOS ───────────────────────────────────────────────────
   🔧 Aquí agregas / editas tus cursos reales.
   Debe coincidir con el catálogo de app.py (sección COURSES) para que
   las recomendaciones que manda Gemini encuentren su tarjeta aquí.
──────────────────────────────────────────────────────────────────────────────*/
const COURSES = [
  {
    id: 'c1',
    title: 'Reconociendo y saliendo de relaciones violentas',
    desc: 'Identifica patrones y conoce tus opciones para salir de forma segura.',
    type: 'Violencia doméstica',
    duration: '6 módulos · 8h',
    level: 'Introductorio',
    url: '#curso-1'
  },
  {
    id: 'c2',
    title: 'Gaslighting, manipulación y control: cómo reconocerlos',
    desc: 'Reconstruye tu percepción y aprende a identificar abuso psicológico sutil.',
    type: 'Violencia emocional',
    duration: '5 módulos · 6h',
    level: 'Intermedio',
    url: '#curso-2'
  },
  {
    id: 'c3',
    title: 'Crianza sin violencia: herramientas para padres',
    desc: 'Alternativas al castigo físico y vínculos seguros con tus hijos.',
    type: 'Violencia infantil',
    duration: '4 módulos · 5h',
    level: 'Introductorio',
    url: '#curso-3'
  },
  {
    id: 'c4',
    title: 'Acoso en línea, grooming y ciberviolencia',
    desc: 'Protégete en entornos digitales y actúa ante violencia en línea.',
    type: 'Violencia digital',
    duration: '4 módulos · 4h',
    level: 'Introductorio',
    url: '#curso-4'
  },
  {
    id: 'c5',
    title: 'Tus derechos ante la violencia: guía práctica',
    desc: 'Mecanismos legales de protección disponibles en México y Latinoamérica.',
    type: 'Marco legal',
    duration: '3 módulos · 3h',
    level: 'Intermedio',
    url: '#curso-5'
  },
  {
    id: 'c6',
    title: 'Cómo apoyar a alguien en situación de violencia',
    desc: 'Acompaña sin revictimizar y conviértete en agente de cambio.',
    type: 'Redes de apoyo',
    duration: '5 módulos · 6h',
    level: 'Introductorio',
    url: '#curso-6'
  }
];


/* ─── 2. ESTADO GLOBAL ────────────────────────────────────────────────────────
   Aquí vive el estado del chat en memoria de sesión (se reinicia al recargar).
──────────────────────────────────────────────────────────────────────────────*/
let isOpen      = false;   // si el chat está visible
let chatHistory = [];      // historial de mensajes para mandar de contexto a la API


/* ─── 3. REFERENCIAS AL DOM ───────────────────────────────────────────────────
   🔧 Estos IDs deben coincidir EXACTO con los de index.html.
──────────────────────────────────────────────────────────────────────────────*/
const trigger    = document.getElementById('chat-trigger');
const chatWindow = document.getElementById('chat-window');
const msgsArea   = document.getElementById('chat-msgs');
const inputEl    = document.getElementById('vera-input');
const sendBtn    = document.getElementById('vera-send');
const notifDot   = document.querySelector('.notif-dot');


/* ─── 4. TOGGLE ABRIR / CERRAR ────────────────────────────────────────────────*/
trigger.addEventListener('click', () => {
  isOpen = !isOpen;
  trigger.classList.toggle('open', isOpen);
  chatWindow.classList.toggle('open', isOpen);

  if (isOpen) {
    notifDot.style.display = 'none';
    inputEl.focus();
    msgsArea.scrollTop = msgsArea.scrollHeight;
  }
});

// Mostrar el punto de notificación después de 2 segundos
setTimeout(() => {
  if (!isOpen) notifDot.style.display = 'block';
}, 2000);


/* ─── 5. HELPERS DE UI ────────────────────────────────────────────────────────*/

/** Devuelve la hora actual formateada */
function getTime() {
  return new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}


/* ─── 6. RENDERIZAR MENSAJES ─────────────────────────────────────────────────*/

/**
 * Añade un mensaje al área de chat.
 * @param {string} role     - 'user' o 'vera'
 * @param {string} content  - texto del mensaje
 * @param {string} courseId - (opcional) id del curso a recomendar
 */
function appendMessage(role, content, courseId = null) {
  const isUser = role === 'user';

  const wrapper = document.createElement('div');
  wrapper.className = `msg ${isUser ? 'user' : 'vera'}`;

  // Avatar
  const av = document.createElement('div');
  av.className = `msg-av ${isUser ? 'user-av' : 'vera-av'}`;
  av.textContent = isUser ? '👤' : 'V';

  // Contenido
  const inner = document.createElement('div');

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;
  inner.appendChild(bubble);

  // Tarjeta de curso (si hay recomendación)
  if (courseId) {
    const course = COURSES.find(c => c.id === courseId);
    if (course) {
      const card = document.createElement('div');
      card.className = 'course-rec';
      card.innerHTML = `
        <div class="rec-tag">📚 Curso recomendado</div>
        <div class="rec-title">${course.title}</div>
        <div class="rec-desc">${course.desc}</div>
        <div class="rec-footer">
          <span class="rec-meta">${course.duration}</span>
          <button class="rec-cta" onclick="window.location.href='${course.url}'">
            Ver curso →
          </button>
        </div>
      `;
      inner.appendChild(card);
    }
  }

  // Hora del mensaje
  const meta = document.createElement('div');
  meta.className = 'msg-time';
  meta.textContent = getTime();
  inner.appendChild(meta);

  wrapper.appendChild(av);
  wrapper.appendChild(inner);
  msgsArea.appendChild(wrapper);
  msgsArea.scrollTop = msgsArea.scrollHeight;
}

/** Muestra el indicador de escritura de Vera */
function showTypingIndicator() {
  const w = document.createElement('div');
  w.className = 'msg vera';
  w.id = 'typing-indicator';

  const av = document.createElement('div');
  av.className = 'msg-av vera-av';
  av.textContent = 'V';

  const b = document.createElement('div');
  b.className = 'bubble';
  b.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';

  w.appendChild(av);
  w.appendChild(b);
  msgsArea.appendChild(w);
  msgsArea.scrollTop = msgsArea.scrollHeight;
}

function removeTypingIndicator() {
  const t = document.getElementById('typing-indicator');
  if (t) t.remove();
}


/* ─── 7. LLAMADA AL BACKEND ──────────────────────────────────────────────────
   Aquí YA NO se llama directamente a Gemini ni se usa ninguna API key:
   eso vive únicamente en app.py, en el servidor. El frontend solo manda
   el historial de la conversación a /api/chat y recibe el texto de Vera.
──────────────────────────────────────────────────────────────────────────────*/
async function callVera(userText) {
  chatHistory.push({ role: 'user', content: userText });

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: chatHistory })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Error HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.text || null;
}


/* ─── 8. PARSEAR RESPUESTA DE VERA ───────────────────────────────────────────
   Extrae el curso recomendado de la respuesta cruda. La detección de
   emoción la deja Gemini en la etiqueta [EMO:...] pero como tu HTML actual
   no tiene un indicador visual de emoción, simplemente la removemos del
   texto antes de mostrarlo (no afecta la conversación).
──────────────────────────────────────────────────────────────────────────────*/
function parseResponse(raw) {
  let text = raw;
  let courseId = null;

  // Remover etiqueta de emoción (no se muestra, pero tampoco se usa por ahora)
  text = text.replace(/^\[EMO:\w+\]\n?/, '');

  // Extraer recomendación de curso
  const recMatch = text.match(/\[RECOMENDAR:(\w+)\]/);
  if (recMatch) {
    courseId = recMatch[1];
    text = text.replace(/\[RECOMENDAR:\w+\]\n?/g, '').trim();
  }

  return { text: text.trim(), courseId };
}


/* ─── 9. FLUJO PRINCIPAL: ENVIAR MENSAJE ─────────────────────────────────────*/
async function sendMessage() {
  const userText = inputEl.value.trim();
  if (!userText) return;

  // Limpiar input
  inputEl.value = '';
  inputEl.style.height = 'auto';
  sendBtn.disabled = true;

  appendMessage('user', userText);
  showTypingIndicator();

  try {
    const raw = await callVera(userText);

    if (!raw) throw new Error('Respuesta vacía del servidor');

    removeTypingIndicator();

    const { text, courseId } = parseResponse(raw);

    // Guardar respuesta cruda en historial para contexto futuro
    chatHistory.push({ role: 'assistant', content: raw });

    appendMessage('vera', text, courseId);

  } catch (err) {
    removeTypingIndicator();
    console.error('[Vera] Error al llamar al backend:', err);
    appendMessage('vera', 'Tuve un problema de conexión 💙 ¿Intentamos de nuevo?');
  }

  sendBtn.disabled = false;
  inputEl.focus();
}


/* ─── 10. EVENTOS DE INPUT ───────────────────────────────────────────────────*/

// Auto-resize del textarea
inputEl.addEventListener('input', function () {
  this.style.height = 'auto';
  this.style.height = Math.min(this.scrollHeight, 80) + 'px';
});

// Enter para enviar (Shift+Enter = nueva línea)
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Botón de envío
sendBtn.addEventListener('click', sendMessage);