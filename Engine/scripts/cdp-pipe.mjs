import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EventEmitter } from "node:events";

// Chromium accepts NUL-terminated JSON on its inherited fd 3 and replies on fd 4.
// Neither descriptor is named or published. The child owns its normal app lifetime.
export class BrowserPipe {
  constructor(executable, env) {
    const helper = fileURLToPath(new URL("../../../Helpers/CodexProcess", import.meta.url));
    this.child = spawn(helper, ["--launch", executable], {
      env, stdio: ["ignore", "ignore", "inherit", "pipe", "pipe"],
    });
    this.writer = this.child.stdio[3];
    this.reader = this.child.stdio[4];
    this.nextId = 0;
    this.pending = new Map();
    this.sessions = new Map();
    let buffered = "";
    this.reader.setEncoding("utf8");
    this.reader.on("data", chunk => {
      buffered += chunk;
      let end;
      while ((end = buffered.indexOf("\0")) !== -1) {
        const message = JSON.parse(buffered.slice(0, end));
        buffered = buffered.slice(end + 1);
        this.receive(message);
      }
    });
    this.child.on("error", error => this.disconnect(error));
    this.reader.on("end", () => this.disconnect(new Error("Codex pipe closed")));
    this.reader.on("error", error => this.disconnect(error));
    this.writer.on("error", error => this.disconnect(error));
    this.child.on("exit", () => this.disconnect(new Error("Codex exited")));
  }

  receive(message) {
    if (message.id) {
      const waiter = this.pending.get(message.id);
      if (!waiter) return;
      this.pending.delete(message.id);
      clearTimeout(waiter.timer);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
    } else if (message.method === "Target.detachedFromTarget") {
      const session = this.sessions.get(message.params.sessionId);
      if (session) session.closed = true;
      this.sessions.delete(message.params.sessionId);
    } else {
      this.sessions.get(message.sessionId)?.emit(message.method, message.params);
    }
  }

  disconnect(error) {
    if (this.closed) return;
    this.closed = true;
    for (const waiter of this.pending.values()) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
    this.pending.clear();
    for (const session of this.sessions.values()) session.closed = true;
    this.sessions.clear();
  }

  send(method, params = {}, sessionId) {
    if (this.closed) return Promise.reject(new Error("Codex pipe closed"));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Codex timed out on ${method}`));
      }, 15000);
      this.pending.set(id, { resolve, reject, timer });
      this.writer.write(JSON.stringify({id, method, params, sessionId}) + "\0");
    });
  }

  close() {
    this.disconnect(new Error("Workshop owner closed its pipe"));
    this.writer.destroy();
    this.reader.destroy();
    this.child.unref();
  }
  async targets() {
    const {targetInfos} = await this.send("Target.getTargets");
    return targetInfos.filter(t => t.type === "page" && officialPage(t.url))
      .map(t => ({...t, id: t.targetId}));
  }

  async attach(target) {
    const {sessionId} = await this.send("Target.attachToTarget", {targetId: target.id, flatten: true});
    const session = new PageSession(this, sessionId);
    this.sessions.set(sessionId, session);
    try {
      await session.send("Page.enable");
      return session;
    } catch (error) {
      session.close();
      throw error;
    }
  }
}

// Same-document route changes use the query/hash of these two package resources.
function officialPage(value) {
  const url = URL.parse(value);
  return url?.protocol === "app:" && url.host === "-" && !url.username && !url.password &&
    ["/index.html", "/avatar-overlay-composition-surface.html"].includes(url.pathname);
}

class PageSession extends EventEmitter {
  constructor(browser, id) {
    super();
    this.browser = browser;
    this.id = id;
    this.closed = false;
  }
  send(method, params) {
    if (this.closed) return Promise.reject(new Error("Page detached"));
    return this.browser.send(method, params, this.id);
  }
  async evaluate(expression) {
    // Check in the same renderer evaluation as the action. A tab may navigate
    // between enumeration, attach, probing, and a later load/slider callback.
    const guarded = `(function(){if(!(${officialPage.toString()})(location.href))throw Error("Unsupported page");return (${expression.trim().replace(/;$/, "")});})()`;
    const result = await this.send("Runtime.evaluate", {
      expression: guarded, awaitPromise: true, returnByValue: true, userGesture: false,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result?.value;
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.browser.sessions.delete(this.id);
    this.browser.send("Target.detachFromTarget", {sessionId: this.id}).catch(() => {});
  }
}
