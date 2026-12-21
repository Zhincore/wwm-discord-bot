import { Injectable, Logger } from '@nestjs/common';
import {
  ApplicationCommand,
  ApplicationCommandType,
  Client,
  Guild,
  type ChatInputApplicationCommandData,
  type PresenceStatusData,
} from 'discord.js';

import { WwmService } from '#wwm/wwm.service.ts';

@Injectable()
export class DiscordService {
  #logger = new Logger('Discord.js');

  constructor(
    private readonly client: Client,
    private readonly wwm: WwmService,
  ) {
    const updateStatus = this.updateStatus.bind(this);

    client.on('clientReady', () => {
      updateStatus();
    });

    client.on('error', (error) => {
      this.#logger.error(error);
    });

    this.wwm.onStatusChange(updateStatus);
  }

  public async getOwnCommands(guild: Guild): Promise<ApplicationCommand[]>;
  public async getOwnCommands(
    guild: Guild,
    name: string,
  ): Promise<[ApplicationCommand]>;
  public async getOwnCommands(
    guild: Guild,
    name?: string,
  ): Promise<ApplicationCommand[]> {
    const globalCommands = await this.client.application!.commands.fetch();
    const guildCommands = await guild.commands.fetch();

    const allAvailableCommands = globalCommands
      .concat(guildCommands)
      .values()
      .filter(
        (c) =>
          c.applicationId == this.client.application!.id &&
          c.type == ApplicationCommandType.ChatInput &&
          (!name || c.name == name),
      )
      .toArray();
    return allAvailableCommands;
  }

  private updateStatus() {
    this.client.user?.setPresence({
      status: this.getStatus(),
    });
  }

  private getStatus(): PresenceStatusData {
    const s = this.wwm.status;
    if (!s?.bridge || !s.game_running) return 'dnd';
    if (s.offline) return 'idle';
    return 'online';
  }
}
