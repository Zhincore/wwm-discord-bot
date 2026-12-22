import { StringOption } from "necord";

import { arrayToChoices } from "#common/utils/index.ts";

import { NotificationKind } from "../notifiers";

export class DisableNotificationsDto {
  @StringOption({
    name: "kind",
    description: "What kind of event to disable",
    choices: arrayToChoices(NotificationKind),
    required: true,
  })
  kind: NotificationKind;
}
