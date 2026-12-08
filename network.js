const downloadURL = "https://turtlespeedtest.ftran767.workers.dev/download";
const uploadURL = "https://turtlespeedtest.ftran767.workers.dev/upload";
const pingURL = "https://turtlespeedtest.ftran767.workers.dev/ping"

const button = document.getElementById("testButton");
const statusLine = document.getElementById("status");
let currentTest = null;
let audio;

// Felix's part starts here (though some parts are added by Alex):

// Allocates 512KB of raw binary memory filled with zeros
const chunk = new Uint8Array(512 * 1024);

// Divides the array into subarrays. Each subarray has 65,536 items, and they are filled with random unsigned 8-bit values
for (let i = 0; i < chunk.length; i += 65536) {
  crypto.getRandomValues(chunk.subarray(i, i + 65536));
}

async function ping(url, signal) {
  const start = performance.now()
  
  // opens a connection to the server
  const response = await fetch(url, {
      method: 'POST',
      body: "Quelle heure est-il?",
      signal // will stop if an abort signal is recieved
  });
  await response.text();
  const latency = Math.floor(performance.now() - start);
  return latency;
}

async function download(url, signal) {
  let bytesDownloaded = 0;
  try {
      const response = await fetch(url, {signal});

      // if the key 'ok' has a value 'false' then throw error
      if (!response.ok) throw new Error("Download Failed.");
      
      // reads the payload of response chunk by chunk
      const reader = response.body.getReader();
      
      while (true) {
          // the key 'done' is boolean and 'value' stores chunks of bytes
          const {done, value} = await reader.read();
          // if 'done' has value 'true', the loop ends. Else, the loop continues
          if (done) break;
          bytesDownloaded += value.byteLength;
      }
  }
  catch (error) {
      // ends the function and returns the bytes downloaded when abort is called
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

  // keeps sending chunks to the server until an abort signal is received
  // counts the chunk only after the server replied.
  try {
      while (!signal.aborted) {
          const response = await fetch(url, {
              method: "POST",
              body: chunk,
              signal: signal
          });
          if (!response.ok) throw new Error("Upload Failed.");
          await response.text();
          bytesSent += chunk.byteLength;
      }
  }
  catch(error) {
      if (error.name === "AbortError") return bytesSent;
      else {
          console.error(error);
          return bytesSent;
      }
  }
  return bytesSent;
}

async function parallelTest(type, url, testSignal, durationMs = 10000){
  const promises = [];
  const abortController = new AbortController();
  
  // links the UI "Stop" button to an abort controller
  const onExternalAbort = () => abortController.abort();
  if (testSignal) testSignal.addEventListener("abort", onExternalAbort);

  const start = performance.now();

  // starts 4 threads of the called function
  // and feeds the abort signal of our controller into the called function
  for (let i = 0; i < 4; ++i) {
      promises.push(type(url, abortController.signal));
  }

  // stops all 4 threads after the 10-second limit has been reached
  const timeout = setTimeout(() => abortController.abort(), durationMs);
  
  // waits for all 4 threads to finish and then assigns them to a variable
  const results = await Promise.allSettled(promises);
  clearTimeout(timeout);
  if (testSignal) testSignal.removeEventListener("abort", onExternalAbort);

  const seconds = (performance.now() - start)/1000;

  // takes the values from 'fulfilled' promises, ignoring the 'rejected' and adds them to totalBytes
  let totalBytes = 0;
  for (const r of results) {
      if (r.status === "fulfilled") {
          totalBytes += r.value;
      }
  }

  // if nothing was transferred, assume the test did not run,
  // so throw instead of returning 0 Mbps
  if (totalBytes === 0) throw new Error("No result");

  const calc = totalBytes*8/1000000/seconds;

  // additional math to convert to two decimals
  const mbps = calc - calc % 1 + Math.floor(calc % 1 * 100) / 100;
  return mbps;
}

// Alex Added History, Sound, & UI Controls. His part starts here:

let results = [];
try {
  results = JSON.parse(localStorage.getItem("turtleResults")) || [];
  if (!Array.isArray(results)) results = [];
} catch { results = []; }

function showHistory() {
  const rows = document.getElementById("historyRows");
  if (!rows) return;
  rows.replaceChildren();
  if (!results.length) {
      const cell = rows.insertRow().insertCell();
      cell.colSpan = 4;
      cell.textContent = "No completed tests yet.";
  }
  for (const result of results) {
      const row = rows.insertRow();
      for (const value of result) row.insertCell().textContent = value;
  }
}
showHistory();

function playChime() {
  if (!audio || audio.state !== "running") return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.connect(volume);
  volume.connect(audio.destination);
  tone.frequency.value = 660;
  volume.gain.setValueAtTime(0.12, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
  tone.start();
  tone.stop(audio.currentTime + 0.35);
}

if (button) {
  button.addEventListener("click", async function() {
      if (currentTest) {
          currentTest.abort();
          return;
      }

      // Enable sound during the click so mobile browsers permit the completion chime
      try {
          if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
          audio.resume().catch(() => {});
      } catch {}

      currentTest = new AbortController();
      const signal = currentTest.signal;
      button.textContent = "Stop";
      for (const id of ["ping", "download", "upload"]) {
          document.getElementById(id).textContent = "—";
      }
      if (statusLine) statusLine.textContent = "Checking ping…";

      let timedOut = false;
      const pingTimer = setTimeout(() => { timedOut = true; currentTest.abort(); }, 10000);

      try {
          const latency = await ping(pingURL, signal);
          clearTimeout(pingTimer);
          if (signal.aborted) throw new DOMException("Aborted", "AbortError");
          document.getElementById("ping").textContent = latency + 'ms';

          if (statusLine) statusLine.textContent = "Measuring download speed…";
          const down = await parallelTest(download, downloadURL, signal);
          if (signal.aborted) throw new DOMException("Aborted", "AbortError");
          document.getElementById("download").textContent = down;

          if (statusLine) statusLine.textContent = "Measuring upload speed…";
          const up = await parallelTest(upload, uploadURL, signal);
          if (signal.aborted) throw new DOMException("Aborted", "AbortError");
          document.getElementById("upload").textContent = up;

          results.unshift([new Date().toLocaleString(), down, up, latency + 'ms']);
          results = results.slice(0, 5);
          showHistory();
          
          if (statusLine) statusLine.textContent = "Test complete. Your result has been recorded.";
          try {
              localStorage.setItem("turtleResults", JSON.stringify(results));
          } catch {
              if (statusLine) statusLine.textContent = "Test complete. History is available for this visit.";
          }
          playChime();
      } catch (error) {
          if (statusLine) {
              statusLine.textContent = signal.aborted && !timedOut
                  ? "Test stopped."
                  : "Could not finish the test. Check your connection and try again.";
          }
      } finally {
          clearTimeout(pingTimer);
          currentTest = null;
          button.textContent = "Retest";
      }
  });
}

//export{ ping, download, upload, parallelTest };
