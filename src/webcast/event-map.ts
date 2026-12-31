import * as tiktokSchema from "tiktok-live-proto-full-types/v3";
import {ProtoMessageFetchResult, WebcastPushFrame} from "tiktok-live-proto-full-types/v3";

type HasCommon<T> = T extends {common: any} ? T : never;


// Top-Level Messages
export type WebcastEventMessage = {
    [K in keyof WebcastMessage as HasCommon<WebcastMessage[K]> extends never ? never : K]: WebcastMessage[K];
};


/** FUNCTION: Extract only those message types that have a 'common' property **/
type FilterMessagesWithCommon<T> = { [K in keyof T]: T[K] extends {common: any} ? K : never }[keyof T];

/** MAP: Property names to T from ExtractType<T>. Includes 'nevers' that need to be filtered out  **/
type RawExtractedTypes = typeof tiktokSchema;

/** UNION: All keys in RawExtractedTypes that DON'T result in a "never" **/
type FilteredKeys = {
    [K in keyof RawExtractedTypes]:
    RawExtractedTypes[K] extends never ? never : K;
}[keyof RawExtractedTypes];

/** MAP: Message names to the interface they decode into. In tiktok-live-proto the
 *  codec const and the interface share the same identifier, so the message name
 *  IS the schema key — no suffix-stripping needed. **/
export type WebcastMessageMap = { [K in FilteredKeys]: RawExtractedTypes[K]; };

/** UNION: All message values (i.e. the Protobuf Message interfaces) **/
export type WebcastMessage = WebcastMessageMap[keyof WebcastMessageMap];

/** UNION: All message names **/
export type WebcastMessageName = keyof WebcastMessageMap;

/** MAP: Only those messages with a 'common' property **/
export type WebcastEventMap = { [K in FilterMessagesWithCommon<WebcastMessageMap>]: WebcastMessageMap[K] };

/** UNION: Names of ONLY Event messages (i.e. Top-Level messages) **/
export type WebcastEventName = keyof WebcastEventMap;

/** UNION: Values of ONLY Event messages **/
export type WebcastEvent = WebcastEventMap[keyof WebcastEventMap];

export type DecodedWebcastPushFrame = WebcastPushFrame & {
    protoMessageFetchResult?: ProtoMessageFetchResult;
}

export type RequiredDecodedWebcastPushFrame = Omit<DecodedWebcastPushFrame, 'protoMessageFetchResult'> & {
    protoMessageFetchResult: ProtoMessageFetchResult;
};
