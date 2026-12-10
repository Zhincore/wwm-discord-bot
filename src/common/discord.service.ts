import { Injectable, Logger } from '@nestjs/common';
import { Client, type PresenceStatusData } from 'discord.js';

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
