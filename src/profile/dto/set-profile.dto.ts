import { StringOption } from 'necord';

export class SetProfileDto {
  @StringOption({
    name: 'uid',
    description: 'Your in-game character UID',
    required: true,
  })
  public uid: string;
}
