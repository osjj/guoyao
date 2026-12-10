import assert from "node:assert/strict";
import test from "node:test";
import type { ImapFlow } from "imapflow";
import { fetchInboundSource } from "../src/lib/mailbox/inbound-source";

const uid = 2791;
const limit = 25 * 1024 * 1024;

function mailbox(source: Buffer, firstReadLength = source.length): Pick<ImapFlow, "fetchOne" | "usable"> {
  return {
    usable: true,
    async fetchOne(requestedUid, query, options) {
      assert.equal(requestedUid, uid);
      assert.equal(options?.uid, true);
      assert.ok(typeof query.source === "object");
      const { start = 0, maxLength } = query.source;
      assert.ok(maxLength && maxLength <= limit + 1);
      const end = Math.min(start + maxLength, start === 0 ? firstReadLength : source.length);
      return { uid, seq: 1, source: source.subarray(start, end) };
    },
  };
}

test("QQ UID 2791 imports all 28,524 bytes when the advertised size is 28,381", async () => {
  const source = Buffer.alloc(28_524, 65);
  const result = await fetchInboundSource(mailbox(source), uid, 28_381);
  assert.ok(result);
  assert.deepEqual(result.raw, source);
  assert.ok(result.bytes >= source.length);
});

test("an overreported size is accepted only when the source really ends there", async () => {
  const source = Buffer.from("a complete message");
  const result = await fetchInboundSource(mailbox(source), uid, 100);
  assert.ok(result);
  assert.deepEqual(result.raw, source);
  await assert.rejects(fetchInboundSource(mailbox(source, 8), uid, 100), /incomplete/);
});

test("the 25 MiB boundary applies to actual bytes even when the advertised size is lower", async () => {
  const source = Buffer.alloc(limit + 1, 65);
  const atLimit = await fetchInboundSource(mailbox(source.subarray(0, limit)), uid, limit - 1);
  assert.ok(atLimit);
  assert.equal(atLimit.raw?.length, limit);
  const oversized = await fetchInboundSource(mailbox(source), uid, limit - 1);
  assert.ok(oversized);
  assert.equal(oversized.raw, null);
  assert.ok(oversized.bytes >= limit + 1);
});
