import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { MINIMUM_CLAUDE_CODE } from "../../statusline/setup/checks";
import { API_TYPES, typeFile, writeApiTypes } from "../api-types";

const types = "declare module 'claude-code' {}\n";
const sha256 = new Bun.CryptoHasher("sha256").update(types).digest("hex");

let root: string;
let server: ReturnType<typeof Bun.serve>;
let requests: number;
let answer: () => Response;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "brain-api-types-"));
  requests = 0;
  answer = () => new Response(types);
  server = Bun.serve({
    port: 0,
    fetch: () => {
      requests += 1;
      return answer();
    },
  });
});

afterEach(async () => {
  await server.stop(true);
  await rm(root, { recursive: true, force: true });
});

const source = () => ({ ...API_TYPES, url: server.url.href, sha256 });
const written = () => Bun.file(path.join(root, typeFile)).text();

async function failure(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error("the promise did not stop with an error");
}

describe("the mods API types", () => {
  test("are those of the minimum Claude Code version of the statusline", () => {
    expect(API_TYPES.claudeCode).toBe(MINIMUM_CLAUDE_CODE);
  });

  test("are downloaded when the file is missing", async () => {
    expect(await writeApiTypes(root, source())).toBe("downloaded");
    expect(await written()).toBe(types);
  });

  test("are kept, with no request, when the file is the pinned one", async () => {
    await Bun.write(path.join(root, typeFile), types);
    expect(await writeApiTypes(root, source())).toBe("present");
    expect(requests).toBe(0);
  });

  test("replace the file that a Claude Code session of another version wrote", async () => {
    await Bun.write(path.join(root, typeFile), "// Written by Claude Code 9.9.9.\n");
    expect(await writeApiTypes(root, source())).toBe("downloaded");
    expect(await written()).toBe(types);
  });

  test("stop on another SHA-256 and write nothing", async () => {
    answer = () => new Response("other bytes");
    const error = await failure(writeApiTypes(root, source()));
    expect(error.message).toContain(`SHA-256 is not ${sha256}`);
    expect(await readdir(root)).toEqual([]);
  });

  test("stop on an HTTP error and write nothing", async () => {
    answer = () => new Response("", { status: 404 });
    const error = await failure(writeApiTypes(root, source()));
    expect(error.message).toContain("HTTP 404");
    expect(await readdir(root)).toEqual([]);
  });
});
