require('dotenv').config();
const { Telegraf } = require('telegraf');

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

