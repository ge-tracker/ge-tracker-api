import APIBaseWrapper from './APIBaseWrapper';

export type UserPremium = {
  premium: boolean;
  trial: boolean;
  view: boolean;
};

export type UserPermissions = {
  moderator: boolean;
  staff: boolean;
  admin: boolean;
  disabled: boolean;
  temp?: boolean;
};

export type UserClass =
  | 'admin'
  | 'staff'
  | 'moderator'
  | 'high-roller'
  | 'youtube'
  | 'twitch'
  | 'affiliate'
  | 'discord'
  | 'premium'
  | 'standard'
  | 'trial'
  | string;

export type User = {
  userId: string;
  name: string;
  email: string;
  totalProfit: number;
  registeredOn: Date | string;
  trialEndsOn: Date | string | null;
  emailVerified: boolean;
  profilePic: string;
  slug: string;
  apiKey: string;
  url: string;
  class: UserClass;
  premium: UserPremium;
  permissions: UserPermissions;
  avatars: Array<string>;
};

/** The `users/me` body an account write returns; `meta` from `uploadAvatar` */
export type MeResponse = {
  data: User;
  meta?: {avatarUrl: string};
};

/** A field left out keeps its value */
export type UpdateMeRequest = Partial<{
  display_name: string;
  rsn: string | null;
  timezone: string;
  f2p_only: boolean;
  receive_email: boolean;
}>;

/** `terms` must be true; the backend refuses an unaccepted consent (422) */
export type SaveConsentRequest = {
  terms: boolean;
  receive_email: boolean;
};

/** Pixels; the backend refuses any other key (422) */
export type AvatarCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
};

/** A React Native `FormData` file part */
export type ReactNativeFile = {
  uri: string;
  name: string;
  type: string;
};

export default class UserWrapper extends APIBaseWrapper {
  getById(userId: string): Promise<Array<User>> {
    return this._wrapGet(`users/${userId}`);
  }

  search(query: string): Promise<Array<User>> {
    return this._wrapPost(`users/search`, {
      query,
    });
  }

  getAuthenticateUser(): Promise<User> {
    return this._wrapGet('users/me');
  }

  /** Needs `account:write`; a taken `display_name` is a 422, nothing saved */
  updateMe(changes: UpdateMeRequest): Promise<MeResponse> {
    return this._wrapPatch('users/me', changes);
  }

  /** Needs `account:write`; unlike the web form, `receive_email` is required */
  saveConsent(consent: SaveConsentRequest): Promise<MeResponse> {
    return this._wrapPost('users/me/consent', consent);
  }

  /** Needs `account:write`; a crop the backend can't apply is a 400 */
  uploadAvatar(
    file: Blob | ReactNativeFile,
    crop: AvatarCrop,
  ): Promise<MeResponse> {
    const {x, y, width, height, rotate} = crop;
    const form = new FormData();
    // RN's FormData takes a {uri, name, type} part where the DOM type says Blob
    form.append('avatar_file', file as Blob);
    form.append('avatar_data', JSON.stringify({x, y, width, height, rotate}));

    return this._wrapPost('users/me/avatar', form);
  }
}
