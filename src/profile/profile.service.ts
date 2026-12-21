import { Injectable } from '@nestjs/common';
import type { Snowflake } from 'discord.js';
import { eq, sql } from 'drizzle-orm';

import { DatabaseService } from '#common/database/database.service.ts';
import { WwmService } from '#wwm/wwm.service.ts';

import { profiles } from './profile.schema';

@Injectable()
export class ProfileService {
  #getProfile;
  #setProfile;
  #deleteProfile;

  constructor(
    private readonly wwm: WwmService,
    db: DatabaseService,
  ) {
    const userId = sql.placeholder('userId');
    const gameUid = sql.placeholder('gameUid');

    this.#getProfile = db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .prepare();

    this.#setProfile = db
      .insert(profiles)
      .values({
        userId,
        gameUid,
      })
      .onConflictDoUpdate({ target: profiles.userId, set: { gameUid } })
      .prepare();

    this.#deleteProfile = db
      .delete(profiles)
      .where(eq(profiles.userId, userId))
      .prepare();
  }

  probeProfile(gameUid: string) {
    return this.wwm.fetchPlayer(gameUid, ['guild']);
  }

  getProfile(userId: Snowflake) {
    return this.#getProfile.get({ userId });
  }

  async setProfile(userId: Snowflake, gameUid: string) {
    const profile = await this.probeProfile(gameUid);
    if (!profile?.uid) throw new Error('Profile not found');

    return !!this.#setProfile.run({ userId, gameUid: profile.uid })
      .lastInsertRowid;
  }

  deleteProfile(userId: Snowflake) {
    return !!this.#deleteProfile.run({ userId }).changes;
  }
}
