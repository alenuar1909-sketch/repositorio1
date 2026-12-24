# Pruebas del asistente

1. `php -S localhost:8130 -t asistente`
2. `node pruebas/comandos.js` (órdenes en español), `node pruebas/fase1.js` (micrófono, deshacer, pagos, PDF) y `node pruebas/recorrido.js` (recorrido completo con celular y cuatro tamaños de pantalla).
3. `node pruebas/escucha.js`: palabra “NUVIA”, frases cortadas, ruido, cortes de internet y frases como se dicen de verdad. No necesita servidor.

Necesitan Node, PHP y Playwright. El micrófono se prueba con un navegador simulado: falta probarlo en iPhone, iPad y con voz real.
