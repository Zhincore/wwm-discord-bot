import { Module } from '@nestjs/common';

import { GameDataModule } from '#game-data/game-data.module.ts';
import { WwmModule } from '#wwm/wwm.module.ts';

import { ProfileCommands } from './profile.commands';
import { ProfileService } from './profile.service';
import { ProfileRenderService } from './render.service';

@Module({
  providers: [ProfileService, ProfileCommands, ProfileRenderService],
  imports: [WwmModule, GameDataModule],
  exports: [ProfileService, ProfileRenderService],
})
export class ProfileModule {}
