import {SchemaVersion} from "../../webcast/schemas";
import {
    WebcastPlatform,
    WebcastSchemaVersion,
    type WebSocketOptions as SchemaWebSocketOptions,
} from "./schemas";
import {
    WebSocketOptionsSchema,
    type WebSocketOptions,
    type WebSocketFeatureFlagsType,
} from "../options";


// Map the internal proto to public-facing SDK language
export const SchemaVersionProtoMap: Record<WebcastSchemaVersion, SchemaVersion> = {
    [WebcastSchemaVersion.SCHEMA_VERSION_V1]: SchemaVersion.v1,
    [WebcastSchemaVersion.SCHEMA_VERSION_V2]: SchemaVersion.v2,
    [WebcastSchemaVersion.SCHEMA_VERSION_V3]: SchemaVersion.v3,

    // Fallback
    [WebcastSchemaVersion.SCHEMA_VERSION_UNSPECIFIED]: SchemaVersion.v3,
    [WebcastSchemaVersion.UNRECOGNIZED]: SchemaVersion.v3,
}

const schemaVersionMap: Record<SchemaVersion, WebcastSchemaVersion> = {
    [SchemaVersion.v1]: WebcastSchemaVersion.SCHEMA_VERSION_V1,
    [SchemaVersion.v2]: WebcastSchemaVersion.SCHEMA_VERSION_V2,
    [SchemaVersion.v3]: WebcastSchemaVersion.SCHEMA_VERSION_V3,
};

const webcastPlatformMap: Record<WebSocketFeatureFlagsType['webcastPlatform'], WebcastPlatform> = {
    web: WebcastPlatform.WEBCAST_PLATFORM_WEB,
    mobile: WebcastPlatform.WEBCAST_PLATFORM_MOBILE,
};

const DEFAULT_TT_TARGET_IDC = 'useast1a';
const booleanFeatureKeys = [
    'bundleEvents',
    'rawMessages',
    'normalizeUniqueId',
    'includeRawBytes',
    'useEnterpriseApi',
    'enableTranscription',
] as const;

function present(value: string | null | undefined): string | undefined {
    return value || undefined;
}

function normalizeOptionsForSchemaParse(options: WebSocketOptions): unknown {
    if (!options.features) return options;

    const features: Record<string, unknown> = {
        ...options.features,
    };
    for (const key of booleanFeatureKeys) {
        if (typeof features[key] === 'boolean') {
            features[key] = String(features[key]);
        }
    }

    return {
        ...options,
        features,
    };
}

function createSessionCookieHeader(
    sessionId: string | null | undefined,
    ttTargetIdc: string | null | undefined,
): string | undefined {
    const session = present(sessionId);
    if (!session) return undefined;

    return [
        `sessionid=${session}`,
        `tt-target-idc=${present(ttTargetIdc) ?? DEFAULT_TT_TARGET_IDC}`,
    ].join('; ');
}

/**
 * Converts the SDK's public WebSocket options contract into the generated
 * public protobuf schema shape used by gateway/server control planes.
 */
export function toWebSocketSchemaOptions(options: WebSocketOptions): SchemaWebSocketOptions {
    const parsed = WebSocketOptionsSchema.parse(normalizeOptionsForSchemaParse(options));
    const { features } = parsed;

    return {
        uniqueId: parsed.uniqueId,
        jwtKey: present(parsed.jwtKey),
        apiKey: present(parsed.apiKey),
        xCookieHeader: createSessionCookieHeader(
            parsed.sessionId,
            parsed.ttTargetIdc,
        ),
        xOauthToken: undefined,
        features: {
            normalizeUniqueId: features.normalizeUniqueId,
            useEnterpriseApi: features.useEnterpriseApi,
            webcastPlatform: webcastPlatformMap[features.webcastPlatform],
            enableTranscription: features.enableTranscription,
        },
        flags: {
            bundleEvents: features.bundleEvents,
            schemaVersion: schemaVersionMap[features.schemaVersion],
            rawMessages: features.rawMessages,
            includeRawBytes: features.includeRawBytes,
        },
    };
}
