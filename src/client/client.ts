import {TikTokSpiralClient} from "@eulerstream/euler-spiral-sdk/legacy";
import {BASE_URL} from "../protocol/url";
import type {SchemaVersion} from "../webcast/schemas";
import type {WebSocketClient, WebSocketClientOptions, WebSocketConnectionOptions} from "./types";


/**
 * A client for one TikTok LIVE room, which opens the socket, unwraps bundles and emits each event under its type.
 * There is no automatic reconnect.
 *
 * @param options The options createWebSocketUrl takes
 * @param connection The host to connect to, and the WebSocket class for runtimes without a global one
 */
export function createWebSocketClient<S extends SchemaVersion = SchemaVersion.v2>(
    options: WebSocketClientOptions<S>,
    connection: WebSocketConnectionOptions = {},
): WebSocketClient<S> {

    const { features } = options;

    // The emitter is the same object; only its event types change, to this package's full Webcast schemas
    return new TikTokSpiralClient(
        {
            uniqueId: options.uniqueId,
            apiKey: options.apiKey ?? undefined,
            jwtKey: options.jwtKey ?? undefined,
            sessionId: options.sessionId ?? undefined,
            ttTargetIdc: options.ttTargetIdc ?? undefined,
            oAuthToken: options.oAuthToken ?? undefined,
            features: features && {
                ...features,
                schemaVersion: features.schemaVersion as `${SchemaVersion}` | undefined,
            },
        },
        {
            ...connection,
            hostname: connection.hostname ?? new URL(BASE_URL).host,
        },
    ) as unknown as WebSocketClient<S>;

}
