import { defineConfig } from 'tsdown';

const outExtensions = () => (
    {
        js: '.js',
        dts: '.d.ts',
    }
);

// Its legacy client is built into ours, so that nobody who only wants a WebSocket installs Spiral's gRPC client too
const deps = {
    onlyBundle: ['@eulerstream/euler-spiral-sdk'],
};

const entry = {
    index: 'src/index.ts',
    v1: 'src/webcast/schemas/v1.ts',
    v2: 'src/webcast/schemas/v2.ts',
    v3: 'src/webcast/schemas/v3.ts',
    client: 'src/client/index.ts',
    'client/schemas': 'src/client/schemas.ts',
};

export default defineConfig([
    {
        entry,
        deps,
        outDir: 'dist/node',
        platform: 'node',
        format: ['esm'],
        dts: true,
        clean: true,
        outExtensions,
    },
    {
        entry,
        deps,
        outDir: 'dist/web',
        platform: 'browser',
        format: ['esm'],
        dts: true,
        clean: true,
        outExtensions,
    },
]);
