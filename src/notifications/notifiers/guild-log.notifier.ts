import type { GuildLogEntry } from '#wwm/proxy/wwm-api.js';

import { BaseNotificationsNotifier, type GuildSetting } from './base';

export class GuildLogNotifier extends BaseNotificationsNotifier<'guild_log'> {
  public override getKind(): 'guild_log' {
    return 'guild_log';
  }

  protected override async onEvent(
    event: { ev: 'guild_log' } & GuildLogEntry,
    guilds: GuildSetting[],
  ) {
    for (const { channel } of guilds) {
      await channel.send(`-# **${event.title}**\n# ${event.text}`);
    }
  }
}
