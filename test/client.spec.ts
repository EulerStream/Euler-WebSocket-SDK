import type {AddressInfo} from "node:net";
import {afterEach, beforeEach, describe, expect, expectTypeOf, it, vi} from "vitest";
import {WebSocketServer} from "ws";
import {createWebSocketUrl, SchemaVersion, WebSocketOptionsSchema} from "../src";
import {ClientCloseCode} from "../src/protocol/close-codes";
import {createWebSocketClient, SpiralErrorCode, type WebSocketClient} from "../src/client";
import type * as v2 from "../src/webcast/schemas/v2";
import type * as v3 from "../src/webcast/schemas/v3";

const OAUTH_TOKEN = "ab".repeat(32);

let server: WebSocketServer;
let hostname: string;
let requestUrls: URL[];
let client: {close(): void} | undefined;

const push = (data: string | Uint8Array) => server.clients.forEach((socket) => socket.send(data));

beforeEach(async () => {
    requestUrls = [];
    server = new WebSocketServer(
        {
            host: "127.0.0.1",
            port: 0,
        },
    );
    await new Promise<void>((resolve) => server.once(
        "listening",
        resolve,
    ));
    hostname = `127.0.0.1:${(server.address() as AddressInfo).port}`;
    server.on(
        "connection",
        (_socket, request) => requestUrls.push(new URL(
            request.url ?? "",
            `ws://${hostname}`,
        )),
    );
});

afterEach(async () => {
    client?.close();
    client = undefined;
    server.clients.forEach((socket) => socket.terminate());
    await new Promise<void>((resolve) => server.close(() => resolve()));
    vi.unstubAllEnvs();
    vi.resetModules();
});

describe("createWebSocketClient", () => {
    it("connects with the options and leaves out the null ones", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "@user",
                apiKey: "k",
                jwtKey: null,
                sessionId: null,
                ttTargetIdc: null,
                features: {
                    schemaVersion: SchemaVersion.v3,
                    bundleEvents: false,
                },
            },
            {
                hostname,
            },
        );
        client = connected;

        await connected.connect();
        await vi.waitFor(() => expect(requestUrls).toHaveLength(1));
        const query = Object.fromEntries(requestUrls[0].searchParams);
        expect(query).toMatchObject(
            {
                "uniqueId": "@user",
                "apiKey": "k",
                "features.schemaVersion": "v3",
                "features.bundleEvents": "false",
            },
        );
        expect(query).not.toHaveProperty("jwtKey");
        expect(query).not.toHaveProperty("sessionId");
        expect(query).not.toHaveProperty("ttTargetIdc");
        expect(connected.connected).toBe(true);
    });

    it("connects with an OAuth token in place of a session", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "@user",
                apiKey: "k",
                oAuthToken: OAUTH_TOKEN,
            },
            {
                hostname,
            },
        );
        client = connected;

        await connected.connect();
        await vi.waitFor(() => expect(requestUrls).toHaveLength(1));
        expect(requestUrls[0].searchParams.get("oAuthToken")).toBe(OAUTH_TOKEN);
        expect(new URL(createWebSocketUrl(
            {
                uniqueId: "@user",
                apiKey: "k",
                oAuthToken: OAUTH_TOKEN,
            },
        )).searchParams.get("oAuthToken")).toBe(OAUTH_TOKEN);
    });

    it("takes an OAuth token as the mobile platform's login, and refuses it beside a session or a JWT", () => {
        const parse = (options: object) => WebSocketOptionsSchema.safeParse(
            {
                uniqueId: "user",
                oAuthToken: OAUTH_TOKEN,
                ...options,
            },
        ).success;

        expect(parse(
            {
                apiKey: "k",
                features: {
                    webcastPlatform: "mobile",
                },
            },
        )).toBe(true);
        expect(parse(
            {
                apiKey: "k",
                sessionId: "s",
                ttTargetIdc: "useast1a",
            },
        )).toBe(false);
        expect(parse(
            {
                jwtKey: "j",
            },
        )).toBe(false);
    });

    it("takes the host from EULER_WS_URL", async () => {
        vi.stubEnv(
            "EULER_WS_URL",
            `ws://${hostname}`,
        );
        vi.resetModules();
        const live = await import("../src/client");
        const connected = live.createWebSocketClient(
            {
                uniqueId: "user",
                apiKey: "k",
            },
        );
        client = connected;

        await connected.connect();
        await vi.waitFor(() => expect(requestUrls).toHaveLength(1));
    });

    it("emits single events and bundled ones under their type", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "user",
                apiKey: "k",
            },
            {
                hostname,
            },
        );
        client = connected;
        const chats: string[] = [];
        const agents: string[] = [];
        const types: string[] = [];
        connected.on(
            "WebcastChatMessage",
            (data) => chats.push(data.comment),
        );
        connected.on(
            "tiktok.connect",
            (data) => agents.push(data.agentId),
        );
        connected.on(
            "message",
            (message) => types.push(message.type),
        );

        await connected.connect();
        push(JSON.stringify(
            {
                type: "WebcastChatMessage",
                data: {
                    comment: "one",
                },
            },
        ));
        push(JSON.stringify(
            {
                timestamp: 1,
                messages: [{
                    type: "tiktok.connect",
                    data: {
                        agentId: "a",
                    },
                }, {
                    type: "WebcastChatMessage",
                    data: {
                        comment: "two",
                    },
                }],
            },
        ));

        await vi.waitFor(() => expect(chats).toEqual(["one", "two"]));
        expect(agents).toEqual(["a"]);
        expect(types).toEqual(["WebcastChatMessage", "tiktok.connect", "WebcastChatMessage"]);
    });

    it("emits binary frames as raw when rawMessages is on", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "user",
                apiKey: "k",
                features: {
                    rawMessages: true,
                },
            },
            {
                hostname,
            },
        );
        client = connected;
        const frames: Uint8Array[] = [];
        connected.on(
            "raw",
            (frame) => frames.push(frame),
        );

        await connected.connect();
        push(new Uint8Array([1, 2, 3]));

        await vi.waitFor(() => expect(frames).toEqual([new Uint8Array([1, 2, 3])]));
    });

    it("gives the close code and reason", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "user",
                apiKey: "k",
            },
            {
                hostname,
            },
        );
        client = connected;
        const closed = new Promise<[ClientCloseCode, string]>((resolve) => connected.on(
            "close",
            (code, reason) => resolve([code, reason]),
        ));

        await connected.connect();
        server.clients.forEach((socket) => socket.close(
            ClientCloseCode.CLIENT_CLOSE_CODE_NOT_LIVE,
            "offline",
        ));

        expect(await closed).toEqual([ClientCloseCode.CLIENT_CLOSE_CODE_NOT_LIVE, "offline"]);
    });

    it("reports an unreadable frame as an error", async () => {
        const connected = createWebSocketClient(
            {
                uniqueId: "user",
                apiKey: "k",
            },
            {
                hostname,
            },
        );
        client = connected;
        const codes: SpiralErrorCode[] = [];
        connected.on(
            "error",
            (error) => codes.push(error.code),
        );

        await connected.connect();
        push("not json");

        await vi.waitFor(() => expect(codes).toEqual([SpiralErrorCode.SPIRAL_ERROR_CODE_DECODE]));
    });

    it("types the events with the schema version, v2 by default and the full v3", () => {
        const typed = (byDefault: WebSocketClient, full: WebSocketClient<SchemaVersion.v3>) => {
            byDefault.on(
                "WebcastChatMessage",
                (data) => expectTypeOf(data).toEqualTypeOf<v2.WebcastChatMessage>(),
            );
            full.on(
                "WebcastAISummaryMessage",
                (data) => expectTypeOf(data).toEqualTypeOf<v3.WebcastAISummaryMessage>(),
            );
            full.on(
                "superFan",
                (data) => expectTypeOf(data).toEqualTypeOf<v3.WebcastBarrageMessage>(),
            );
        };
        expectTypeOf(typed).toBeFunction();
        expectTypeOf(createWebSocketClient<SchemaVersion.v3>).returns.toEqualTypeOf<WebSocketClient<SchemaVersion.v3>>();
    });
});
