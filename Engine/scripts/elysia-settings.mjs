import path from "node:path";
import { json, save, stateRoot } from "./session-control.mjs";

const file = path.join(stateRoot, "elysia5.json");
export const defaults = Object.freeze({
  day:"wine", mode:"auto", pic:"back", motion:1, voice:false, style:0,
  effects:true, volume:0.68, greet:true, finish:true, petals:true, reward:true, stamp:true
});
const choices = { day:["wine","blush"], mode:["auto","day","night"], pic:["back","letter"], motion:[0,1,2,3], style:[0,1] };
export function validated(value) {
  const clean = {};
  for (const key of Object.keys(defaults)) {
    const v = value?.[key];
    const valid = choices[key] ? choices[key].includes(v) :
      key === "volume" ? Number.isFinite(v) && v >= 0 && v <= 1 : typeof v === "boolean";
    if (!valid) throw new Error("工坊选项不合法 · " + key);
    clean[key] = v;
  }
  return clean;
}
export async function readSettings(still) {
  const stored = await json(file);
  return stored ? validated(stored) : { ...defaults, motion:still ? 0 : 1 };
}
// The binding is only a wake-up. Read the fixed schema in the verified
// top-level document. Never interpret a renderer-supplied path or command.
const signal = "__elysiaOptionsChanged";
export async function bindOptions(session) {
  if (session.elysiaBound) return;
  await session.send("Runtime.addBinding", {name:signal});
  session.on("Runtime.bindingCalled", e => {
    if (e.name === signal && e.payload === "changed") session.elysiaPending = true;
  });
  session.elysiaBound = true;
}
export async function receiveOptions(session) {
  session.elysiaPending = false;
  const value = await session.evaluate('window.__CODEX_DREAM_SKIN_STATE__?.desk?.takeChange()');
  if (!value) return;
  if (value === "resume" || value === "studio") return value;
  const settings = validated(value);
  await save(file, settings);
  return settings;
}
