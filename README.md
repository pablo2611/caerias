# ¿Caerías? · Would you bite?

Revisa un mensaje sospechoso o una captura, sigue los pasos si ya caíste y protege a tu familia. En español e inglés.
Check a suspicious message or screenshot, follow the steps if you already fell for it, and protect your family.

**[Español](https://pablo2611.github.io/caerias/) · [English](https://pablo2611.github.io/caerias/en/)**

- Everything runs in the browser: rule-based checker (`src/check.js`) and on-device text recognition (Tesseract.js). No server, database, cookies or analytics.
- Installable. On Android it appears in the Share menu; shared messages are handled by the service worker and never reach the network.
- Film, soundtrack and 3D models are made from code: `film/film.py` and `film/sound.py` (Blender), `film/make.sh` (ffmpeg).
- The checker can be wrong. Finding no signs does not mean a message is safe.

```
npm install
npm run dev
npm test
npm run build
```

Steps based on [FTC](https://consumer.ftc.gov/articles/what-do-if-you-were-scammed) and [WhatsApp](https://faq.whatsapp.com/1131652977717250/) guidance. People and companies in the simulator are invented.
