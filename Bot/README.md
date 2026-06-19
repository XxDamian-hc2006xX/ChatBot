# Contigo — Chat Vera

Chatbot empático para una plataforma de cursos sobre prevención e identificación
de violencia. Vera usa la API de **Gemini** (Google) en el backend para mantener
la API key fuera del navegador.

## Estructura

```
app.py          → backend Flask: recibe mensajes y llama a Gemini
vera.js          → frontend: maneja el chat y llama a /api/chat (tu backend)
index.html        → estructura del widget de chat
styles.css        → estilos del widget
requirements.txt  → dependencias de Python
Procfile          → comando de arranque para Render/Railway
.env.example     → plantilla de variables de entorno
```

## 1. Instalación local

Necesitas Python 3.10+ instalado.

```bash
# Crear entorno virtual (recomendado)
python3 -m venv venv
source venv/bin/activate      # En Windows: venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt
```

## 2. Configurar tu API key de Gemini

1. Ve a https://aistudio.google.com/app/apikey y crea una key (gratis).
2. Copia el archivo de ejemplo:
   ```bash
   cp .env.example .env
   ```
3. Abre `.env` y pega tu key:
   ```
   GEMINI_API_KEY=AIzaSy...tu_key_real...
   ```

El archivo `.env` ya está en `.gitignore`, así que nunca se sube a Git por accidente.

## 3. Correr en local

```bash
python app.py
```

Abre tu navegador en **http://localhost:5000** — ahí verás tu página con el
botón flotante de Vera. Pruébalo escribiendo algo para confirmar que conecta
con Gemini correctamente.

## 4. Subir a Git

```bash
git init
git add .
git commit -m "Chat Vera con backend Gemini"
git remote add origin TU_REPO_AQUI
git push -u origin main
```

Como `.env` está en `.gitignore`, tu API key real **no se sube** al repositorio.
Eso es justo lo que quieres: el código es público/compartible, la key se
queda privada.

## 5. Desplegar para que no se caiga (Render, recomendado para empezar)

Render tiene un plan gratuito sencillo para este tipo de prototipo:

1. Crea cuenta en https://render.com y conecta tu repositorio de GitHub.
2. "New +" → "Web Service" → selecciona tu repo.
3. Configuración:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app` (ya está en el `Procfile`, Render lo detecta solo)
4. En la pestaña **Environment**, agrega la variable:
   - `GEMINI_API_KEY` = tu key real
   - (opcional) `FLASK_DEBUG` = `false`
5. Despliega. Render te da una URL pública (algo como `tu-app.onrender.com`)
   que no depende de que tu computadora esté encendida.

Alternativas equivalentes: **Railway** (similar a Render) o **PythonAnywhere**
(más simple aún para un solo archivo, aunque con límites del plan gratis).

### Nota sobre el plan gratuito de Render
El plan free "duerme" el servidor tras ~15 min sin tráfico, y el primer mensaje
después de eso tarda unos segundos extra en responder (se está "despertando").
No se cae ni pierdes datos, solo hay ese pequeño retraso inicial. Si más adelante
necesitas que esté siempre activo al instante, existen planes pagos económicos.

## 6. Personalizar a Vera

Toda la personalidad y reglas de empatía de Vera viven en `app.py`, en la
constante `SYSTEM_PROMPT`. Ahí puedes ajustar tono, agregar reglas, o cambiar
el catálogo de cursos (recuerda mantener sincronizado el catálogo `COURSES`
en `vera.js` para que las tarjetas de recomendación se vean bien).

## 7. Notas de seguridad importantes

- Nunca pongas tu `GEMINI_API_KEY` directamente en `vera.js`, `index.html` ni
  ningún archivo que se sirva al navegador — cualquier visitante podría verla
  e usarla a tu nombre (y a tu costo).
- El `CORS(app)` en `app.py` está abierto para que sea fácil probar. Si en el
  futuro tu frontend vive en un dominio distinto al backend, puedes restringir
  los orígenes permitidos en esa misma línea.
