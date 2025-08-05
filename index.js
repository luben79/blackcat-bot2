require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events,
  StringSelectMenuBuilder,
  EmbedBuilder,
  PermissionsBitField,
  ChannelType,
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel],
});

// Map за активни гивъуеи
const giveaways = new Map();

const express = require("express");
const app = express();

client.on("guildMemberAdd", async (member) => {
  console.log(
    `Ново членство: ${member.user.tag} в сървър ${member.guild.name}`,
  );
});

app.get("/", (req, res) => {
  res.send("Ботът е онлайн ✅");
});

app.listen(3000, () => {
  console.log("🌐 Уеб сървърът е стартиран на порт 3000");
});

client.once("ready", async () => {
  console.log(`✅ Влязох като ${client.user.tag}`);

  // 📥 Верификация
  const verifyChannel = client.channels.cache.find((c) =>
    c.name.includes("verify"),
  );
  if (verifyChannel) {
    const embed = new EmbedBuilder()
      .setColor(0x1abc9c)
      .setTitle("Добре дошли в сървъра ни! 🎉")
      .setThumbnail("https://i.imgur.com/myjzsyS.png")
      .setDescription(
        `👋 Здравей! Радваме се, че си тук.

За да отключиш достъпа до целия сървър, моля натисни бутона **"✅ Верифицирай се"** по-долу.

**След верификация ще получиш:**
• Достъп до всички канали  
• Възможност да участваш в дискусии и събития  
• Специални роли и награди

📜 Моля, прочети и спазвай правилата, за да запазим приятелска и уважителна общност.
`,
      )
      .setImage("https://i.imgur.com/UMiuBVU.png")
      .setFooter({
        text: "Сървърът ти – твоето място за забавление и нови приятелства!",
      });

    const button = new ButtonBuilder()
      .setCustomId("verify")
      .setLabel("✅ Верифицирай се")
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(button);

    await verifyChannel.send({ embeds: [embed], components: [row] });
  }

  // 🎟️ Меню за избор на категория в канала #ticket
  const ticketChannel = client.channels.cache.find((c) =>
    c.name.includes("ticket"),
  );
  if (ticketChannel) {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("Нуждаеш се от помощ? 🎟️")
      .setDescription(
        `Избери категория и ще ти се отвори тикет, за да получиш съдействие от нашия екип.

**Категории:**
🛠️ Поддръжка  
💡 Предложение  
🚫 Докладване на потребител
`,
      )
      .setFooter({ text: "Екипът ще отговори възможно най-скоро." });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId("ticket-category")
      .setPlaceholder("📂 Избери категория")
      .addOptions([
        {
          label: "🛠️ Поддръжка",
          value: "support",
        },
        {
          label: "💡 Предложение",
          value: "suggestion",
        },
        {
          label: "🚫 Докладване на потребител",
          value: "report",
        },
      ]);

    const row = new ActionRowBuilder().addComponents(selectMenu);

    await ticketChannel.send({ embeds: [embed], components: [row] });
  }
});

// За да пазим избора на категория
let userTicketCategory = {};

client.on(Events.InteractionCreate, async (interaction) => {
  // Гивъуей бутон
  if (interaction.isButton() && interaction.customId === "giveaway_join") {
    const giveaway = giveaways.get(interaction.message.id);
    if (!giveaway) {
      return interaction.reply({
        content: "❗ Този гивъуей не е активен.",
        ephemeral: true,
      });
    }

    if (giveaway.participants.has(interaction.user.id)) {
      return interaction.reply({
        content: "❗ Вече си записан в този гивъуей.",
        ephemeral: true,
      });
    }

    giveaway.participants.add(interaction.user.id);

    await interaction.reply({
      content: `✅ Успешно се записахте за наградата: **${giveaway.prize}**`,
      ephemeral: true,
    });
    return;
  }

  // Верификация бутон
  if (interaction.isButton() && interaction.customId === "verify") {
    const role = interaction.guild.roles.cache.find(
      (r) => r.name.toLowerCase() === "verified",
    );
    if (!role)
      return interaction.reply({
        content: '❌ Ролята "Verified" не е намерена.',
        ephemeral: true,
      });

    try {
      await interaction.member.roles.add(role);

      await interaction.reply({
        content: "✅ Успешно си верифициран! Вече имаш достъп до сървъра.",
        ephemeral: true,
      });

      // Лично съобщение (DM)
      const dmEmbed = new EmbedBuilder()
        .setColor(0x1abc9c)
        .setTitle("🎉 Добре дошъл официално в BlackCat Community!")
        .setThumbnail("https://i.imgur.com/myjzsyS.png")
        .setDescription(
          `Здравей, **${interaction.user.username}**! 👋  
Радваме се, че си част от нашата общност!

🌟 Ето какво можеш да откриеш при нас:
• 📢 Актуални новини и ивенти  
• 🎮 Гейминг и забавления  
• 🎁 Гивъуеи и специални награди  
• 💬 Нови приятели и активни разговори

📌 Не забравяй да разгледаш каналите и да участваш в дискусиите!  
📜 Спазвай правилата, бъди готин и се забавлявай! 😄`,
        )
        .setImage("https://i.imgur.com/UMiuBVU.png")
        .setFooter({
          text: "BlackCat Community – твоето място в Discord",
        });

      await interaction.user.send({ embeds: [dmEmbed] });
    } catch (err) {
      console.warn(`⚠️ Неуспешно изпращане на DM до ${interaction.user.tag}.`);
      await interaction.followUp({
        content:
          "✅ Верификацията е успешна, но не успях да ти изпратя лично съобщение (DM). Увери се, че са разрешени.",
        ephemeral: true,
      });
    }
    return;
  }

  // Тикет селект меню
  if (
    interaction.isStringSelectMenu() &&
    interaction.customId === "ticket-category"
  ) {
    const category = interaction.values[0];
    userTicketCategory[interaction.user.id] = category;

    const existingChannel = interaction.guild.channels.cache.find(
      (c) =>
        c.name === `ticket-${interaction.user.username.toLowerCase()}` ||
        c.name === `ticket-${interaction.user.id}`,
    );
    if (existingChannel) {
      return interaction.reply({
        content: `❗ Вече имаш отворен тикет: <#${existingChannel.id}>`,
        ephemeral: true,
      });
    }

    let discordCategoryName = "";
    if (category === "support") discordCategoryName = "Support";
    else if (category === "suggestion") discordCategoryName = "Suggestion";
    else if (category === "report") discordCategoryName = "Report";

    const discordCategory = interaction.guild.channels.cache.find(
      (c) =>
        c.name === discordCategoryName && c.type === ChannelType.GuildCategory,
    );

    if (!discordCategory) {
      return interaction.reply({
        content: `❌ Категорията "${discordCategoryName}" не е открита. Помоли администратор да я създаде.`,
        ephemeral: true,
      });
    }

    const staffRole = interaction.guild.roles.cache.find(
      (r) => r.name === "Moderator",
    );

    if (!staffRole) {
      return interaction.reply({
        content: "❌ Ролята 'Moderator' не е открита в сървъра.",
        ephemeral: true,
      });
    }

    const channel = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.username.toLowerCase()}`,
      type: ChannelType.GuildText,
      parent: discordCategory.id,
      permissionOverwrites: [
        {
          id: interaction.guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel],
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory,
          ],
        },
        {
          id: staffRole.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory,
          ],
        },
      ],
    });

    const categoryDisplay =
      category === "support"
        ? "🛠️ Поддръжка"
        : category === "suggestion"
          ? "💡 Предложение"
          : "🚫 Докладване на потребител";

    const embed = new EmbedBuilder()
      .setColor(0x2f3136)
      .setTitle(`🎫 Тикет от ${interaction.user.username}`)
      .addFields(
        {
          name: "👤 Потребител",
          value: `<@${interaction.user.id}>`,
          inline: true,
        },
        { name: "📂 Категория", value: categoryDisplay, inline: true },
        {
          name: "📨 Описание",
          value: "Моля, опиши подробно проблема си, за да можем да помогнем.",
        },
      )
      .setFooter({
        text: "Само модератори могат да затварят тикети.",
      });

    const closeButton = new ButtonBuilder()
      .setCustomId("close-ticket")
      .setLabel("🔒 Затвори тикета")
      .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder().addComponents(closeButton);

    await channel.send({
      content: `<@${interaction.user.id}> <@&${staffRole.id}>`,
      embeds: [embed],
      components: [row],
    });

    await interaction.reply({
      content: `✅ Тикетът е създаден: <#${channel.id}>`,
      ephemeral: true,
    });
    return;
  }

  // Затваряне на тикет
  if (interaction.isButton() && interaction.customId === "close-ticket") {
    if (!interaction.channel.name.startsWith("ticket-"))
      return interaction.reply({
        content: "❌ Това не е тикет канал.",
        ephemeral: true,
      });

    const staffRole = interaction.guild.roles.cache.find(
      (r) => r.name === "Moderator",
    );
    if (!staffRole)
      return interaction.reply({
        content: "❌ Ролята 'Moderator' не е намерена.",
        ephemeral: true,
      });

    if (!interaction.member.roles.cache.has(staffRole.id))
      return interaction.reply({
        content: "❌ Само модератори могат да затварят тикети.",
        ephemeral: true,
      });

    await interaction.reply("🔒 Затваряне на тикета след 5 секунди...");
    setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
    return;
  }
});

// Създаване на гивъуей чрез команда !giveaway
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // Команда !rules
  if (message.content.toLowerCase() === "!rules") {
    const rulesEmbed = new EmbedBuilder()
      .setColor(0x1abc9c)
      .setTitle("📜 Правила на BlackCat Community")
      .setThumbnail("https://i.imgur.com/myjzsyS.png")
      .setDescription(
        `1️⃣ Отнасяй се с уважение към всички членове.  
2️⃣ Без спам и реклама в каналите.  
3️⃣ Използвай каналите за предвидената цел.  
4️⃣ Не използвай обидни думи или съдържание.  
5️⃣ Спазвай правилата на Discord и нашия сървър.`,
      )
      .setFooter({ text: "Благодарим, че спазваш правилата!" })
      .setTimestamp();

    await message.channel.send({ embeds: [rulesEmbed] });
    return;
  }

  // Команда !giveaway (примерна)
  if (message.content.toLowerCase().startsWith("!giveaway ")) {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    )
      return message.reply("❌ Нямаш права да създаваш гивъуеи.");

    const args = message.content.split(" ").slice(1);
    const prize = args.join(" ");
    if (!prize)
      return message.reply(
        "❗ Моля, напиши наградата след командата, напр. !giveaway Nitro",
      );

    const giveawayEmbed = new EmbedBuilder()
      .setTitle("🎉 Нов гивъуей!")
      .setDescription(`Награда: **${prize}**`)
      .setColor(0x00ff00);

    const joinButton = new ButtonBuilder()
      .setCustomId("giveaway_join")
      .setLabel("🎟️ Включи се")
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder().addComponents(joinButton);

    const giveawayMessage = await message.channel.send({
      embeds: [giveawayEmbed],
      components: [row],
    });

    giveaways.set(giveawayMessage.id, {
      prize,
      participants: new Set(),
    });

    return;
  }
});

// --- Тук добавям welcome съобщение при влизане на нов потребител ---
client.on("guildMemberAdd", async (member) => {
  // Намери канала #welcome, който е текстов
  const welcomeChannel = member.guild.channels.cache.find(
    (channel) =>
      channel.name.toLowerCase().includes("welcome") &&
      channel.type === ChannelType.GuildText,
  );
  if (!welcomeChannel) return;

  const welcomeEmbed = new EmbedBuilder()
    .setColor(0x1abc9c)
    .setTitle(`Добре дошъл, ${member.user.username}! 🎉`)
    .setDescription(
      `Радваме се да те видим в нашата общност!  
Прочети правилата в канала #rules и се представи в #introductions.`,
    )
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setImage("https://i.imgur.com/UMiuBVU.png")
    .setFooter({ text: "BlackCat Community" })
    .setTimestamp();

  welcomeChannel.send({ embeds: [welcomeEmbed] });
});

client.login(process.env.TOKEN);
