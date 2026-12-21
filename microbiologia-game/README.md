# MICROBIOLOGY — The Clinical Experience

Juego clínico autónomo (HTML/CSS/JS, sin servidor ni APIs). Progreso en `localStorage`.

## Cómo ejecutarlo
- Abre `index.html` (o `dist/microbiology.html`) en Safari/Chrome. En iPad: súbelo a iCloud/Archivos y ábrelo, o alójalo en cualquier hosting estático y usa *Compartir → Añadir a pantalla de inicio*.
- Reconstruir tras editar `src/`: `node build.js`.

## Extender
Cada caso es un archivo en `src/js/data/cases/` (`MG.cases.push({...})`). Copia uno existente como plantilla. Controles: `node tests/qa.js` (QA estático) y `node tests/play.js perfect|wrong|mixed [ids]` (recorrido automático con Playwright).
