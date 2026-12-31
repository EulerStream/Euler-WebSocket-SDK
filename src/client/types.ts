import type {SpiralError} from "@eulerstream/euler-spiral-sdk/legacy";
import type {SystemMessageEvent, TikTokSpiralClientOptions} from "@eulerstream/euler-spiral-sdk/legacy";
import type {EventEmitter} from "eventemitter3";
import type {WebSocketFeatureFlagsType, WebSocketOptions} from "../protocol/options";
import type {ClientCloseCode} from "../protocol/close-codes";
import type {CustomData, SuperFanEvent} from "../protocol/events";
import type {SchemaVersion} from "../webcast/schemas";
import type {WebcastMessagesV1, WebcastMessagesV2, WebcastMessagesV3} from "../webcast/messages";


export interface WebcastMessagesByVersion {
    [SchemaVersion.v1]: WebcastMessagesV1;
    [SchemaVersion.v2]: WebcastMessagesV2;
    [SchemaVersion.v3]: WebcastMessagesV3;
}

type CustomEvent = Exclude<CustomData, SuperFanEvent> | SystemMessageEvent;

/**
 * The data of every event the server sends, by event type, with schema S
 */
export type WebSocketEventData<S extends SchemaVersion> =
    & WebcastMessagesByVersion[S]
    & { [T in CustomEvent["type"]]: Extract<CustomEvent, {type: T}>["data"] }
    & {superFan: WebcastMessagesByVersion[S]["WebcastBarrageMessage"]};

export type WebSocketMessage<S extends SchemaVersion> = {
    [T in keyof WebSocketEventData<S>]: {type: T; data: WebSocketEventData<S>[T]}
}[keyof WebSocketEventData<S>];

export type WebSocketClientEvents<S extends SchemaVersion> = {
    open: () => void;
    close: (code: ClientCloseCode, reason: string) => void;
    error: (error: SpiralError) => void;
    /** Every JSON event, before its own */
    message: (message: WebSocketMessage<S>) => void;
    /** One TikTok push frame, undecoded; only with the rawMessages feature */
    raw: (frame: Uint8Array) => void;
} & { [T in keyof WebSocketEventData<S>]: (data: WebSocketEventData<S>[T]) => void };

/**
 * The options createWebSocketUrl takes, whose schemaVersion types the events
 */
export type WebSocketClientOptions<S extends SchemaVersion> = Omit<WebSocketOptions, "features"> & {
    features?: Partial<Omit<WebSocketFeatureFlagsType, "schemaVersion">> & {schemaVersion?: S};
};

export type WebSocketConnectionOptions = Pick<TikTokSpiralClientOptions, "hostname" | "WebSocket">;

export interface WebSocketClient<S extends SchemaVersion = SchemaVersion.v2> extends EventEmitter<WebSocketClientEvents<S>> {
    readonly connected: boolean;
    connect(): Promise<void>;
    close(code?: number, reason?: string): void;
}
