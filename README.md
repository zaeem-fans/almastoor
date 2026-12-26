# المستور

لعبة ورق عربية: أونلاين في غرفة برقم من 5 أرقام (2 إلى 10 لاعبين)، أو ضد البوتات.

- `server/engine.js`: قوانين اللعبة، نفسها للمتصفح وللخادم.
- `server/games.js` و `src/games.js`: لعبة الشايب ولعبة الكذاب (القوانين والشاشات).
- `server/more.js` و `src/more.js`: لعبة الثمانية وواحد وثلاثين.
- `server/tricks.js` و `src/tricks.js`: لعبة توقّع والباصرة.
- `server/index.js`: خادم الغرف (Cloudflare Worker + Durable Object). يرسل لكل لاعب الكروت اللي يحق له يشوفها بس.
- `src/voice.js`: المحادثة الصوتية، اتصال مباشر (WebRTC) بين اللاعبين، والخادم يوصل التعارف بس.
- `src/app.html` و `src/client.js`: الشكل والواجهة. بعد أي تعديل: `python3 src/build.py` يبني `index.html`.

النشر: الموقع من Cloudflare Pages من جذر المستودع بدون أمر بناء. الخادم Worker باسم `almastoor-rooms` وأمره `npx wrangler deploy`.
