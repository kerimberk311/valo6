import { REST, Routes, SlashCommandBuilder, ChannelType } from 'discord.js';
import 'dotenv/config';

const commands = [
    new SlashCommandBuilder()
        .setName('team')
        .setDescription('Takım işlemleri')
        .addSubcommand(sub =>
            sub
                .setName('create')
                .setDescription('Oyuncu listesi oluştur')
                .addChannelOption(opt =>
                    opt
                        .setName('channel')
                        .setDescription('Mesajın gönderileceği kanal')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(true)
                )
        )
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

(async () => {
    try {
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );
        console.log("Komutlar yüklendi!");
    } catch (err) {
        console.error(err);
    }
})();
