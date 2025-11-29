import {
    Client,
    GatewayIntentBits,
    Partials,
    ModalBuilder,
    ActionRowBuilder,
    TextInputBuilder,
    TextInputStyle,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder
} from "discord.js";
import fs from "fs-extra";
import "dotenv/config";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessages
    ],
    partials: [Partials.Channel]
});

if (!fs.existsSync("./teams.json")) fs.writeFileSync("./teams.json", "[]");

client.on("ready", () => {
    console.log(`Bot aktif: ${client.user.tag}`);
});

// ------------------------------------------------------------
// SLASH COMMAND HANDLER
// ------------------------------------------------------------
client.on("interactionCreate", async (interaction) => {

    // --------------------------------------------------------
    // /team create KOMUTU
    // --------------------------------------------------------
    if (interaction.isChatInputCommand()) {
        if (interaction.commandName === "team") {

            const sub = interaction.options.getSubcommand();

            if (sub === "create") {
                const channel = interaction.options.getChannel("channel");

                client.tempChannel = channel;
                client.tempCreator = interaction.user.id;

                const modal = new ModalBuilder()
                    .setCustomId("createTeamModal")
                    .setTitle("Oyuncu Listesi Oluştur");

                const playersInput = new TextInputBuilder()
                    .setCustomId("players")
                    .setLabel("Oyuncular")
                    .setPlaceholder("Her satır bir oyuncu ID\nÖr: 1234567890123")
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true);

                const matchInput = new TextInputBuilder()
                    .setCustomId("matchtime")
                    .setLabel("Maç Zamanı")
                    .setPlaceholder("Ör: 10 Aralık 19:00")
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true);

                modal.addComponents(
                    new ActionRowBuilder().addComponents(playersInput),
                    new ActionRowBuilder().addComponents(matchInput)
                );

                return interaction.showModal(modal);
            }
        }
    }

    // --------------------------------------------------------
    // MODAL SUBMIT — TAKIM OLUŞTURMA
    // --------------------------------------------------------
    if (interaction.isModalSubmit()) {

        // ---------------------------
        // TAKIM OLUŞTURMA
        // ---------------------------
        if (interaction.customId === "createTeamModal") {

            const playersRaw = interaction.fields.getTextInputValue("players");
            const matchTime = interaction.fields.getTextInputValue("matchtime");

            // ID → Mention dönüşümü
            const players = playersRaw
                .split("\n")
                .map(p => p.trim())
                .filter(p => p.length > 0)
                .map(p => /^\d+$/.test(p) ? `<@${p}>` : p);

            const embed = new EmbedBuilder()
                .setTitle("📌 Oyuncu Listesi Oluşturuldu")
                .setColor("Green")
                .addFields(
                    { name: "Kurucu", value: `<@${client.tempCreator}>`, inline: false },
                    { name: "Oyuncular", value: players.map(p => `• ${p}`).join("\n") },
                    { name: "Maç Zamanı", value: matchTime }
                );

            const buttons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("cant")
                    .setLabel("Gelemeyeceğim")
                    .setStyle(ButtonStyle.Danger),

                new ButtonBuilder()
                    .setCustomId("edit")
                    .setLabel("Takımı Düzenle")
                    .setStyle(ButtonStyle.Primary)
            );

            const sent = await client.tempChannel.send({
                embeds: [embed],
                components: [buttons]
            });

            let teams = JSON.parse(fs.readFileSync("./teams.json"));
            teams.push({
                creator: client.tempCreator,
                players,
                matchTime,
                messageId: sent.id,
                channelId: sent.channel.id
            });

            fs.writeFileSync("./teams.json", JSON.stringify(teams, null, 2));

            return interaction.reply({ content: "Takım oluşturuldu!", ephemeral: true });
        }

        // ---------------------------
        // TAKIM DÜZENLE
        // ---------------------------
        if (interaction.customId === "editTeamModal") {

            let teams = JSON.parse(fs.readFileSync("./teams.json"));
            const team = teams.find(t => t.messageId === client.lastEditMessageId);

            if (!team) {
                return interaction.reply({ content: "Takım bulunamadı!", ephemeral: true });
            }

            const playersRaw = interaction.fields.getTextInputValue("players");
            const matchTime = interaction.fields.getTextInputValue("matchtime");

            const newPlayers = playersRaw
                .split("\n")
                .map(p => p.trim())
                .filter(p => p.length > 0)
                .map(p => /^\d+$/.test(p) ? `<@${p}>` : p);

            team.players = newPlayers;
            team.matchTime = matchTime;

            fs.writeFileSync("./teams.json", JSON.stringify(teams, null, 2));

            const channel = await client.channels.fetch(team.channelId);
            const msg = await channel.messages.fetch(team.messageId);

            const newEmbed = new EmbedBuilder()
                .setTitle("📌 Oyuncu Listesi (Güncellendi)")
                .setColor("Yellow")
                .addFields(
                    { name: "Kurucu", value: `<@${team.creator}>`, inline: false },
                    { name: "Oyuncular", value: newPlayers.map(p => `• ${p}`).join("\n") },
                    { name: "Maç Zamanı", value: matchTime }
                );

            await msg.edit({ embeds: [newEmbed], components: msg.components });

            return interaction.reply({ content: "Takım güncellendi!", ephemeral: true });
        }
    }

    // --------------------------------------------------------
    // BUTONLAR
    // --------------------------------------------------------
    if (interaction.isButton()) {

        let teams = JSON.parse(fs.readFileSync("./teams.json"));
        const team = teams.find(t => t.messageId === interaction.message.id);

        if (!team) {
            return interaction.reply({ content: "Takım bulunamadı!", ephemeral: true });
        }

        // ---------------------------
        // GELEMEYECEĞİM
        // ---------------------------
        if (interaction.customId === "cant") {

            const creator = await client.users.fetch(team.creator);

            creator.send(`❗ <@${interaction.user.id}> maça **gelemeyeceğini** söyledi.`);

            return interaction.reply({ content: "Kurucuya bildirildi!", ephemeral: true });
        }

        // ---------------------------
        // DÜZENLE
        // ---------------------------
        if (interaction.customId === "edit") {

            if (interaction.user.id !== team.creator) {
                return interaction.reply({ content: "Bu takımı sadece kurucusu düzenleyebilir.", ephemeral: true });
            }

            client.lastEditMessageId = interaction.message.id;

            const modal = new ModalBuilder()
                .setCustomId("editTeamModal")
                .setTitle("Takımı Düzenle");

            const playersInput = new TextInputBuilder()
                .setCustomId("players")
                .setLabel("Oyuncular")
                .setStyle(TextInputStyle.Paragraph)
                .setValue(team.players.map(p => p.replace(/[<@>]/g, "")).join("\n"));

            const matchInput = new TextInputBuilder()
                .setCustomId("matchtime")
                .setLabel("Maç Zamanı")
                .setStyle(TextInputStyle.Short)
                .setValue(team.matchTime);

            modal.addComponents(
                new ActionRowBuilder().addComponents(playersInput),
                new ActionRowBuilder().addComponents(matchInput)
            );

            return interaction.showModal(modal);
        }
    }
});

client.login(process.env.BOT_TOKEN);
