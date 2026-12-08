import {recordingAdapter} from '../testing/recording-adapter';
import {createAxios} from '../index';
import APIBaseWrapper from './APIBaseWrapper';

// Exposes the helpers a downstream wrapper (eg @getracker/core) builds on
class Probe extends APIBaseWrapper {
  put(path: string, params?: object) {
    return this._wrapPut(path, params);
  }

  delete(path: string, params?: object) {
    return this._wrapDelete(path, params);
  }
}

const onRequest = jest.fn();

function setup(body: unknown = {data: {ok: true}}) {
  const {adapter, requests} = recordingAdapter(body);
  return {wrapper: new Probe(createAxios('key', {adapter})), requests};
}

beforeEach(() => {
  onRequest.mockReset();
  APIBaseWrapper.onRequestCb = onRequest;
});

afterEach(() => {
  APIBaseWrapper.onRequestCb = null;
});

describe('APIBaseWrapper._wrapPut', () => {
  it('sends a PUT with the body and returns the raw body', async () => {
    const {wrapper, requests} = setup();

    const body = await wrapper.put('users/me/password', {password: 'hunter2'});

    expect(requests[0].method).toBe('put');
    expect(requests[0].url).toBe('users/me/password');
    expect(JSON.parse(requests[0].data)).toEqual({password: 'hunter2'});
    expect(body).toEqual({data: {ok: true}});
  });

  it('reports the request to onRequest', async () => {
    const {wrapper} = setup();

    await wrapper.put('users/me/email', {email: 'a@b.c'});

    expect(onRequest).toHaveBeenCalledWith('PUT', 'users/me/email', {
      email: 'a@b.c',
    });
  });
});

describe('APIBaseWrapper._wrapDelete', () => {
  it('sends a body when given one', async () => {
    const {wrapper, requests} = setup();

    await wrapper.delete('users/me/2fa', {current_password: 'hunter2'});

    expect(requests[0].method).toBe('delete');
    expect(JSON.parse(requests[0].data)).toEqual({current_password: 'hunter2'});
    expect(onRequest).toHaveBeenCalledWith('DELETE', 'users/me/2fa', {
      current_password: 'hunter2',
    });
  });

  it('sends no body when given none', async () => {
    const {wrapper, requests} = setup();

    await wrapper.delete('tags/1');

    expect(requests[0].method).toBe('delete');
    expect(requests[0].data).toBeUndefined();
    expect(onRequest).toHaveBeenCalledWith('DELETE', 'tags/1', {});
  });
});
