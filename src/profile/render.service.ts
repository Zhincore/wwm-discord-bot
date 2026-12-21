import { Injectable } from '@nestjs/common';
import { EmbedBuilder } from 'discord.js';

import { field, getFlagEmoji } from '#common/utils.ts';
import {
  DEFAULT_AVATAR,
  GameDataService,
} from '#game-data/game-data.service.ts';
import type { PlayerProfile } from '#wwm/proxy/wwm-api.js';
import { mastery } from '#wwm/utils.ts';

const regionName = new Intl.DisplayNames(undefined, {
  type: 'region',
});
const languageName = new Intl.DisplayNames(undefined, {
  type: 'language',
});

type Profile = Partial<PlayerProfile> & { head_image_id?: number };

@Injectable()
export class ProfileRenderService {
  constructor(private readonly gameData: GameDataService) {}

  embedProfile(player: Profile, withGuild = true) {
    const avatar = this.gameData.get(
      'avatar',
      player.avatar_image_id || player.head_image_id || DEFAULT_AVATAR,
    );

    const platform = player.platform?.split('@')[1];

    const fields = [
      field('Mastery', player.mastery, (m) => mastery(m)),
      field(
        'Region',
        player.region,
        (r) => `${getFlagEmoji(r)} ${t(() => regionName.of(r)) || r || '-'}`,
      ),
      field(
        'Language',
        player.language,
        (l) => t(() => languageName.of(l)) || l || '-',
      ),
      field('Platform', platform),
      field('Guild', withGuild && player.guild?.name),
    ].filter((v) => v);

    const embed = new EmbedBuilder()
      .setTitle(`${player.name ?? '*Unnamed???*'} [lvl. ${player.level ?? 0}]`)
      .setFields(fields);
    if (avatar?.pic_url) embed.setThumbnail(avatar.pic_url);

    return embed;
  }
}

function t<T>(f: () => T) {
  try {
    return f();
  } catch (error) {
    console.error(error);
  }
}
