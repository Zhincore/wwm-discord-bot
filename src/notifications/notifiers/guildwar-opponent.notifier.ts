import { Inject } from "@nestjs/common";
import { EmbedBuilder } from "discord.js";

import { WwmService } from "#wwm/wwm.service.ts";

import { BaseNotificationsNotifier, type ForeachGuild, type WwmEvent } from "./base";

const MIN_ACTIVE_POINTS = 3000;

export class GuildwarOpponentNotifier extends BaseNotificationsNotifier<"guildwar_opponent"> {
  @Inject()
  private readonly wwm: WwmService;

  public override getKind(): "guildwar_opponent" {
    return "guildwar_opponent";
  }

  protected override async onEvent(
    event: WwmEvent<"guildwar_opponent">,
    foreachGuild: ForeachGuild,
  ): Promise<void> {
    if (!event.name) return;

    const guild = event.id
      ? await this.wwm.fetchGuildPart("members", String(event.id)).catch(() => undefined)
      : undefined;
    const activeMembers = guild?.club_id
      ? Object.values(guild.members).filter((m) => (m.liveness ?? 0) > MIN_ACTIVE_POINTS)
      : undefined;

    const fields = {
      Level: event.level,
      Rank: event.rank,
      Score: event.score?.toLocaleString(),
      Wins: event.win_count,
      "Active Members": activeMembers?.length.toLocaleString(),
    };

    const embed = new EmbedBuilder()
      .setColor("DarkOrange")
      .setTitle(event.name)
      .setFields(
        ...Object.entries(fields)
          .filter((v) => v[1])
          .map(([name, value]) => ({ name, value: value + "", inline: true }) as const),
      );

    await foreachGuild(async ({ channel, pingRole }) => {
      await channel.send({
        content: `## Opponent for next Guild War League has been selected\n` + (pingRole ?? ""),
        embeds: [embed],
      });
    });
  }
}
