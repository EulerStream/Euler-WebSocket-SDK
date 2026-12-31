import * as tikTokSchemaV1 from "tiktok-live-proto-full-types/v1";
import * as tikTokSchemaV2 from "tiktok-live-proto-full-types/v2";
import * as tikTokSchemaV3 from "tiktok-live-proto-full-types/v3";

export enum SchemaVersion {
    v1 = 'v1',
    v2 = 'v2',
    v3 = 'v3',
}

export const WebcastSchemas = {
    [SchemaVersion.v1]: tikTokSchemaV1,
    [SchemaVersion.v2]: tikTokSchemaV2,
    [SchemaVersion.v3]: tikTokSchemaV3,
}
