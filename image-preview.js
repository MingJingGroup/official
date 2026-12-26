// 官网、分镜和需求表共用。只接管明确标记为预览的图片，保留导航和选择控件。
(() => {
  'use strict';
  const dialog = document.createElement('dialog');
  dialog.id = 'mjImagePreview';
  dialog.setAttribute('aria-labelledby', 'mjImageTitle');
  dialog.innerHTML = `
    <div class="mj-image-bar">
      <h2 id="mjImageTitle"></h2>
      <button type="button" aria-label="关闭图片预览" autofocus>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 5l14 14M19 5L5 19"/></svg>
      </button>
    </div>
    <img alt="">
    <p id="mjScanHint">请用微信扫码或长按识别二维码</p>
    <p role="alert" hidden>图片暂时无法加载，请关闭后重试。</p>`;

  // 需求表只允许内联样式，预览不改变该页的安全策略。
  const style = document.createElement('style');
  style.textContent = `
    [data-preview]{cursor:zoom-in}
    [data-preview]:focus-visible{outline:3px solid #cd8a47;outline-offset:3px}
    html:has(#mjImagePreview[open], #preview[open]){overflow:hidden}
    #mjImagePreview{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;border:0;
      width:fit-content;max-width:94vw;max-height:93vh;max-height:93dvh;overflow:auto;overscroll-behavior:contain;
      border-radius:16px;color:#183c31;background:#fff;box-shadow:0 24px 90px #03110f45}
    #mjImagePreview::backdrop{background:#071916bd;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    #mjImagePreview .mj-image-bar{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;
      padding:10px 12px 10px 20px;gap:16px;background:#faf9f4;border-bottom:1px solid #173c3118}
    #mjImageTitle{margin:0;font:600 clamp(16px,2vw,20px)/1.45 "Songti SC","STSong",serif;letter-spacing:.04em}
    #mjImagePreview button{display:grid;place-items:center;width:40px;height:40px;flex:none;background:#173c310d;
      color:inherit;border:none;border-radius:50%;cursor:pointer;padding:0}
    #mjImagePreview button:hover{background:#183c31;color:#fff}
    #mjImagePreview svg{width:19px;height:19px}
    #mjImagePreview img{display:block;object-fit:contain;width:auto;height:auto;margin:auto;
      max-width:min(94vw,1600px);max-height:calc(93vh - 62px);max-height:calc(93dvh - 62px);-webkit-touch-callout:default;user-select:auto}
    #mjImagePreview p{font:14px/1.6 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
      padding:12px 18px;margin:0;color:#466257;text-align:center;background:#faf9f4}
    #mjImagePreview.is-qr{width:min(92vw,400px)}
    #mjImagePreview.is-qr img{width:100%;max-height:calc(93vh - 114px);max-height:calc(93dvh - 114px)}
    #mjImagePreview [hidden]{display:none}
    @media(max-height:470px){
      #mjImagePreview .mj-image-bar{padding-block:3px}
      #mjImagePreview.is-qr img{max-height:calc(93dvh - 86px)}
      #mjImagePreview p{font-size:12px;padding:7px 12px}
    }
    @media(prefers-reduced-motion:no-preference){
      #mjImagePreview[open]{animation:mj-image-in .22s ease-out}
      @keyframes mj-image-in{from{opacity:0;transform:translateY(6px) scale(.985)}}
    }`;
  document.head.append(style);
  document.body.append(dialog);
  const image = dialog.querySelector('img');
  const title = dialog.querySelector('h2');
  const hint = dialog.querySelector('#mjScanHint');
  const error = dialog.querySelector('[role=alert]');
  function show(trigger) {
    if (dialog.open) return;
    const source = trigger.matches('img') ? trigger :
      trigger.querySelector('img:last-of-type') || document.getElementById(trigger.dataset.preview);
    if (!source) return;
    const qr = trigger.dataset.preview === 'wechat';
    dialog.classList.toggle('is-qr', qr);
    title.textContent = qr ? '微信联系明境' : source.alt || '图片预览';
    if (qr) dialog.setAttribute('aria-describedby', hint.id);
    else dialog.removeAttribute('aria-describedby');
    hint.hidden = !qr;
    error.hidden = true;
    image.hidden = false;
    image.alt = source.alt;
    image.src = source.src || source.currentSrc;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  image.onerror = () => {
    if (!dialog.open) return;
    image.hidden = hint.hidden = true;
    error.hidden = false;
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  // 需求表的本地附件沿用独立的图纸预览，也可以点击遮罩返回。
  for (const viewer of document.querySelectorAll('#mjImagePreview, dialog#preview')) {
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const r = viewer.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
    });
  }
  // Esc 仅关闭最上层的原生弹框，避免分镜也处理按键。
  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('close', () => {
    if (!dialog.open) image.removeAttribute('src');
  });
  for (const trigger of document.querySelectorAll('[data-preview]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    if (trigger.matches('img')) {
      trigger.setAttribute('role', 'button');
      trigger.tabIndex = 0;
      trigger.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) show(trigger);
      });
    }
    trigger.addEventListener('click', () => show(trigger));
  }
})();
