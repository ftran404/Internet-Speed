const downloadURL = "https://turtlespeedtest.ftran767.workers.dev/download";
const uploadURL = "https://turtlespeedtest.ftran767.workers.dev/upload";
const pingURL = "https://turtlespeedtest.ftran767.workers.dev/ping"

let testButton = document.getElementById("testButton");
testButton.addEventListener("click", async function() {
    document.getElementById("ping").innerText = await ping() + 'ms';
    document.getElementById("download").innerText = await parallelTest(download, downloadURL);
    document.getElementById("upload").innerText = await parallelTest(upload, uploadURL);
});

const chunk = new Uint8Array(65536);
crypto.getRandomValues(chunk);

async function ping() {
    const start = performance.now()
    const response = await fetch(pingURL, {
        method: 'POST',
        body: "Quelle heure est-il?"
    });
    const reply = await response.text();
    const latency = Math.floor(performance.now() - start);
    return latency;
}

async function download(url, signal) {
    let bytesDownloaded = 0;
    try {
        const response = await fetch(url, {signal});
        if (!response.ok) throw new Error("Download Failed.");
        const reader = response.body.getReader();
        
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            bytesDownloaded += value.byteLength;
        }
    }
    catch (error) {
        if (error.name === "AbortError") return bytesDownloaded;
        else {
            console.error(error);
            return bytesDownloaded;
        }
    }
    return bytesDownloaded;
}

async function upload(url, signal) {
    
    let bytesSent = 0;

    const stream = new ReadableStream({
        pull(controller) {
            if (signal.aborted) {
                controller.close();
                return;
            }
            controller.enqueue(chunk);
            bytesSent += chunk.byteLength;
        }
    });
    
    try {
        const response = await fetch(url, {
            method: "POST",
            body: stream,
            duplex: "half",
            signal: signal
        });
        return bytesSent;
    }
    catch(error) {
        if (error.name === "AbortError") return bytesSent;
        else {
            console.error(error);
            return bytesSent;
        }
    }
}

async function parallelTest(type, url, durationMs = 10000){
    const promises = [];
    const abortController = new AbortController();
    const start = performance.now();
    for(let i = 0; i < 4; ++i) {
        promises.push(type(url, abortController.signal));
    }
    const timeout = setTimeout(() => abortController.abort(), durationMs);
    const results = await Promise.allSettled(promises);
    clearTimeout(timeout);
    const seconds = (performance.now() - start)/1000;

    let totalBytes = 0;
    for (const r of results) {
        if (r.status === "fulfilled") {
            totalBytes += r.value;
        }
    }
    const calc = totalBytes*8/1000000/seconds;
    const mbps = calc - calc % 1 + Math.floor(calc % 1 * 100) / 100;
    return mbps;
}


