function rasterSignature(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) return "gif";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function verifiedInlineImageMime(content: Uint8Array) {
  const bytes = Buffer.from(content.buffer, content.byteOffset, content.byteLength);
  const format = rasterSignature(bytes);
  if (!format || bytes.length > 10 * 1024 * 1024) return null;
  try {
    // Reject mislabeled/truncated data and bound decompression, including the frames of animations.
    const { default: sharp } = await import("sharp");
    const image = sharp(bytes, { animated: true, failOn: "warning", limitInputPixels: 64_000_000 });
    if ((await image.metadata()).format !== format) return null;
    await image.resize({ width: 1, height: 1, fit: "inside" }).png().toBuffer();
    return `image/${format}` as const;
  } catch {
    return null;
  }
}
