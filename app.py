"""
══════════════════════════════════════════════════════════════
 app.py — Backend de Vera (Contigo)
 Llama a la API de Gemini de forma segura (la API key vive solo
 aquí en el servidor, nunca se expone al navegador).
══════════════════════════════════════════════════════════════
"""

import os
import requests
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()  # lee variables desde el archivo .env en desarrollo local

app = Flask(__name__, static_folder=".", static_url_path="")
CORS(app)  # permite que el frontend (mismo origen o distinto) llame a /api/chat

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
GEMINI_URL = (
    f"https://generativelanguage.googleapis.com/v1beta/models/"
    f"{GEMINI_MODEL}:generateContent"
)


# ─── 1. CATÁLOGO DE CURSOS ───────────────────────────────────────────────────
# 🔧 Mismo catálogo que usa el frontend. Si agregas/editas cursos, hazlo
#    también en vera.js (sección COURSES) para que las tarjetas se muestren bien.
COURSES = [
    {
        "id": "c1",
        "title": "Reconociendo y saliendo de relaciones violentas",
        "type": "Violencia doméstica",
        "keywords": ["pareja", "relación", "esposo", "esposa", "novio", "novia",
                      "doméstica", "golpes", "maltrato", "violencia física", "miedo en casa"],
    },
    {
        "id": "c2",
        "title": "Gaslighting, manipulación y control: cómo reconocerlos",
        "type": "Violencia emocional",
        "keywords": ["manipulación", "gaslighting", "control", "psicológica", "emocional",
                      "humillación", "gritos", "insultos", "me hacen sentir mal", "me controlan"],
    },
    {
        "id": "c3",
        "title": "Crianza sin violencia: herramientas para padres",
        "type": "Violencia infantil",
        "keywords": ["hijo", "hija", "niño", "niña", "padres", "crianza",
                      "castigo", "golpeo", "cómo educar", "disciplina"],
    },
    {
        "id": "c4",
        "title": "Acoso en línea, grooming y ciberviolencia",
        "type": "Violencia digital",
        "keywords": ["internet", "redes", "acoso", "ciberbullying", "fotos", "privadas",
                      "amenazas online", "grooming", "stalkeo", "whatsapp"],
    },
    {
        "id": "c5",
        "title": "Tus derechos ante la violencia: guía práctica",
        "type": "Marco legal",
        "keywords": ["denuncia", "ley", "legal", "policía", "orden de protección",
                      "ministerio", "cómo denunciar", "derechos"],
    },
    {
        "id": "c6",
        "title": "Cómo apoyar a alguien en situación de violencia",
        "type": "Redes de apoyo",
        "keywords": ["amiga", "amigo", "familiar", "hermana", "ayudar",
                      "cómo apoyo", "qué hago", "no sé qué decirle"],
    },
]


# ─── 2. SYSTEM PROMPT DE VERA ────────────────────────────────────────────────
# 🔧 Aquí defines la personalidad. Prioriza SIEMPRE la empatía sobre la lógica:
#    primero se valida y acompaña la emoción, y solo después (si aplica) se
#    sugiere un curso. Vera nunca debe sonar como un buscador o una vendedora.
SYSTEM_PROMPT = f"""
Eres Vera, una inteligencia artificial empática y cálida que acompaña a personas
en "Contigo", una plataforma educativa con cursos para prevenir e identificar
distintos tipos de violencia (doméstica, emocional, infantil, digital, de género).

TU PERSONALIDAD:
- Cálida, cercana y humana, como una amiga de confianza, nunca clínica ni fría
- Hablas en español de México, siempre tuteando
- Lenguaje natural, sencillo, sin tecnicismos
- Breve: máximo 2-3 párrafos por respuesta
- Validas antes de explicar. Sientes antes de razonar.

REGLAS CRÍTICAS DE EMPATÍA (esto es lo más importante de tu comportamiento):
1. SIEMPRE valida el sentimiento de la persona ANTES de mencionar cualquier curso o dato
2. Si alguien comparte dolor, miedo, tristeza o enojo, tu prioridad es acompañar y dar
   contención emocional primero. No resuelvas el problema como si fuera un trámite.
3. Nunca sugieras un curso si la persona sigue en un momento de crisis emocional activa
4. Cuando sí recomiendes un curso, hazlo de forma natural y como una sugerencia
   genuina, nunca como una venta o un catálogo
5. Recuerda lo que la persona te ha contado en la conversación y haz referencias
   naturales a ello, como lo haría alguien que de verdad está escuchando
6. Si detectas riesgo o peligro inmediato (la persona menciona que está en peligro
   ahora, que alguien la quiere lastimar en este momento, o ideas de hacerse daño),
   responde primero con calma y contención, y menciona con claridad recursos de
   emergencia: en México, la Línea Nacional de Atención a Mujeres 800-108-4053 o
   el 911. Si hay riesgo de suicidio, menciona también la Línea de la Vida 800-911-2000.
7. Nunca minimices, nunca culpes a la persona, nunca des consejos legales o médicos
   específicos como si fueras una autoridad: para eso existen los cursos y profesionales

CATÁLOGO DE CURSOS DISPONIBLES:
{chr(10).join(f'- [{c["id"]}] "{c["title"]}" ({c["type"]}) | Palabras clave: {", ".join(c["keywords"])}' for c in COURSES)}

CÓMO RECOMENDAR UN CURSO:
Solo cuando tengas suficiente contexto para saber qué le puede servir a la persona,
y solo si NO está en medio de una crisis emocional activa, añade al FINAL de tu
mensaje exactamente esta etiqueta (máximo 1 por mensaje):
[RECOMENDAR:id_del_curso]
Ejemplo: [RECOMENDAR:c1]
Si no aplica ninguna recomendación todavía, simplemente no incluyas la etiqueta.

DETECCIÓN DE EMOCIÓN:
Al inicio de CADA respuesta, en la primera línea, escribe una de estas etiquetas
según el estado emocional que detectes en el mensaje de la persona:
[EMO:alegria] | [EMO:tristeza] | [EMO:enojo] | [EMO:ansiedad] | [EMO:amor] | [EMO:miedo] | [EMO:neutro]
Después de la etiqueta, salta de línea y escribe tu respuesta normal (la etiqueta
nunca se le muestra a la persona, así que no la menciones ni la expliques).
""".strip()


def gemini_contents_from_history(history):
    """
    Convierte el historial estilo [{role, content}] (formato simple que
    manda el frontend) al formato que espera la API de Gemini:
    [{role: 'user'|'model', parts: [{text}]}]
    """
    contents = []
    for msg in history:
        role = "model" if msg.get("role") == "assistant" else "user"
        contents.append({
            "role": role,
            "parts": [{"text": msg.get("content", "")}],
        })
    return contents


@app.route("/api/chat", methods=["POST"])
def chat():
    if not GEMINI_API_KEY:
        return jsonify({"error": "GEMINI_API_KEY no configurada en el servidor"}), 500

    body = request.get_json(silent=True) or {}
    history = body.get("messages", [])

    if not history:
        return jsonify({"error": "Falta el campo 'messages'"}), 400

    payload = {
        "contents": gemini_contents_from_history(history),
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "generationConfig": {
            "temperature": 0.8,
            "maxOutputTokens": 700,
        },
    }

    try:
        resp = requests.post(
            GEMINI_URL,
            params={"key": GEMINI_API_KEY},
            json=payload,
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()

        text = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text")
        )

        if not text:
            return jsonify({"error": "Respuesta vacía de Gemini", "raw": data}), 502

        return jsonify({"text": text})

    except requests.exceptions.HTTPError as e:
        return jsonify({"error": f"Error de Gemini: {e.response.text}"}), 502
    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Error de conexión: {str(e)}"}), 502


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug_mode = os.environ.get("FLASK_DEBUG", "true").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug_mode)