// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';

import { ping, download, upload, parallelTest } from './network';

// lets the result pass as true if the result is a number, finite, larger than 0, and not NaN
function isValid(result) {
    return Number.isFinite(result) && result > 0;
}

describe('ping', () => {
    it('returns the time in miliseconds it takes to send a message to the server and get a response back from the server', async () => {
        const result = await ping('https://turtlespeedtest.ftran767.workers.dev/ping');
        expect(isValid(result)).toBe(true);
    })
})

describe('download', () => {
    
    it('returns the amount of bytes that were downloaded from the server in the time interval of 10 seconds', async () => {
        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 10000);
        const result = await download('https://turtlespeedtest.ftran767.workers.dev/download', abortController.signal);
        clearTimeout(timeout);
        expect(isValid(result)).toBe(true);
    }, 10100)
})

describe('upload', () => {
    
    it('returns the amount of bytes that were uploaded to the server in the time interval of 10 seconds', async () => {
        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 10000);
        const result = await upload('https://turtlespeedtest.ftran767.workers.dev/upload', abortController.signal);
        clearTimeout(timeout);
        expect(isValid(result)).toBe(true);
    }, 10100)
})

describe('parallelTest with download', () => {
    it('returns the speed in Mbps at which data is downloaded from the server in 4 parallel threads', async () => {
        const result = await parallelTest(download, 'https://turtlespeedtest.ftran767.workers.dev/download');
        expect(isValid(result)).toBe(true);
    }, 10100)
})

describe('parallelTest with upload', () => {
    it('returns the speed in Mbps at which data is uploaded to the server in 4 parallel threads', async () => {
        const result = await parallelTest(upload, 'https://turtlespeedtest.ftran767.workers.dev/upload');
        expect(isValid(result)).toBe(true);
    }, 10100)
})
