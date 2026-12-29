# المستور

لعبة ورق عربية: أونلاين في غرفة برقم من 5 أرقام (2 إلى 10 لاعبين)، أو ضد البوتات.

- `server/engine.js`: قوانين اللعبة، نفسها للمتصفح وللخادم.
- `server/games.js` و `src/games.js`: لعبة الشايب ولعبة الكذاب (القوانين والشاشات).
- `server/more.js` و `src/more.js`: لعبة واحد وثلاثين. و«أعلى ولا أقل» في `server/party.js` و `src/party.js`.
- `server/party.js` و `src/party.js`: الحكم والسبعات والذاكرة وطق.
- `server/jackaroo.js` و `src/jackaroo.js`: الجاكارو (رقعة صليب السدو).
- `src/icons.js`: أيقونات الألعاب.
- `server/index.js`: خادم الغرف (Cloudflare Worker + Durable Object). يرسل لكل لاعب الكروت اللي يحق له يشوفها بس.
- عداد الزيارات: `Visits` في `server/index.js`، ويطلع تحت في صفحة الألعاب.
- `src/voice.js`: المحادثة الصوتية، اتصال مباشر (WebRTC) بين اللاعبين، والخادم يوصل التعارف بس.
- `src/app.html` و `src/client.js`: الشكل والواجهة. بعد أي تعديل: `python3 src/build.py` يبني `index.html`.

النشر: الموقع من Cloudflare Pages من جذر المستودع بدون أمر بناء. الخادم Worker باسم `almastoor-rooms` وأمره `npx wrangler deploy`.
