import { Injectable } from "@nestjs/common";
import { InteractionContextType, PermissionFlagsBits, type Interaction } from "discord.js";
import { Context, Options, SlashCommand, Subcommand, type SlashCommandContext } from "necord";

import type { Outfit } from "#wwm/proxy/wwm-api.js";
import { WwmService } from "#wwm/wwm.service.ts";

import { SnoopDto } from "./dto/snoop.dto";

const listFormat = new Intl.ListFormat(undefined, { style: "long", type: "conjunction" });

@SlashCommand({
  name: "snoop",
  description: "Peek on in-game data",
  contexts: [InteractionContextType.Guild],
  defaultMemberPermissions: [PermissionFlagsBits.Administrator],
})
@Injectable()
export class SnoopCommands {
  constructor(private readonly wwm: WwmService) {}

  async #getPlayer(interaction: Interaction, ...params: Parameters<WwmService["fetchPlayer"]>) {
    try {
      const player = await this.wwm.fetchPlayer(...params);
      if (player) return player;

      if (interaction.isRepliable()) {
        await interaction.reply({
          flags: ["Ephemeral"],
          content: "Player not found.",
        });
      }
      throw new Error("Not found");
    } catch (err) {
      if (interaction.isRepliable()) {
        await interaction.reply({
          flags: ["Ephemeral"],
          content: "An error has happened, try again later.",
        });
      }
      throw err;
    }
  }

  @Subcommand({
    name: "scenario",
    description: "Snoop on scenario of someone.",
  })
  public async scenario(
    @Context() [interaction]: SlashCommandContext,
    @Options() { of }: SnoopDto,
  ) {
    const player = await this.#getPlayer(interaction, of, ["appearance", "scene"]);

    return interaction.reply({
      content:
        `Scenarios of ${player.name}\n` +
        player
          .scene!.scenes.map(
            (s, i) =>
              `${i + 1}. *${s.background?.name ?? "unknown"}* background with ${outfit(s.outfit)}\n` +
                s.players
                  ?.map((p) => `  - **${p.name || "*unknown*"}** with ${outfit(p.outfit)}`)
                  .join("\n") || "",
          )
          .join("\n"),
    });
  }
}

function outfit(o?: Outfit) {
  const pieces = o?.pieces.filter((v) => v.name);
  if (!pieces?.length) return "*??*";

  const deduped = Array.from(new Set(pieces), (p) => `*${p.name}*`);
  return listFormat.format(deduped);
}
