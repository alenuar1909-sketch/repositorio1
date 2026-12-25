# Pruebas del asistente

1. `php -S localhost:8130 -t asistente`
2. `node pruebas/comandos.js` (órdenes en español), `node pruebas/fase1.js` (micrófono, deshacer, pagos, PDF) y `node pruebas/recorrido.js` (recorrido completo con celular y cuatro tamaños de pantalla).
3. `node pruebas/escucha.js`: palabra “NUVIA”, frases cortadas, ruido, cortes de internet y frases como se dicen de verdad. No necesita servidor.
   `node pruebas/oido.js` (con la demo en el 8130): el oído propio con voz grabada, como en un iPhone. `node pruebas/seguidas.js`: cinco órdenes seguidas con el dictado del navegador. Con `?voz=1` en la dirección se ve qué oyó cada lectura. `oido-app.js` hace lo mismo dentro del sistema real (base vacía).

Necesitan Node, PHP y Playwright. El micrófono se prueba con un navegador simulado: falta probarlo en iPhone, iPad y con voz real.
