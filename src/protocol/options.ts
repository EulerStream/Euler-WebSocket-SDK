import {z} from "zod";
import {SchemaVersion} from "../webcast/schemas";


/**
 * Creates a Zod schema that coerces string values to boolean.
 * @param options The context for the coercion, including a default value.
 */
const coerceBoolean = (options: {default: boolean}) => {
    const coerceBoolean = z
        .enum(['true', 'false', '1', '0'])
        .transform(val => val === 'true' || val === '1');

    return coerceBoolean.prefault(String(options.default) as "true" | "false");
};

export const WebSocketFeatureFlags = z.object(
    {

        /**
   * When enabled, the client will bundle multiple messages into a single event. This is more efficient
   * than sending messages individually.
   */
        bundleEvents: coerceBoolean(
            {
                default: true,
            },
        ),

        /**
   * When enabled, the client will act as a pass-through proxy for raw messages. You will lose out on
   * additional features like presence messages, but this will fit nicely into existing libraries.
   */
        rawMessages: coerceBoolean(
            {
                default: false,
            },
        ),

        /**
   * Whether to normalize uniqueIds in URL format, @uniqueId format, etc., or treat them as-is.
   */
        normalizeUniqueId: coerceBoolean(
            {
                default: true,
            },
        ),

        /**
   * The TikTok protobuf schema version to use for decoding messages.
   */
        schemaVersion: z.nativeEnum(SchemaVersion).default(SchemaVersion.v2),

        /**
   * Whether to add a "raw" entry including base64 encoded Protobuf with the JSON
   */
        includeRawBytes: coerceBoolean(
            {
                default: false,
            },
        ),

        /**
   * Whether to use the Enterprise Sign API infrastructure (recommended)
   */
        useEnterpriseApi: coerceBoolean(
            {
                default: false,
            },
        ),

        /**
   * Select the platform to connect with
   */
        webcastPlatform: z.enum(['mobile', 'web']).default('web'),

        /**
   * Whether to attach the WebSocket to the peer transcription stream.
   */
        enableTranscription: coerceBoolean(
            {
                default: false,
            },
        ),

    },
);

export const WebSocketOptionsObjectSchema = z.object(
    {
        uniqueId: z.string(),
        jwtKey: z.string().optional().nullable(),
        apiKey: z.string().optional().nullable(),
        features: WebSocketFeatureFlags.prefault({}),
        sessionId: z.string().optional().nullable(),
        ttTargetIdc: z.string().optional().nullable(),

        /**
   * An access token of a TikTok OAuth app, in place of sessionId and ttTargetIdc.
   */
        oAuthToken: z.string().optional().nullable(),
    },
);

/** The cross-field rules a parsed options object must satisfy; servers extending the object schema apply them too */
export const refineWebSocketOptions = (options: z.infer<typeof WebSocketOptionsObjectSchema>, ctx: z.RefinementCtx): void => {
    if (!!options.sessionId !== !!options.ttTargetIdc) {
        ctx.addIssue(
            {
                code: z.ZodIssueCode.custom,
                path: ['sessionId'],
                message: 'sessionId and ttTargetIdc must be provided together',
            },
        );
    }

    if (options.oAuthToken && options.sessionId) {
        ctx.addIssue(
            {
                code: z.ZodIssueCode.custom,
                path: ['oAuthToken'],
                message: 'provide either oAuthToken or sessionId, not both',
            },
        );
    }

    if (options.oAuthToken && options.jwtKey) {
        ctx.addIssue(
            {
                code: z.ZodIssueCode.custom,
                path: ['oAuthToken'],
                message: 'encode the OAuth token into the JWT instead',
            },
        );
    }

    // A JWT carries its session inside the token; the API validates that pairing
    if (options.features.webcastPlatform === 'mobile' && options.apiKey && !options.sessionId && !options.oAuthToken) {
        ctx.addIssue(
            {
                code: z.ZodIssueCode.custom,
                path: ['sessionId'],
                message: 'the mobile platform requires sessionId and ttTargetIdc',
            },
        );
    }
};

export const WebSocketOptionsSchema = WebSocketOptionsObjectSchema.superRefine(refineWebSocketOptions);

export type ParsedWebSocketOptions = Omit<z.infer<typeof WebSocketOptionsSchema>, 'features'> & {
    features: WebSocketFeatureFlagsType;
};
export type WebSocketFeatureFlagsType = z.infer<typeof WebSocketFeatureFlags>;
export type WebSocketOptions = Omit<ParsedWebSocketOptions, 'features'> & {
    features?: Partial<WebSocketFeatureFlagsType>;
};
