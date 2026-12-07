//testing

import { describe, it, expect } from 'vitest';

import { ping, download, upload, parallelTest } from './network';

describe('ping', () => {
    it('returns the time in miliseconds it takes to send a message to the server and get a response back from the server', async () => {
        const latency = typeof (await ping('https://turtlespeedtest.ftran767.workers.dev/ping')) === "number";
        expect(latency).toBe(true);
    })
})

describe('test just the function download alone', () => {
    
    it('returns the amount of bytes that were downloaded from the server in the time interval of 10 seconds', async () => {
        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 10000);
        const downloaded = typeof (await download('https://turtlespeedtest.ftran767.workers.dev/download', abortController.signal)) === "number";
        clearTimeout(timeout);
        expect(downloaded).toBe(true);
    }, 10100)
})

describe('test just the function upload alone', () => {
    
    it('returns the amount of bytes that were uploaded to the server in the time interval of 10 seconds', async () => {
        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 10000);
        const uploaded = typeof (await upload('https://turtlespeedtest.ftran767.workers.dev/upload', abortController.signal)) === "number";
        clearTimeout(timeout);
        expect(uploaded).toBe(true);
    }, 10100)
})

describe('test the function parallelTest with download', () => {
    it('returns the speed in Mbps at which data is downloaded from the server in 4 parallel threads', async () => {
        const downloadPTest = typeof (await parallelTest(download, 'https://turtlespeedtest.ftran767.workers.dev/download')) === "number";
        expect(downloadPTest).toBe(true);
    }, 10100)
})

describe('test the function parallelTest with upload', () => {
    it('returns the speed in Mbps at which data is uploaded to the server in 4 parallel threads', async () => {
        const uploadPTest = typeof (await parallelTest(upload, 'https://turtlespeedtest.ftran767.workers.dev/upload')) === "number";
        expect(uploadPTest).toBe(true);
    }, 10100)
})