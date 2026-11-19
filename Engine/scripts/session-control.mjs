import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { constants } from "node:fs";
import { randomUUID } from "node:crypto";

export const stateRoot = path.join(os.homedir(), "Library/Application Support/QingyuThemeStudio");
export const stateFile = path.join(stateRoot, "state.json");
export const requestFile = path.join(stateRoot, "session-request.json");
export const themeDir = path.join(stateRoot, "theme");
export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function readData(file, maxBytes) {
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxBytes) throw new Error("Invalid theme data file: " + path.basename(file));
    const buffer = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < buffer.length) {
      const {bytesRead} = await handle.read(buffer, offset, buffer.length - offset);
      if (!bytesRead) throw new Error("Theme data changed during read");
      offset += bytesRead;
    }
    return buffer;
  } finally {
    await handle.close();
  }
}
export async function json(file) {
  try {
    return JSON.parse(await readData(file, 65536));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}
export async function save(file, data) {
  const tmp = file + "." + randomUUID();
  await fs.writeFile(tmp, JSON.stringify(data), {mode: 0o600, flag: "wx"});
  try { await fs.rename(tmp, file); } catch (error) { await fs.unlink(tmp); throw error; }
}
export async function request(action) {
  if (!["apply", "pause", "status"].includes(action)) throw new Error("Unknown workshop action");
  const session = await json(stateFile);
  if (session?.transport !== "pipe" || !session.generation || session.session === "closed") {
    throw new Error("没有活动的隔离主题会话");
  }
  const id = randomUUID();
  await save(requestFile, {action, generation: session.generation, id});
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const state = await json(stateFile);
    if (state?.generation !== session.generation || state.session === "closed") break;
    if (state.ack === id) {
      if (state.error) throw new Error(state.error);
      return state;
    }
    await delay(100);
  }
  throw new Error("隔离主题引擎未确认操作，请重新应用主题");
}
