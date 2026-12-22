import { Inject } from "@nestjs/common";

import { ProfileRenderService } from "#profile/render.service.ts";

import { BaseNotificationsNotifier, type ForeachGuild, type WwmEvent } from "./base";

export class PlayerAppearedNotifier extends BaseNotificationsNotifier<"player_appeared"> {
  @Inject()
  private readonly profiles: ProfileRenderService;

  public override getKind(): "player_appeared" {
    return "player_appeared";
  }

  protected override async onEvent(
    event: WwmEvent<"player_appeared">,
    foreachGuild: ForeachGuild,
  ): Promise<void> {
    if (!event.name || event.initial) return;

    const embed = this.profiles.embedProfile(event.player || event).setColor("Purple");

    await foreachGuild(async (guild) => {
      await guild.channel.send({
        content:
          `## A player appeared in our guild base\n` + (guild.pingRole ? guild.pingRole : ""),
        embeds: [embed],
      });
    });
  }
}
