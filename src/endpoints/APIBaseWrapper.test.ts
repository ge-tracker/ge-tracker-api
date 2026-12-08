import {recordingAdapter} from '../testing/recording-adapter';
import {createAxios} from '../index';
import APIBaseWrapper from './APIBaseWrapper';

// Exposes the protected helpers a downstream wrapper (eg @getracker/core) builds on
class Probe extends APIBaseWrapper {
  put(path: string, params?: object) {
    return this._wrapPut(path, params);
  }

  delete(path: string, params?: object) {
    return this._wrapDelete(path, params);
  }
}

function probe(body: unknown = {data: {ok: true}}) {
  const {adapter, requests} = recordingAdapter(body);
  return {probe: new Probe(createAxios('key', {adapter})), requests};
}

afterEach(() => {
  APIBaseWrapper.onRequestCb = null;
});

describe('APIBaseWrapper._wrapPut', () => {
  it('sends a PUT with the body and returns the raw body', async () => {
    const {probe: p, requests} = probe();

    const body = await p.put('users/me/password', {password: 'hunter2'});

    expect(requests[0].method).toBe('put');
    expect(requests[0].url).toBe('users/me/password');
    expect(JSON.parse(requests[0].data)).toEqual({password: 'hunter2'});
    expect(body).toEqual({data: {ok: true}});
  });

  it('reports the request to onRequest', async () => {
    const onRequest = jest.fn();
    APIBaseWrapper.onRequestCb = onRequest;
    const {probe: p} = probe();

    await p.put('users/me/email', {email: 'a@b.c'});

    expect(onRequest).toHaveBeenCalledWith('PUT', 'users/me/email', {
      email: 'a@b.c',
    });
  });
});

describe('APIBaseWrapper._wrapDelete', () => {
  it('sends a body when given one', async () => {
    const onRequest = jest.fn();
    APIBaseWrapper.onRequestCb = onRequest;
    const {probe: p, requests} = probe();

    await p.delete('users/me/2fa', {current_password: 'hunter2'});

    expect(requests[0].method).toBe('delete');
    expect(JSON.parse(requests[0].data)).toEqual({current_password: 'hunter2'});
    expect(onRequest).toHaveBeenCalledWith('DELETE', 'users/me/2fa', {
      current_password: 'hunter2',
    });
  });

  it('sends no body when given none', async () => {
    const onRequest = jest.fn();
    APIBaseWrapper.onRequestCb = onRequest;
    const {probe: p, requests} = probe();

    await p.delete('tags/1');

    expect(requests[0].method).toBe('delete');
    expect(requests[0].data).toBeUndefined();
    expect(onRequest).toHaveBeenCalledWith('DELETE', 'tags/1', {});
  });
});
