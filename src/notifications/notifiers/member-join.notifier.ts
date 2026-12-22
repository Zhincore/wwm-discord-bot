import { Inject } from "@nestjs/common";

import { ProfileRenderService } from "#profile/render.service.ts";

import { BaseNotificationsNotifier, type ForeachGuild, type WwmEvent } from "./base";

export class MemberJoinNotifier extends BaseNotificationsNotifier<"guild_member_joined"> {
  @Inject()
  private readonly profiles: ProfileRenderService;

  public override getKind(): "guild_member_joined" {
    return "guild_member_joined";
  }

  protected override async onEvent(
    event: WwmEvent<"guild_member_joined">,
    foreachGuild: ForeachGuild,
  ): Promise<void> {
    if (!event.name) return;

    const embed = this.profiles.embedProfile(event.player || event).setColor("Green");

    await foreachGuild(async (guild) => {
      await guild.channel.send({
        content: `## New member has joined the guild!\n` + (guild.pingRole ? guild.pingRole : ""),
        embeds: [embed],
      });
    });
  }
}
