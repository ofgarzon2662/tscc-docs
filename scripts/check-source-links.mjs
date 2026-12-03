import {maintainedLinks, portal} from "./sources.mjs";

const options = {signal: AbortSignal.timeout(15_000)};
const results = await Promise.allSettled([...maintainedLinks, portal].map(async (url) => {
  // The portal can require authentication before exposing a public page.
  const response = await fetch(url, url === portal ? {...options, redirect: "manual"} : options);
  await response.body?.cancel();
  if (response.ok || (url === portal && [301, 302, 303, 307, 308, 401, 403].includes(response.status))) {
    console.log(`${response.status} ${url}`);
    return;
  }
  throw new Error(`${response.status} ${url}`);
}));
for (const [index, result] of results.entries()) {
  if (result.status === "rejected") {
    console.error(`${[...maintainedLinks, portal][index]}: ${result.reason.message}`);
    process.exitCode = 1;
  }
}
