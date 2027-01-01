// Copies the local text reader (Tesseract, Apache-2.0) into public/ocr
import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('public/ocr', { recursive: true }); const n = 'node_modules/';
cpSync(n + 'tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js'); for (const c of ['', '-simd', '-relaxedsimd']) cpSync(`${n}tesseract.js-core/tesseract-core${c}-lstm.wasm.js`, `public/ocr/tesseract-core${c}-lstm.wasm.js`);
for (const l of ['spa', 'eng']) cpSync(`${n}@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `public/ocr/${l}.traineddata.gz`);
