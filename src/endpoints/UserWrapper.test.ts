import {recordingClient} from '../testing/recording-adapter';
import type {MeResponse, User} from './UserWrapper';

const USER = {userId: 'u1', name: 'Zezima'} as User;
const ME: MeResponse = {data: USER};

describe('Users.updateMe', () => {
  it('patches users/me with only the fields passed', async () => {
    const {api, requests} = recordingClient(ME);

    const body = await api.Users.updateMe({rsn: null});

    expect(requests[0].method).toBe('patch');
    expect(requests[0].url).toBe('users/me');
    expect(JSON.parse(requests[0].data)).toEqual({rsn: null});
    expect(body).toEqual(ME);
  });

  it('rejects a Guest with the backend’s 403', async () => {
    const message = 'Guests cannot change their account settings.';
    const {api} = recordingClient({message, status_code: 403}, 403);

    await expect(api.Users.updateMe({timezone: 'UTC'})).rejects.toMatchObject({
      response: {status: 403, data: {message}},
    });
  });

  it('rejects a taken display_name with its 422 errors', async () => {
    const errors = {display_name: ['That name is taken.']};
    const {api} = recordingClient({message: 'Invalid', errors}, 422);

    await expect(
      api.Users.updateMe({display_name: 'Zezima'}),
    ).rejects.toMatchObject({response: {status: 422, data: {errors}}});
  });
});

describe('Users.uploadAvatar', () => {
  const CROP = {x: 10, y: 20, width: 200, height: 200, rotate: 90};
  const WITH_URL: MeResponse = {
    data: USER,
    meta: {avatarUrl: 'https://cdn.example/zezima.jpg'},
  };

  it('posts the file and crop as multipart to users/me/avatar', async () => {
    const {api, requests} = recordingClient(WITH_URL);
    const file = new Blob(['jpeg'], {type: 'image/jpeg'});

    const body = await api.Users.uploadAvatar(file, CROP);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('users/me/avatar');
    const form = requests[0].data as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(await (form.get('avatar_file') as Blob).text()).toBe('jpeg');
    expect(JSON.parse(form.get('avatar_data') as string)).toEqual(CROP);
    expect(body).toEqual(WITH_URL);
  });

  it('sends only the five crop keys', async () => {
    const {api, requests} = recordingClient(WITH_URL);
    const cropperState = {...CROP, scaleX: 1, scaleY: 1};

    await api.Users.uploadAvatar(new Blob(['jpeg']), cropperState);

    const form = requests[0].data as FormData;
    expect(JSON.parse(form.get('avatar_data') as string)).toEqual(CROP);
  });

  it('passes a React Native file part to FormData as is', async () => {
    // Node's FormData stringifies objects; RN's sends {uri, name, type} as file
    const append = jest.spyOn(FormData.prototype, 'append');
    const {api} = recordingClient(WITH_URL);
    const file = {
      uri: 'file:///avatar.jpg',
      name: 'avatar.jpg',
      type: 'image/jpeg',
    };

    await api.Users.uploadAvatar(file, CROP);

    expect(append).toHaveBeenCalledWith('avatar_file', file);
    append.mockRestore();
  });

  it('rejects a failed crop with the backend’s 400', async () => {
    const message = 'The picture could not be cropped.';
    const {api} = recordingClient({message, status_code: 400}, 400);

    await expect(
      api.Users.uploadAvatar(new Blob(['jpeg']), CROP),
    ).rejects.toMatchObject({response: {status: 400, data: {message}}});
  });
});

describe('Users.saveConsent', () => {
  it('posts terms and receive_email to users/me/consent', async () => {
    const {api, requests} = recordingClient(ME);

    const body = await api.Users.saveConsent({
      terms: true,
      receive_email: false,
    });

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('users/me/consent');
    expect(JSON.parse(requests[0].data)).toEqual({
      terms: true,
      receive_email: false,
    });
    expect(body).toEqual(ME);
  });
});
