import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { request as httpsRequest } from "node:https";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { ImportIssue } from "./errors";

type Address = { address: string; family: number };
export type Resolver = (hostname: string) => Promise<Address[]>;
type Page = { status: number; headers: IncomingHttpHeaders; body: string };
export type PageRequest = (url: URL, address: Address, milliseconds: number) => Promise<Page>;
const fallback = " Paste the job text or upload a PDF, DOCX or TXT instead; your other inputs are kept.";
export function publicAddress(address: string): boolean {
  try { return ipaddr.process(address).range() === "unicast"; } catch { return false; }
}
export async function publicTarget(raw: string, resolve: Resolver = host => lookup(host, { all: true, verbatim: true })) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new ImportIssue("INVALID_URL", "Enter a complete public http:// or https:// job URL." + fallback); }
  url.hash = "";
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.port && !["80", "443"].includes(url.port) || raw.length > 2048) {
    throw new ImportIssue("UNSAFE_URL", "Only public HTTP/HTTPS links on standard ports, without embedded credentials, are supported." + fallback);
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (!host || host === "localhost" || /\.(localhost|local|internal|home|lan|test|invalid)$/.test(host) ||
      host.endsWith(".replit.internal") || !host.includes(".") && !isIP(host)) {
    throw new ImportIssue("UNSAFE_URL", "Local or private network addresses cannot be imported." + fallback);
  }
  let addresses: Address[];
  try { addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await resolve(host); }
  catch { throw new ImportIssue("UNREACHABLE_URL", "The job site's address could not be resolved." + fallback, 422); }
  // Reject mixed public/private DNS too. The chosen address is pinned to the socket.
  if (!addresses.length || addresses.some(a => !publicAddress(a.address))) throw new ImportIssue("UNSAFE_URL", "This link resolves to a private, local or reserved network address and cannot be imported." + fallback);
  return { url, address: addresses.find(a => a.family === 4) ?? addresses[0] };
}

export const requestPage: PageRequest = (url, address, milliseconds) => new Promise((resolve, reject) => {
  let settled = false;
  const fail = (error: ImportIssue) => { if (!settled) { settled = true; clearTimeout(timer); req.destroy(); reject(error); } };
  const req = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, {
    method: "GET", agent: false,
    headers: {
      "User-Agent": "STEM-Skills-Prototype/1.0 (public job text importer; no login or bot bypass)",
      Accept: "text/html, application/xhtml+xml", "Accept-Encoding": "identity",
    },
    // DNS is never looked up again between validation and connection.
    lookup: (_hostname, options, cb) => {
      if (options.all) cb(null, [address]);
      else cb(null, address.address, address.family);
    },
  }, res => {
    const status = res.statusCode ?? 0;
    if ([301, 302, 303, 307, 308].includes(status)) {
      settled = true; clearTimeout(timer); res.destroy(); resolve({ status, headers: res.headers, body: "" }); return;
    }
    if (status !== 200) {
      settled = true; clearTimeout(timer); res.destroy(); resolve({ status, headers: res.headers, body: "" }); return;
    }
    if (!/^(text\/html|application\/xhtml\+xml)(?:;|$)/i.test(res.headers["content-type"] ?? "")) {
      fail(new ImportIssue("UNREADABLE_PAGE", "That link did not return an HTML job posting. For document links, download the file yourself and use Upload job description." + fallback, 422)); return;
    }
    let rawSize = 0, decodedSize = 0;
    res.on("data", chunk => { rawSize += chunk.length; if (rawSize > 2 * 1024 * 1024) fail(new ImportIssue("PAGE_LIMIT", "The job page exceeds the safe download limit." + fallback, 422)); });
    const encoding = (res.headers["content-encoding"] ?? "").toLowerCase();
    const decoder = encoding === "gzip" ? createGunzip() : encoding === "br" ? createBrotliDecompress() : encoding === "deflate" ? createInflate() : null;
    if (encoding && encoding !== "identity" && !decoder) { fail(new ImportIssue("UNREADABLE_PAGE", "The job page uses an unsupported transfer encoding." + fallback, 422)); return; }
    const stream = decoder ? res.pipe(decoder) : res;
    const chunks: Buffer[] = [];
    stream.on("data", chunk => {
      decodedSize += chunk.length;
      if (decodedSize > 2 * 1024 * 1024) { decoder?.destroy(); fail(new ImportIssue("PAGE_LIMIT", "The job page expands beyond the safe read limit." + fallback, 422)); }
      else chunks.push(Buffer.from(chunk));
    });
    stream.on("error", () => fail(new ImportIssue("UNREADABLE_PAGE", "The job page could not be read." + fallback, 422)));
    res.on("error", () => fail(new ImportIssue("UNREADABLE_PAGE", "The job page stopped responding." + fallback, 422)));
    stream.on("end", () => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") });
    });
  });
  const timer = setTimeout(() => fail(new ImportIssue("LINK_TIMEOUT", "The job site did not respond in time." + fallback, 422)), milliseconds);
  req.once("error", () => fail(new ImportIssue("UNREACHABLE_URL", "The public job page could not be reached." + fallback, 422)));
  req.end();
});

let activeFetches = 0;
export async function publicHtml(raw: string, deps: { resolve?: Resolver; request?: PageRequest } = {}) {
  if (activeFetches >= 3) throw new ImportIssue("IMPORT_BUSY", "Public link importing is busy. Retry shortly, paste text or upload a document.", 503);
  activeFetches++;
  try { return await fetchWithRedirects(raw, deps); } finally { activeFetches--; }
}
async function fetchWithRedirects(raw: string, deps: { resolve?: Resolver; request?: PageRequest }) {
  const deadline = Date.now() + 15000;
  let current = raw;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const remaining = deadline - Date.now();
    if (remaining < 1) throw new ImportIssue("LINK_TIMEOUT", "The job import took too long." + fallback, 422);
    let timer: NodeJS.Timeout | undefined;
    const target = await Promise.race([
      publicTarget(current, deps.resolve),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new ImportIssue("LINK_TIMEOUT", "The job site's address lookup timed out." + fallback, 422)), remaining); }),
    ]).finally(() => clearTimeout(timer));
    const page = await (deps.request ?? requestPage)(target.url, target.address, Math.max(1, deadline - Date.now()));
    if ([301, 302, 303, 307, 308].includes(page.status)) {
      if (redirects === 3 || !page.headers.location) break;
      try { current = new URL(page.headers.location, target.url).href; } catch { break; }
      continue; // EVERY redirect is revalidated and DNS-pinned.
    }
    if ([404, 410].includes(page.status)) throw new ImportIssue("EXPIRED_LINK", "This posting was not found or may have expired." + fallback, 422);
    if ([401, 403, 429].includes(page.status)) throw new ImportIssue("BLOCKED_LINK", "The site requires login, blocks automated access, or has limited requests. This prototype does not bypass that barrier." + fallback, 422);
    if (page.status !== 200) throw new ImportIssue("UNREADABLE_PAGE", "The site did not return a readable public job posting." + fallback, 422);
    return { html: page.body, sourceUrl: target.url.href };
  }
  throw new ImportIssue("REDIRECT_LIMIT", "The job link has too many or invalid redirects." + fallback, 422);
}
