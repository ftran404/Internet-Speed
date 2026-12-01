const downloadURL = "https://turtlespeedtest.ftran767.workers.dev/download";
const uploadURL = "https://turtlespeedtest.ftran767.workers.dev/upload";

async function download() {
    const controller = new AbortController();
    let bytesDownloaded = 0;
    const timeout = setTimeout(controller.abort(), 30000);
    try {
        const response = await fetch(downloadURL, {signal: controller.signal});
        const data = await response.arrayBuffer();
        if (!response.ok) throw new Error("Download Failed.");
        const reader = response.body.getReader();
    while (true) {
        
    }
    }
    catch (error) {
        console.error = Error;
    }
    return data.byteLength;
}

async function upload() {
    const size = 5*1024*1024;
    const buffer = new Uint8Array(size);
    
    for (let i = 0; i < size; I += 65536) {
        crypto.getRandomValues(buffer.subarray(i, Math.min(i + 65536, size)));
    }
    if (!response.ok) throw new Error("Upload Failed.");

    return size;
}
