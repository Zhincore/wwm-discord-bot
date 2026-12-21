import { Injectable } from '@nestjs/common';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  CommandInteraction,
  InteractionContextType,
  TextDisplayBuilder,
} from 'discord.js';
import {
  Button,
  ComponentParam,
  Context,
  Options,
  SlashCommand,
  Subcommand,
  UserCommand,
  type ButtonContext,
  type SlashCommandContext,
  type UserCommandContext,
} from 'necord';

import { DiscordService } from '#common/discord.service.ts';

import { SetProfileDto } from './dto/set-profile.dto';
import { ViewProfileDto } from './dto/view-profile.dto';
import { ProfileService } from './profile.service';
import { ProfileRenderService } from './render.service';

const PROFILE_LINK = 'profile link';

@SlashCommand({
  name: 'profile',
  description: 'Link or view your in-game profile.',
  contexts: [InteractionContextType.Guild],
})
@Injectable()
export class ProfileCommands {
  constructor(
    private readonly service: ProfileService,
    private readonly render: ProfileRenderService,
    private readonly bot: DiscordService,
  ) {}

  @UserCommand({
    name: 'View in-game profile',
  })
  public async viewUser(@Context() [interaction]: UserCommandContext) {
    const uid = this.service.getProfile(interaction.targetUser.id)?.gameUid;
    if (!uid) {
      return interaction.reply({
        flags: ['Ephemeral'],
        content: `This user doesn't have a character linked.`,
      });
    }

    return this.renderProfile(interaction, uid);
  }

  @Subcommand({
    name: 'view',
    description: 'View a game profile',
  })
  public async view(
    @Context() [interaction]: SlashCommandContext,
    @Options() { uid, asPublic }: ViewProfileDto,
  ) {
    uid ??= this.service.getProfile(interaction.user.id)?.gameUid;
    if (!uid) {
      const [command] = await this.bot.getOwnCommands(
        interaction.guild!,
        'profile',
      );

      return interaction.reply({
        flags: ['Ephemeral'],
        content: `You don't have a character linked! Use </${PROFILE_LINK}:${command.id}> to link it`,
      });
    }

    return this.renderProfile(interaction, uid, asPublic);
  }

  private async renderProfile(
    interaction: CommandInteraction,
    uid: string,
    asPublic = false,
  ) {
    const player = await this.service.probeProfile(uid);
    if (!player) {
      return interaction.reply({
        flags: ['Ephemeral'],
        content: 'Player with given UID was not found.',
      });
    }

    return interaction.reply({
      flags: asPublic ? [] : ['Ephemeral'],
      embeds: [this.render.embedProfile(player)],
    });
  }

  @Subcommand({
    name: 'link',
    description: 'Link your UID as your main character.',
  })
  public async link(
    @Context() [interaction]: SlashCommandContext,
    @Options() { uid }: SetProfileDto,
  ) {
    const player = await this.service.probeProfile(uid);

    if (!player?.name) {
      return interaction.reply({
        flags: ['Ephemeral'],
        content: 'Player with the given UID not found, please, try again.',
      });
    }

    return interaction.reply({
      flags: ['IsComponentsV2', 'Ephemeral'],
      components: [
        new TextDisplayBuilder().setContent(
          `You are about to link the character **${player.name}** [Level ${player.level}] to your profile.\n` +
            'Is this your character?',
        ),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('profile/link/' + uid)
            .setLabel('Yes, link me')
            .setStyle(ButtonStyle.Primary),
        ),
      ],
    });
  }

  @Subcommand({
    name: 'unlink',
    description: 'Unlink UID from your profile.',
  })
  public async unlink(@Context() [interaction]: SlashCommandContext) {
    const existed = this.service.deleteProfile(interaction.user.id);
    return interaction.reply({
      flags: ['Ephemeral'],
      content: existed
        ? 'Successfully unlinked.'
        : 'You had no character linked.',
    });
  }

  @Button('profile/link/:id')
  public async linkConfirm(
    @Context() [interaction]: ButtonContext,
    @ComponentParam('id') gameUid: string,
  ) {
    const isNew = await this.service.setProfile(interaction.user.id, gameUid);

    return interaction.update({
      flags: ['IsComponentsV2'],
      components: [
        new TextDisplayBuilder().setContent(
          isNew
            ? 'Character successfully linked.'
            : 'Character link successfully updated.',
        ),
      ],
    });
  }
}
