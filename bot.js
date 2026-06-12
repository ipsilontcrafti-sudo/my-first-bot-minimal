require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const https = require('https');
const fs = require('fs');
const path = require('path');

const bot = new Telegraf(process.env.TELEGRAM_TOKEN);

function getWelcomeMessage(name) {
  return "Ласкаво просимо, " + name;
}

const jokes = [
  "Чому програмісти не виходять на вулицю? Бо там немає Wi-Fi.",
  "Скільки програмістів треба, щоб замінити лампочку? Жодного — це апаратна проблема.",
  "Bug — це не помилка, це недокументована фіча."
]

bot.start((ctx) => {
  const name = ctx.from.first_name;
  ctx.reply(getWelcomeMessage(name));
  for (let i = 0; i < jokes.length; i++) {
    ctx.reply(jokes[i]);
  }
  // Send an inline button that shows a football field when clicked
  ctx.reply('Хочеш побачити фото футбольного поля?', Markup.inlineKeyboard([
    Markup.button.callback('Показати поле', 'show_field')
  ]));
});

// Handle button press and send a football field photo
// Helper: fetch an image URL into a Buffer using https
function fetchImageBuffer(url) {
  return new Promise((resolve, reject) => {
    const MAX_REDIRECTS = 5;
    function _get(u, redirects) {
      const options = new URL(u);
      options.headers = {
        'User-Agent': 'Mozilla/5.0 (Node.js)',
        'Accept': 'image/*,*/*;q=0.8'
      };

      const req = https.get(options, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          if (redirects >= MAX_REDIRECTS) {
            return reject(new Error('Too many redirects'));
          }
          const location = new URL(res.headers.location, u).toString();
          return _get(location, redirects + 1);
        }

        if (res.statusCode !== 200) {
          console.error('fetchImageBuffer: non-200 status', res.statusCode, res.headers && res.headers['content-type']);
          return reject(new Error('Failed to fetch image, status ' + res.statusCode));
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      });

      req.on('error', reject);
      req.setTimeout(10000, () => {
        req.abort();
        reject(new Error('Request timed out'));
      });
    }

    _get(url, 0);
  });
}

bot.action('show_field', async (ctx) => {
  try {
    // answerCbQuery can fail if query is too old; ignore that error
    try { await ctx.answerCbQuery(); } catch (e) { }
    // Use Unsplash Source for random football/stadium images (no API key required)
    const photoUrl = `https://source.unsplash.com/1200x800/?football,stadium&sig=${Math.floor(Math.random()*1000000)}`;
    // Prefer a local image named `football.jpg` in the project root
    const localImage = path.join(__dirname, 'football.jpg');
    if (fs.existsSync(localImage)) {
      return ctx.replyWithPhoto({ source: fs.createReadStream(localImage) }, { caption: 'Футбольне поле' });
    }
    try {
      const buffer = await fetchImageBuffer(photoUrl);
      await ctx.replyWithPhoto({ source: buffer }, { caption: 'Футбольне поле' });
    } catch (fetchErr) {
      console.error('Buffer fetch failed, falling back to URL:', fetchErr);
      try {
        // Fallback: let Telegram fetch the image directly from the URL
        await ctx.replyWithPhoto(photoUrl, { caption: 'Футбольне поле' });
      } catch (urlErr) {
        console.error('URL fallback failed:', urlErr);
        await ctx.reply('Вибач, не вдалося надіслати фото. Щоб виправити це додай файл `football.jpg` в папку бота.');
      }
    }
  } catch (err) {
    console.error('Error sending photo:', err);
    ctx.reply('Вибач, не вдалося надіслати фото.');
  }
});

bot.command("joke", (ctx) => {
  const randomIndex = Math.floor(
    Math.random() * jokes.length
  );
  ctx.reply(jokes[randomIndex]);
});

// bot.start((ctx) => {
//   console.log(
//     "Отримано /start від:",
//     ctx.from.first_name
//   );
//   ctx.reply("Привіт!");
// });

bot.on("text", (ctx) => {
  const text = ctx.message.text;

  if (text === "привіт") {
    ctx.reply("І тобі привіт!");
  } else if (text === "Як справи?") {
    ctx.reply("Все добре, а як в тебе?");
  } else {
    ctx.reply("Я поки знаю тільки 'привіт і як справи'");
  }
});

bot.launch();

// Prevent the process from exiting on unhandled errors so the bot keeps running
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

