import { Module } from "@nestjs/common";

import { WwmModule } from "#wwm/wwm.module.ts";

import { SnoopCommands } from "./snoop.commands";

@Module({
  providers: [SnoopCommands],
  imports: [WwmModule],
})
export class SnoopModule {}
