// 仅包装网络传输，业务错误、解码、SHA-256 和写盘错误不进重试循环。
export function guard(signal) {
  if (signal?.aborted) throw new DOMException('已取消下载', 'AbortError');
}

export function link(parent, child) {
  const abort = () => child.abort();
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, {once:true});
  return () => parent?.removeEventListener('abort', abort);
}

export function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    guard(signal);
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(new DOMException('已取消下载', 'AbortError'));
    }
    signal?.addEventListener('abort', abort, {once:true});
  });
}

function retryAfter(value) {
  if (!value) return 0;
  const ms = /^\d+$/.test(value) ? Number(value)*1000 : Date.parse(value)-Date.now();
  return Number.isNaN(ms) ? 0 : Math.max(0, ms);
}

async function attempt(url, init, {signal, timeout, format, unauthorized}) {
  guard(signal);
  const local = new AbortController();
  const unlink = link(signal, local);
  let expired = false;
  const timer = setTimeout(() => { expired=true; local.abort(); }, timeout);
  let response;
  try {
    response = await fetch(url, {...init, signal:local.signal});
    guard(signal);
    if (!response.ok) {
      const status = response.status;
      if (status === 401) unauthorized?.();
      const error = Object.assign(new Error(status === 401 ? '请重新登录' :
        status === 403 ? '无权下载该资料' : '请求失败（HTTP '+status+'）'), {
        status, retryable:[408,429,500,502,503,504].includes(status),
        retryMs:retryAfter(response.headers.get('Retry-After'))
      });
      // 会员 API 可能提供更具体的错误提示。非 JSON 的 401 也必须清会话。
      if (format === 'json' && !error.retryable && status !== 401) {
        const detail = await response.json().catch(() => null);
        if (typeof detail?.error === 'string') error.message = detail.error;
      } else {
        local.abort();
      }
      throw error;
    }
    // 必须 await 到响应体读完才能清理定时器及父信号监听。
    const result = format === 'json' ? await response.json() : await response.blob();
    guard(signal);
    return result;
  } catch (e) {
    guard(signal);
    if (expired) throw Object.assign(new Error('请求超时，请稍后重试'), {retryable:true});
    if (e instanceof TypeError && (!response || response.ok)) {
      throw Object.assign(new Error('网络传输失败，请稍后重试'), {retryable:true});
    }
    throw e;
  } finally {
    clearTimeout(timer);
    unlink();
  }
}

export async function transfer(url, init, options) {
  const {signal, retry=false} = options;
  for (let i=0; ; i++) {
    try {
      return await attempt(url, i && init.method !== 'POST' ?
        {...init, cache:'reload'} : init, options);
    } catch (e) {
      guard(signal);
      if (!retry || !e.retryable || i>=2 || e.retryMs>30000) throw e;
      const backoff = 500 * 2**i + Math.floor(Math.random()*250);
      await wait(Math.max(e.retryMs || 0, backoff), signal);
    }
  }
}
