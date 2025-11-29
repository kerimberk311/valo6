import { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('team')
  .setDescription('Takım işlemleri')
  .addSubcommand(sub => sub.setName('create')
    .setDescription('Takım oluştur ve duyur')
    .addChannelOption(c => c.setName('channel').setDescription('Duyuru yapılacak kanal').setRequired(true))
    .addStringOption(s => s.setName('team_name').setDescription('Takım adı').setRequired(true))
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'create') {
    const channel = interaction.options.getChannel('channel');
    const teamName = interaction.options.getString('team_name');

    if (!channel || !channel.isTextBased()) {
      return interaction.reply({ content: 'Lütfen geçerli bir metin kanal seç.', ephemeral: true });
    }

    // Save channel in bot cache and show modal to enter players & datetime
    interaction.client.setModalChannel(interaction.user.id, channel.id);

    const modal = new ModalBuilder().setCustomId('create_team_modal').setTitle('Takım Oluştur: ' + teamName);

    const playersInput = new TextInputBuilder()
      .setCustomId('players')
      .setLabel('Oyuncular (etiketleyerek veya isim) - her satıra bir oyuncu')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    const dateInput = new TextInputBuilder()
      .setCustomId('date_time')
      .setLabel('Maç Tarihi ve Saati (örn. 2025-12-01 20:00)')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(playersInput),
      new ActionRowBuilder().addComponents(dateInput)
    );

    // show modal and defer reply to avoid timeout
    await interaction.showModal(modal);
    await interaction.deferReply({ ephemeral: true });
    await interaction.followUp({ content: 'Takım bilgilerini modal üzerinden gönder.', ephemeral: true });
  }
}
