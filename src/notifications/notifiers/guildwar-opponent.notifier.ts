import { Inject } from '@nestjs/common';
import { EmbedBuilder } from 'discord.js';

import { WwmService } from '#wwm/wwm.service.ts';

import {
  BaseNotificationsNotifier,
  type GuildSetting,
  type WwmEvent,
} from './base';

const MIN_ACTIVE_POINTS = 3000;

export class GuildwarOpponentNotifier extends BaseNotificationsNotifier<'guildwar_opponent'> {
  @Inject()
  private readonly wwm: WwmService;

  public override getKind(): 'guildwar_opponent' {
    return 'guildwar_opponent';
  }

  protected override async onEvent(
    event: WwmEvent<'guildwar_opponent'>,
    guilds: GuildSetting[],
  ): Promise<void> {
    if (!event.name) return;

    const guild = await this.wwm.fetchGuildPart('members', event.club_id);
    if (!guild?.club_id) return;

    const activeMembers = Object.values(guild.members).filter(
      (m) => (m.liveness ?? 0) > MIN_ACTIVE_POINTS,
    );

    const fields = {
      Level: event.level,
      Rank: event.rank,
      Score: event.score?.toLocaleString(),
      Wins: event.win_count,
      'Active Members': activeMembers.toLocaleString(),
    };

    const embed = new EmbedBuilder()
      .setColor('DarkOrange')
      .setTitle(event.name)
      .setFields(
        ...Object.entries(fields)
          .filter((v) => v[1])
          .map(
            ([name, value]) =>
              ({ name, value: value + '', inline: true }) as const,
          ),
      );

    for (const guild of guilds) {
      await guild.channel.send({
        content:
          `## Opponent for next Guild War League has been selected\n` +
          (guild.pingRole ? guild.pingRole : ''),
        embeds: [embed],
      });
    }
  }
}
