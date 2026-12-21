import { escapeMarkdown } from 'discord.js';

import type { GuildLogEntry } from '#wwm/proxy/wwm-api.js';

import { BaseNotificationsNotifier, type GuildSetting } from './base';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Entry text with Markdown escaped and the named players in bold. */
export function formatGuildLogText(
  entry: Pick<GuildLogEntry, 'text' | 'players'>,
): string {
  const text = escapeMarkdown(entry.text);
  const names = [
    ...new Set(
      entry.players.map((p) => p.name).filter((n): n is string => !!n),
    ),
  ]
    .map((n) => escapeMarkdown(n))
    .sort((a, b) => b.length - a.length);
  if (!names.length) return text;
  const pattern = new RegExp(names.map(escapeRegExp).join('|'), 'g');
  return text.replace(pattern, (name) => `**${name}**`);
}

export class GuildLogNotifier extends BaseNotificationsNotifier<'guild_log'> {
  public override getKind(): 'guild_log' {
    return 'guild_log';
  }

  protected override async onEvent(
    event: { ev: 'guild_log' } & GuildLogEntry,
    guilds: GuildSetting[],
  ) {
    const title = event.title.replace(/^\[(.*)\]$/, '$1');
    const content = `-# ${escapeMarkdown(title)} · <t:${event.ts}:t>\n${formatGuildLogText(event)}`;
    for (const { channel } of guilds) {
      await channel.send({ content, allowedMentions: { parse: [] } });
    }
  }
}
