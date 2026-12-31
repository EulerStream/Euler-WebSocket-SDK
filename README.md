# EulerStream WebSocket SDK

TypeScript SDK for the [Euler Stream](https://www.eulerstream.com?utm_source=eulerstream_euler_websocket_sdk&utm_medium=referral&utm_campaign=readme_text) TikTok LIVE WebSocket service. Build URLs, decode protobuf frames, and consume strongly-typed Webcast events from any JavaScript runtime.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white&style=flat-square)](https://www.linkedin.com/in/isaackogan/)
[![Patrons](https://www.eulerstream.com/api/pips/patrons?v=002)](https://www.eulerstream.com/?utm_source=eulerstream_euler_websocket_sdk&utm_medium=referral&utm_campaign=readme_badge)
![Connections](https://tiktok.eulerstream.com/analytics/pips)
![Stars](https://img.shields.io/github/stars/EulerStream/Euler-WebSocket-SDK?style=flat&color=0274b5&alt=1)
![Issues](https://img.shields.io/github/issues/EulerStream/Euler-WebSocket-SDK)

## Enterprise Solutions

<table>
<tr>
    <td><br/><img width="180px" style="border-radius: 10px" src="https://raw.githubusercontent.com/isaackogan/TikTokLive/master/.github/SquareLogo.png"><br/><br/></td>
    <td>
        <a href="https://www.eulerstream.com?utm_source=eulerstream_euler_websocket_sdk&utm_medium=referral&utm_campaign=readme_text">
            <strong>Euler Stream</strong> is a paid TikTok LIVE service providing managed TikTok LIVE WebSocket connections, increased access, TikTok LIVE alerts, JWT authentication and more.
        </a>
    </td>
</tr>
</table>

## Community

Join the [EulerStream discord](https://www.eulerstream.com/discord) for questions, concerns, or just a good chat.

## Installation

```bash
npm install @eulerstream/euler-websocket-sdk
# or
pnpm add @eulerstream/euler-websocket-sdk
```

## Supported Runtimes

The package ships dual builds via the `exports` map in `package.json`. Your bundler / runtime picks the right one automatically — no configuration needed.

| Runtime              | Entry resolved                | Notes                                                                   |
| -------------------- | ----------------------------- | ----------------------------------------------------------------------- |
| **Node.js** (≥ 18)   | `dist/node/*.js`              | Reads `EULER_WS_URL` from `process.env` to override the default host.   |
| **Browser**          | `dist/web/*.js`               | No `process` access; defaults to `wss://ws.eulerstream.com`.            |
| **Bundlers** (Vite, webpack, esbuild, Rollup, Next.js, etc.) | resolved via the `browser` / `import` conditions | ESM-only, tree-shakeable.                                              |

All builds are ESM. There is no CommonJS build — consume from `import` syntax or via a bundler that handles ESM.

## Protobuf Schema Versions

TikTok's Webcast protobuf schemas are re-exported from [`tiktok-live-proto`](https://www.npmjs.com/package/tiktok-live-proto). Two schema versions ship side-by-side and you can pick which one the SDK decodes with at runtime:

| Version | Subpath import                                     | When to use                                                                                  |
| ------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **v2**  | `@eulerstream/euler-websocket-sdk/v2` *(default)*  | Current schema. Recommended for all new integrations.                                        |
| **v1**  | `@eulerstream/euler-websocket-sdk/v1`              | Legacy schema for older consumers that haven't migrated yet.                                 |

Select the schema at connect time via the `schemaVersion` feature flag (defaults to `v2`):

```ts
import { createWebSocketUrl, SchemaVersion } from '@eulerstream/euler-websocket-sdk';

const url = createWebSocketUrl({
  uniqueId: '@someuser',
  features: { schemaVersion: SchemaVersion.v2 },
});
```

Import message types directly from a versioned subpath when you need them:

```ts
import type { WebcastChatMessage, WebcastGiftMessage } from '@eulerstream/euler-websocket-sdk/v2';
```

The top-level entry re-exports the v2 schema for convenience, so `import { WebcastChatMessage } from '@eulerstream/euler-websocket-sdk'` also works.

## Quick Start

```ts
import { createWebSocketUrl } from '@eulerstream/euler-websocket-sdk';
import { ClientCloseCode } from '@eulerstream/euler-websocket-sdk/client/schemas';

const url = createWebSocketUrl({
  uniqueId: '@someuser',
  jwtKey: process.env.EULER_JWT,
  features: {
    bundleEvents: true,
    syntheticPresence: true,
  },
});

const ws = new WebSocket(url);
ws.addEventListener('close', (e) => {
  if (e.code === ClientCloseCode.CLIENT_CLOSE_CODE_NOT_LIVE) console.log('streamer is offline');
});
```

### Logging in to TikTok

To read a room as a logged-in TikTok user, pass one of these beside your `apiKey`:

- `oAuthToken`: an access token of your [TikTok OAuth app](https://www.eulerstream.com/docs/oauth?utm_source=eulerstream_euler_websocket_sdk&utm_medium=referral&utm_campaign=readme_text), granted `webcast:fetch`. It lasts an hour, so pass a current one each time you connect. A connection that is already open stays logged in.
- `sessionId` and `ttTargetIdc`: the TikTok session's own cookies.

With a `jwtKey`, put the login in the JWT when you create it (`websockets.config.oauthToken`, or `sessionId` and `ttTargetIdc`).

## Ready-made Client

`createWebSocketUrl` leaves the socket to you. `@eulerstream/euler-websocket-sdk/client` opens it, unwraps bundles and emits every event under its type:

```ts
import { createWebSocketClient } from '@eulerstream/euler-websocket-sdk/client';

const client = createWebSocketClient({ uniqueId: '@someuser', apiKey: process.env.EULER_API_KEY });

client.on('WebcastChatMessage', (message) => console.log(message.comment));
client.on('close', (code, reason) => console.log(code, reason));
client.on('error', (error) => console.error(error));

await client.connect();
```

It takes the same options as `createWebSocketUrl`, and `features.schemaVersion` picks the types of the events. There is no automatic reconnect.

With `features.rawMessages` on, TikTok's messages arrive undecoded through `raw`, one push frame at a time, and no `Webcast…` event fires. The server's own events, such as `roomInfo` and `tiktok.connect`, still arrive as usual.

Node.js versions before 22 have no global `WebSocket`; pass one, e.g. from the `ws` package: `createWebSocketClient(options, { WebSocket })`.

## What You Get

1. `createWebSocketUrl(options)` — builds a fully-qualified WS URL with feature flags flattened into query params.
2. Strongly-typed Webcast message interfaces (v1 and v2) re-exported from `tiktok-live-proto`.
3. `DecodedData` and `ClientMessageBundle` — the types of the JSON frames the server sends: one event, or a bundle of them with `bundleEvents` on.
4. `WebcastEventEmitter` — a typed `eventemitter3` subclass keyed off the schema's event names.
5. `ClientCloseCode` enum + `CloseMessageMap` for interpreting WebSocket close codes from the server.

## WebSocket Close Codes

`ClientCloseCode` is exported from `@eulerstream/euler-websocket-sdk/client/schemas`, and from the top-level entry as `ClientSchemas.ClientCloseCode`.

```ts
export enum ClientCloseCode {
  // Standard
  CLIENT_CLOSE_CODE_NORMAL = 1000,
  CLIENT_CLOSE_CODE_INTERNAL_SERVER_ERROR = 1011,

  // Custom (4000–4999)
  CLIENT_CLOSE_CODE_STREAM_END = 4005,
  CLIENT_CLOSE_CODE_NO_MESSAGES_TIMEOUT = 4006,
  CLIENT_CLOSE_CODE_INVALID_OPTIONS = 4400,
  CLIENT_CLOSE_CODE_INVALID_AUTH = 4401,
  CLIENT_CLOSE_CODE_NO_PERMISSION = 4403,
  CLIENT_CLOSE_CODE_NOT_LIVE = 4404,
  CLIENT_CLOSE_CODE_KEEPALIVE_TIMEOUT = 4408,
  CLIENT_CLOSE_CODE_LIVE_RESTRICTED = 4423,
  CLIENT_CLOSE_CODE_TOO_MANY_CONNECTIONS = 4429,
  CLIENT_CLOSE_CODE_TIKTOK_CLOSED_CONNECTION = 4500,
  CLIENT_CLOSE_CODE_MAX_LIFETIME_EXCEEDED = 4555,
  CLIENT_CLOSE_CODE_WEBCAST_FETCH_ERROR = 4556,
  CLIENT_CLOSE_CODE_ROOM_INFO_FETCH_ERROR = 4557,
}
```

`4423` is a LIVE that is on but not open to the viewer. Its close reason is the word of the restriction, such as `limited_audience`, `age_restricted` or `subscribers_only`.
