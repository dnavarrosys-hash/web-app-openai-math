// --- Obtener referencias a los elementos del HTML ---
// document.getElementById(...) busca un elemento en el index.html usando su atributo 'id'.

// Obtiene el botón "Evaluar" del HTML.
const btnEvaluate = document.getElementById("btnEvaluate");
// Obtiene el botón "Limpiar" del HTML.
const btnClear = document.getElementById("btnClear");
// Obtiene el campo de texto (input) donde el usuario escribe la operación.
const operationInput = document.getElementById("operationInput");
// Obtiene el elemento <div_> para mostrar mensajes de estado (ej. "Calculando...").
const statusMessage = document.getElementById("statusMessage");
// Obtiene el <div_> donde se mostrará el resultado numérico final.
const resultValue = document.getElementById("resultValue");
// Obtiene el <div_> donde se renderizará la expresión en formato LaTeX.
const resultLatex = document.getElementById("resultLatex");

// --- Definir el comportamiento del botón "Evaluar" ---

// .addEventListener("click", ...) ejecuta una función cuando el usuario hace clic en el botón.
// 'async' indica que esta función usará 'await' para esperar respuestas de las APIs.
btnEvaluate.addEventListener("click", async () => {
  // Obtiene el texto escrito por el usuario desde el 'input'.
  // .trim() quita espacios en blanco inútiles al inicio y al final del texto.
  const operation = operationInput.value.trim();

  // --- Validación de entrada ---
  // Comprueba si el campo de operación está vacío (si 'operation' es un string vacío).
  if (!operation) {
    // Si está vacío, muestra un mensaje de error al usuario.
    statusMessage.textContent = "Escribe una operación primero.";
    statusMessage.classList.remove("text-muted"); // Quita color gris
    statusMessage.classList.add("text-danger"); // Pone color rojo
    // Detiene la ejecución de la función aquí.
    return;
  }

  // --- Preparación para la llamada a la API ---

  // Informa al usuario que la primera llamada (a MockAPI) ha comenzado.
  statusMessage.textContent = "Obteniendo API Key de MockAPI...";
  // Quita el color de error (rojo), si es que estaba.
  statusMessage.classList.remove("text-danger");
  // Pone el texto en gris (color 'silencioso' de Bootstrap).
  statusMessage.classList.add("text-muted");

  // Limpia los resultados anteriores y pone un mensaje de "Calculando...".
  resultValue.innerHTML = '<span class="text-muted">Calculando…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Calculando…</span>';

  // --- Bloque Try/Catch para manejo de errores ---
  // 'try' intenta ejecutar todo el código propenso a fallos (ambas llamadas a la API).
  // Si algo falla, salta directamente al bloque 'catch'.
  try {
    // --- NUEVO: 1. Fetch para obtener la API Key ---

    // Define la URL de tu MockAPI.
    const mockApiUrl = "https://690a3dc71a446bb9cc21ed69.mockapi.io/api";
    // 'await' pausa la función aquí hasta que 'fetch' (la llamada a la API) termine.
    // Como no especificamos 'method', por defecto es una petición GET.
    const mockApiResponse = await fetch(mockApiUrl);

    // Comprueba si la respuesta de MockAPI fue un error (ej. 404, 500).
    // 'mockApiResponse.ok' es 'true' solo si el código de estado es 2xx (éxito).
    if (!mockApiResponse.ok) {
      // Si MockAPI falla, "lanza" un error con un mensaje específico.
      throw new Error(
        `Error HTTP ${mockApiResponse.status} al obtener la key`
      );
    }

    // Si la respuesta fue 'ok', convierte el cuerpo de la respuesta (que es JSON) en un objeto/array de JavaScript.
    const mockData = await mockApiResponse.json();

    // IMPORTANTE: Basado en tu imagen, MockAPI devuelve un ARRAY de objetos: [ {...} ]
    // Verificamos que sea un array y que no esté vacío.
    if (!Array.isArray(mockData) || mockData.length === 0) {
      throw new Error("MockAPI no devolvió un array o está vacío.");
    }

    // Extraemos la 'apiKey' del *primer* objeto (índice 0) de ese array.
    const fetchedKey = mockData[0].apiKey;

    // Verificamos que la clave realmente exista en el objeto.
    if (!fetchedKey) {
      throw new Error(
        "No se encontró el campo 'apiKey' en la respuesta de MockAPI."
      );
    }
    // --- FIN DEL NUEVO CÓDIGO ---

    // --- MODIFICADO: 2. Fetch a OpenAI (usando la key obtenida) ---

    // Actualiza el estado para informar al usuario que la segunda llamada (a OpenAI) ha comenzado.
    statusMessage.textContent = "Consultando OpenAI con la key obtenida...";

    // Realiza la segunda llamada a la API, esta vez a OpenAI.
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", // Método POST, porque estamos enviando datos (el prompt).
      headers: {
        "Content-Type": "application/json", // Avisamos que enviamos JSON.
        // --- ¡IMPORTANTE! ---
        // Usamos la variable 'fetchedKey' que obtuvimos de MockAPI.
        Authorization: `Bearer ${fetchedKey}`,
      },
      // El 'cuerpo' (body) de la petición, con el prompt y la configuración.
      body: JSON.stringify({
        model: "gpt-4.1-mini", // El modelo de IA a usar.
        // El prompt detallado con las instrucciones y la operación del usuario.
        input: `
          Eres una calculadora matemática.
          Debes evaluar la siguiente operación de manera precisa.

          Reglas IMPORTANTES:
          - Responde ÚNICAMENTE un JSON válido.
          - El JSON debe tener exactamente estos campos:
            {
              "resultado": number,
              "latex": string
            }
          - "resultado" es el valor numérico final de la operación.
          - "latex" es una expresión en LaTeX que muestre la operación y el resultado.
          - NO uses bloques de código, NO uses \`\`\`, NO pongas la palabra json.
          - Responde solo el JSON, sin texto adicional.

          Operación: ${operation}
        `,
        temperature: 0, // 0 = sin creatividad, queremos respuestas precisas.
      }),
    });

    // Comprueba si la respuesta de OpenAI fue un error.
    if (!response.ok) {
      // Si falló, lee el mensaje de error de OpenAI.
      const errorText = await response.text();
      // Muestra el error en la consola del desarrollador (F12).
      console.error("Error HTTP:", response.status, errorText);
      // Lanza un error para saltar al bloque 'catch'.
      throw new Error(`Error HTTP ${response.status} de OpenAI`);
    }

    // Si la respuesta fue 'ok', convierte el JSON de OpenAI en un objeto JS.
    const data = await response.json();
    // Muestra la respuesta completa en la consola para depuración.
    console.log("Respuesta completa de OpenAI:", data);

    // --- Extracción y limpieza de la respuesta de la IA ---
    // (Este bloque es idéntico al anterior)

    // Intenta obtener la respuesta de la IA desde el campo 'output_text'.
    let rawText = data.output_text;
    // Si no existe, busca en la estructura alternativa (más nueva) de la API.
    if (!rawText && data.output && data.output[0]?.content?.[0]?.text) {
      rawText = data.output[0].content[0].text;
    }

    // Si después de ambos intentos no se encontró el texto, es un error.
    if (!rawText) {
      throw new Error("No se encontró el texto de salida en la respuesta.");
    }

    // Muestra el texto "crudo" (el JSON que esperamos) en la consola.
    console.log("Texto bruto de la IA:", rawText);

    // Limpia el texto por si la IA añadió ```json ... ``` (markdown)
    rawText = rawText.trim();
    if (rawText.startsWith("```")) {
      const firstNewline = rawText.indexOf("\n");
      if (firstNewline !== -1) {
        rawText = rawText.slice(firstNewline + 1);
      }
      if (rawText.endsWith("```")) {
        rawText = rawText.slice(0, -3);
      }
      rawText = rawText.trim();
    }

    // --- Parseo del JSON y muestra de resultados ---

    let parsed; // Variable para guardar el objeto JSON final.
    try {
      // Intenta "parsear" (convertir) el string de texto a un objeto JSON.
      parsed = JSON.parse(rawText);
    } catch (e) {
      // Si el texto no es un JSON válido, esto falla.
      console.error("No se pudo hacer JSON.parse(rawText):", rawText);
      throw new Error(
        "La IA no regresó un JSON limpio/parseable. Revisa la consola."
      );
    }

    // Extrae los valores de 'resultado' y 'latex' del objeto 'parsed'.
    const { resultado, latex } = parsed;

    // Verifica que los campos que esperamos realmente existan.
    if (resultado === undefined || typeof latex !== "string") {
      throw new Error(
        "El JSON no contiene los campos 'resultado' y 'latex' como se esperaba."
      );
    }

    // --- ÉXITO: Mostrar resultados en la página ---

    // Pone el número del resultado (ej. 12.5) en el <div_> 'resultValue'.
    resultValue.textContent = resultado;
    // Pone la expresión LaTeX en el <div_> 'resultLatex'.
    // Los `$$...$$` le dicen a MathJax que renderice esto como matemática.
    resultLatex.innerHTML = `$$${latex}$$`;

    // Le dice a MathJax que busque nuevo código LaTeX y lo renderice.
    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise();
    }

    // Muestra un mensaje de éxito al usuario.
    statusMessage.textContent = "Operación evaluada correctamente ✅";
    statusMessage.classList.add("text-success"); // Pone color verde
    statusMessage.classList.remove("text-danger", "text-muted"); // Limpia colores anteriores

    // --- Manejador de errores principal ---
  } catch (err) {
    // Este bloque 'catch' se ejecuta si algo en el 'try' falló (sea MockAPI, OpenAI o el parseo).
    // 'err' es el objeto de error que fue "lanzado" (thrown).
    console.error(err); // Muestra el error completo en la consola F12.
    // Muestra al usuario el mensaje de error específico que ocurrió.
    statusMessage.textContent = `Error: ${err.message}`;
    // Pone el mensaje en rojo (error).
    statusMessage.classList.remove("text-success", "text-muted");
    statusMessage.classList.add("text-danger");
    // Restablece los campos de resultado a un estado de error.
    resultValue.innerHTML =
      '<span class="text-muted">Sin resultado por error…</span>';
    resultLatex.innerHTML =
      '<span class="text-muted">Sin resultado por error…</span>';
  }
});

// --- Definir el comportamiento del botón "Limpiar" ---
// (Esta parte no ha cambiado)

// Asigna una función al evento 'click' del botón de limpiar.
btnClear.addEventListener("click", () => {
  // Borra el texto del campo 'input'.
  operationInput.value = "";
  // Borra el mensaje de estado (verde, rojo o gris).
  statusMessage.textContent = "";
  // Restablece el 'div' de resultado a su estado inicial.
  resultValue.innerHTML =
    '<span class="text-muted">Sin resultado aún…</span>';
  // Restablece el 'div' de LaTeX a su estado inicial.
  resultLatex.innerHTML =
    '<span class="text-muted">Sin resultado aún…</span>';
});