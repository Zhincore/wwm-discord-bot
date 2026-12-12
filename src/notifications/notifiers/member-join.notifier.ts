import { Inject } from '@nestjs/common';
import { EmbedBuilder } from 'discord.js';

import {
  DEFAULT_AVATAR,
  GameDataService,
} from '#game-data/game-data.service.ts';
import { mastery } from '#wwm/utils.ts';

import {
  BaseNotificationsNotifier,
  type GuildSetting,
  type WwmEvent,
} from './base';

const regionName = new Intl.DisplayNames(undefined, {
  type: 'region',
});
const languageName = new Intl.DisplayNames(undefined, {
  type: 'language',
});

export class MemberJoinNotifier extends BaseNotificationsNotifier<'guild_member_joined'> {
  @Inject()
  private readonly gameData: GameDataService;

  public override getKind(): 'guild_member_joined' {
    return 'guild_member_joined';
  }

  protected override async onEvent(
    event: WwmEvent<'guild_member_joined'>,
    guilds: GuildSetting[],
  ): Promise<void> {
    if (!event.name) return;

    const avatar = this.gameData.get(
      'avatar',
      event.head_image_id || DEFAULT_AVATAR,
    );

    const fields = [
      field('Level', event.level, (l) => `${l}`),
      field('Mastery', event.player?.mastery, (m) => mastery(m)),
      field(
        'Region',
        event.player?.region,
        (r) => `${getFlagEmoji(r)} ${t(() => regionName.of(r)) || r || '-'}`,
      ),
      field(
        'Language',
        event.player?.language,
        (l) => t(() => languageName.of(l)) || l || '-',
      ),
    ].filter((v) => v);

    const embed = new EmbedBuilder()
      .setColor('Green')
      .setTitle(event.name)
      .setFields(fields);
    if (avatar?.pic_url) embed.setThumbnail(avatar.pic_url);

    for (const guild of guilds) {
      await guild.channel.send({
        content:
          `## New member has joined the guild!\n` +
          (guild.pingRole ? guild.pingRole : ''),
        embeds: [embed],
      });
    }
  }
}

const field = <T>(name: string, v: T | undefined | null, f: (v: T) => string) =>
  v ? { name, value: f(v), inline: true } : undefined;

function getFlagEmoji(countryCode: string) {
  if (!/^[a-zA-Z]{2}$/.test(countryCode)) return '';

  const codePoints = [...countryCode.toUpperCase()].map(
    (char) => 0x1f1e6 + char.charCodeAt(0) - 65, // 0x1F1E6 is '🇦' (127462), 'A' is 65
  );

  return String.fromCodePoint(...codePoints);
}

function t<T>(f: () => T) {
  try {
    return f();
  } catch (error) {
    console.error(error);
  }
}
