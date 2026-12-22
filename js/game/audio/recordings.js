// Loads the sound files of audio/, recorded by _audio/record.mjs.
const RETRY = { attempts: 4, firstDelay: 300, factor: 2, maxDelay: 4000 };
const TRANSIENT_STATUSES = [408, 429];
// The version of this module is also the version of the sound files.
const { search: version } = new URL(import.meta.url);

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function isTransient(status) {
  return status >= 500 || TRANSIENT_STATUSES.includes(status);
}

function retryDelay(attempt, response) {
  const requested = Number(response?.headers.get("Retry-After")) * 1000;
  const backoff = RETRY.firstDelay * RETRY.factor ** (attempt - 1) * (0.5 + Math.random() / 2);
  return Math.min(RETRY.maxDelay, requested || backoff);
}

/** Phones lose the network for a moment: transient failures are tried again, others are not. */
export async function download(url, { pause = wait } = {}) {
  for (let attempt = 1; ; attempt++) {
    let response;
    let failure;
    try {
      response = await fetch(url);
      if (response.ok) return await response.arrayBuffer();
      failure = `HTTP ${response.status}`;
    } catch (error) {
      failure = error.message;
    }
    const isRetryable = !response || response.ok || isTransient(response.status);
    if (!isRetryable || attempt === RETRY.attempts) throw new Error(`GET ${url} failed after ${attempt} attempt(s): ${failure}`);
    const delay = retryDelay(attempt, response);
    console.warn(`GET ${url} failed (${failure}), attempt ${attempt}/${RETRY.attempts}, next in ${Math.round(delay)} ms`);
    await pause(delay);
  }
}

export async function loadRecording(ctx, name) {
  const url = new URL(`../../../audio/${name}.m4a${version}`, import.meta.url);
  return ctx.decodeAudioData(await download(url.href));
}
