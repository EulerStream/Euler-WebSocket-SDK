import {User, WebcastBarrageMessage} from "tiktok-live-proto-full-types/v3";
import type {WebcastMessageMap, WebcastMessageName} from "../webcast/event-map";
import type {SchemaVersion} from "../webcast/schemas";
import type {ClientCloseCode} from "./close-codes";
import type {WebSocketFeatureFlagsType} from "./options";


export type RoomInfoEvent = {
    type: 'roomInfo';
    data: Record<string, any>;
}

export type SuperFanEvent = {
    type: 'superFan';
    data: WebcastBarrageMessage;
}

export type DecodeErrorEvent = {
    type: 'decodeError';
    data: {
        message: string;
    };
}

export type TikTokConnectEvent = {
    type: 'tiktok.connect';
    data: {
        agentId: string;
    };
}

export type TikTokDisconnectEvent = {
    type: 'tiktok.disconnect';
    data: {
        reason: ClientCloseCode;
    };
}

export type RoomStatusEvent = {
    type: 'room.status';
    data: {
        state: 'connecting' | 'connected' | 'reconnecting' | 'offline' | 'ended' | 'error';
        ownerInstanceId: string;
        roomId?: string;
        attempt?: number;
        code?: number;
        message?: string;
        terminal?: boolean;
    };
}

export type TranscriptionEvent = {
    type: 'transcription';
    data: {
        text: string;
        isFinal: boolean;
        language?: string;
        provider?: string;
        startTimeSeconds?: number;
        endTimeSeconds?: number;
        transcriptId?: string;
    };
}

export type TranscriptionStatusEvent = {
    type: 'transcription.status';
    data: {
        state: 'starting' | 'connected' | 'reconnecting' | 'ended' | 'error' | string;
        provider?: string;
        message?: string;
        terminal?: boolean;
    };
}

export type TikTokRawBytes = {
    type: 'tiktok.rawBytes';
    data: {
        raw: string;
    };
}

export type WorkerInfoEvent = {
    type: 'workerInfo';
    data: {
        webSocketId: string;
        schemaVersion: SchemaVersion;
        features: WebSocketFeatureFlagsType;
        isLoggedIn: boolean;
    };
}

export type PresenceRecord = {
    user: Pick<User, 'displayId' | 'nickname' | "avatarLarge">;
    firstSeen: number; // First event where they were seen
    lastSeen: number; // Last event where they were seen
}

export type PresenceRegistry = Record<string, PresenceRecord>;

export type SyntheticLeaveMessage = {
    type: 'SyntheticLeaveMessage';
    data: PresenceRecord;
}

export type SyntheticJoinMessage = {
    type: 'SyntheticJoinMessage';
    data: PresenceRecord;
}

export type CustomData = RoomInfoEvent
    | WorkerInfoEvent
    | SyntheticJoinMessage
    | SyntheticLeaveMessage
    | TikTokConnectEvent
    | TikTokDisconnectEvent
    | RoomStatusEvent
    | TranscriptionEvent
    | TranscriptionStatusEvent
    | SuperFanEvent
    | DecodeErrorEvent
    | TikTokRawBytes;

/** UNION: All possible pairs of type to the data the type represents **/
export type DecodedData = {
    [K in WebcastMessageName]: {
        type: K;
        data: WebcastMessageMap[K];
    }
}[WebcastMessageName] | CustomData;

export type ClientMessageBundle = {
    timestamp: number;
    messages: DecodedData[];
}
