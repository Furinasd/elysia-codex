// Keep the application's editor, project picker, title buttons and sidebar in place.
// Only data owned by this module is shared with the native workshop.
function createElyDesk({prefs, urls, ensure, cleanup, key}) {
  const root = document.documentElement;
  const events = new AbortController();
  const listen = (el, name, fn, opts={}) => el.addEventListener(name,fn,{
    ...(typeof opts === "boolean" ? {capture:opts} : opts), signal:events.signal
  });
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.dataset.dreamOwned = "true";
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const button = (name, label, text) => {
    const b = make("button", "", text);
    b.type = "button";
    b.title = label;
    b.setAttribute("aria-label",label);
    b.dataset.elyAction = name;
    return b;
  };
  const url = name => urls[name];
  const companion = createElyCompanion({url, prefs, root, listen});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const control = make("div","ely-tools");
  control.id = "ely-controls";
  const day = button("light","切换日夜");
  const sound = button("sound","声音与问候");
  const focus = button("focus","专注阅读");
  const switcher = button("menu","主题工坊");
  const name = make("span","ely-name","始源花海");
  const paths = {
    moon:"M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",
    sun:"M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
    flower:"M12 13v9m0-2Q5 20 4 15q5 0 8 5m0 0q2-5 8-5-1 5-8 5M9 6a3 3 0 1 1 6 0 3 3 0 1 1 0 6 3 3 0 1 1-6 0 3 3 0 1 1 0-6M13 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
    voice:"M2 9h4l5-4v14l-5-4H2zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
    mute:"M2 9h4l5-4v14l-5-4H2zM16 9l6 6m-6 0 6-6",
    book:"M12 6C9 4 4 4 2 5v14q5-2 10 0 5-2 10 0V5q-5-2-10 1v13",
    play:"M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4",
    expand:"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
    chevron:"M6 9l6 6 6-6"
  };
  function icon(code) {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",paths[code]);
    svg.append(path);
    return svg;
  }
  function draw(b, code) {
    if (b.dataset.elyIcon === code) return;
    b.dataset.elyIcon = code;
    b.replaceChildren(icon(code));
  }
  focus.append(icon("book"));
  switcher.append(icon("flower"),name,icon("chevron"));
  control.append(focus,day,sound,switcher);
  const popup = make("section","ely-menu");
  popup.popover = "auto";
  popup.id = "ely-options";
  popup.setAttribute("aria-label","始源花海工坊");
  const salutation = make("div","ely-greeting");
  const wording = make("div","ely-address","Dear Ely,");
  const headline = make("div","ely-hello","嗨，想我了吗？");
  const play = button("listen0","试听爱莉希雅中文原声");
  play.dataset.elyListen = "0";
  play.append(icon("play"));
  headline.append(play);
  const subtitle = button("next","翻看下一句问候","今天，想一起创造点什么呢？");
  salutation.append(wording,headline,subtitle);
  const seal = button("letter","拆开爱莉的信");
  const stamp = make("img","");stamp.src=urls.seal;stamp.alt="";
  const inbox = make("span","","一封来自爱莉的信");
  seal.append(stamp,inbox);
  const expand = button("art","单独看画"); expand.append(icon("expand"));
  const portrait = make("div","ely-portrait");
  portrait.setAttribute("aria-hidden","true");
  const localAudio = make("input","");
  localAudio.type = "file";localAudio.accept="audio/*";
  let index = 0, tab = 0, line = 0, active = false, pending = null, quiet = false;
  let openStudio=false, placeFrame = 0, lastHome, lastThread, inProgress = false, stopped = false, doneTimer, destroyed = false;
  const labels = ["今天，想一起创造点什么呢？","这一笔，想留下怎样的你？","愿你的好奇心，一直有回声。"];
  const choices = {mode:["auto","day","night"],day:["wine","blush"],pic:["back","letter"],motion:[0,1,2,3],style:[0,1]};
  const style = make("style","");
  style.textContent = '@font-face{font-family:ElyLetter;src:url("'+url("pinyon")+'") format("truetype");font-display:swap}';
  function palette(compact, dark) {
    active = compact;
    if (!compact) {
      delete root.dataset.elyPaper;
      return;
    }
    const paper = (prefs.mode==="auto" ? dark : prefs.mode==="night") ? "ink" : prefs.day;
    if(root.dataset.elyPaper!==paper)root.dataset.elyPaper=paper;
    const still = prefs.motion===0 || prefs.motion===3 || reduce.matches || root.dataset.reducedMotion==="true";
    const focusState = quiet || prefs.motion===3;
    if(root.dataset.elyStill!==String(+still))root.dataset.elyStill=String(+still);
    if(root.dataset.elyFocus!==String(+focusState))root.dataset.elyFocus=String(+focusState);
    return paper;
  }
  const wake = () => window.__elysiaOptionsChanged?.("changed");
  function commit(change) {
    if ("style" in change || change.voice===false || change.effects===false) companion.hush();
    Object.assign(prefs,change);
    pending={...prefs};
    wake();
    ensure();
  }
  const group = (k,labels) => '<div class="ely-group">'+labels.map((text,i)=>
    '<button type="button" data-ely-action="'+k+':'+i+'" aria-pressed="'+(prefs[k]===choices[k][i])+'">'+text+'</button>').join("")+'</div>';
  const toggle = (k,text,checked=prefs[k]) => '<button type="button" class="ely-toggle" role="switch" aria-checked="'+checked+'" data-ely-action="toggle:'+k+'">'+text+'<i></i></button>';
  const row = (k,text) => '<button type="button" class="ely-row" data-ely-action="'+k+'">'+text+'</button>';
  const caption = text => '<div class="ely-caption">'+text+'</div>';
  const heads = ["画稿与纸色","动效","声音与问候"];
  function paintPanel() {
    popup.dataset.paper=root.dataset.elyPaper;
    const pos = popup.scrollTop;
    const current = popup.contains(document.activeElement) && document.activeElement.dataset.elyAction;
    let html='<div class="ely-head"><b>主题工坊</b>'+row("close","关闭")+'</div><div class="ely-tabs">'+
      heads.map((t,i)=>'<button type="button" aria-pressed="'+(tab===i)+'" data-ely-action="tab:'+i+'">'+t+'</button>').join("")+'</div>';
    if (tab===0) {
      html += toggle("enabled","主题美化",true)+group("mode",["跟随客户端","日间","月下蔷薇"])+caption("日间纸色")+group("day",["象牙酒红","瓷白玫瑰"])+caption("常驻画稿")+'<div class="ely-picks">';
      const night=root.dataset.elyPaper==="ink";
      for(const [i,key] of (night?["nocturne","billet"]:["back","letter"]).entries()){
        html+='<button type="button" data-ely-action="pic:'+i+'" aria-pressed="'+(prefs.pic===choices.pic[i])+'"><img alt="" src="'+url(key)+'">'+(i?"来信":"回眸")+'</button>';
      }
      html+='</div>'+row("art","单独看画") + toggle("focus","专注阅读",quiet||prefs.motion===3);
    } else if(tab===1) {
      html+=caption("动效强度")+group("motion",["静谧","轻柔","绽放","沉浸"])+
        caption(["保留插画，暂停动画。","轻轻落下几片花瓣。","问候与完成时，花瓣散开。","收起人物、落瓣与自动声音。"][prefs.motion])+
        toggle("petals","问候时落瓣")+toggle("reward","完成时送花")+toggle("stamp","收藏时落印")+
        row("demo","预览完成反馈");
      if(reduce.matches||root.dataset.reducedMotion==="true")html+=caption("系统或客户端已启用减少动态效果。");
    } else {
      html+=toggle("voice","自动语音")+group("style",["中文原声","只听语气词"]);
      for(const [i,k] of ["greet","finish"].entries()){
        const custom=!!urls["custom"+i];
        const phrase=custom?"本页已导入":(prefs.style?["嗨～","轻笑"]:["嗨，想我了吗？","真棒，夸夸你哦。"])[i];
        html+='<div class="ely-sample">'+toggle(k,i?"完成":"问候")+'<span>'+phrase+'</span>'+row("listen"+i,"试听")+row((custom?"clear":"import")+i,custom?"还原":"导入")+'</div>';
      }
      html+=caption(url("welcome")?"《崩坏3》爱莉希雅 · 中文配音 宴宁。导入仅在本页生效。":"在桌面工坊的「声音与问候」获取中文原声，或导入本页音频。")+toggle("effects","水晶提示音")+
        '<div class="ely-audition">'+row("hello","问候")+row("mark","书签")+row("done","完成")+'</div>'+
        '<label>音量 <input aria-label="音量" type="range" min="0" max="100" value="'+Math.round(100*prefs.volume)+'"><output>'+Math.round(100*prefs.volume)+'%</output></label>';
    }
    popup.innerHTML=html+'<div class="ely-foot">'+row("studio","打开桌面工坊 ↗")+row("close","完成")+'</div>';
    popup.scrollTop=pos;
    if(current)popup.querySelector('[data-ely-action="'+current+'"]')?.focus({preventScroll:true});
  }
  function reportError(message="设置未保存，请在桌面工坊重新应用。") {
    const note=make("p","ely-caption",message);
    note.role="alert"; popup.prepend(note);
    if (!popup.matches(":popover-open")) popup.showPopover();
  }
  function position() {
    placeFrame=0;
    if (!active||destroyed) return;
    // Only use an unoccupied stretch of native title bar. Re-evaluate after
    // route, Shell and window changes without moving any native control.
    const bar=[...document.querySelectorAll("header[data-app-shell-titlebar]")].find(el=>el.offsetWidth);
    if (!bar) {control.hidden=true;return}
    const bounds=bar.getBoundingClientRect();
    const left=Math.max(105,document.querySelector("main[data-elysia-surface]")?.getBoundingClientRect().left||0);
    const rects=[...bar.querySelectorAll('button,a,[role="button"],input,[role="tab"],[data-elysia-bookmarks]')].filter(el=>el.offsetWidth&&el.checkVisibility()).map(el=>el.getBoundingClientRect()).filter(r=>r.bottom>bounds.top&&r.top<bounds.bottom).sort((a,b)=>b.right-a.right);
    const gap=width=>{
      let end=Math.min(innerWidth,bounds.right)-10;
      for (const b of rects) if(b.left<end+6&&b.right>end-width-6)end=b.left-8;
      return end-width>left+6 ? end : 0;
    };
    const width=focus.hidden?177:211;
    const full=gap(width),small=full||gap(36);
    control.classList.toggle("ely-mini",!full);
    control.style.right=Math.max(8,innerWidth-(small||bounds.right)+2)+"px";
    control.style.top=Math.round(small?bounds.top+Math.max(3,(bounds.height-30)/2):bounds.bottom+5)+"px";
    popup.style.right=Math.max(10,Math.min(innerWidth-374,parseFloat(control.style.right)))+"px";
    popup.style.top=(bounds.bottom+6)+"px";
  }
  function schedule(){if(!placeFrame)placeFrame=requestAnimationFrame(position)}
  function suspend(){
    const point = switcher.getBoundingClientRect();
    const restore=button("resume","恢复主题美化","❀");
    restore.id="ely-restore";
    restore.style.cssText="position:fixed;z-index:30;right:"+Math.max(8,innerWidth-point.right)+"px;top:"+point.top+"px;width:30px;height:30px;color:inherit;cursor:pointer;font-size:20px;border-radius:50%;-webkit-app-region:no-drag";
    const change=pending;
    cleanup();
    let resume=false, saved=change;
    const destroy=()=>{restore.remove();delete window[key]};
    window[key]={cleanup(){destroy();return true},desk:{destroy,takeChange(){
      if(saved){const v=saved;saved=null;if(resume)wake();return v}
      if(resume){resume=false;return "resume"}
    },reportError(){restore.textContent="重试";restore.disabled=false}}};
    restore.onclick=()=>{restore.disabled=true;resume=true;wake()};
    document.body.append(restore);
    if(saved)wake();
  }
  function action(e) {
    const target=e.target.closest?.("[data-ely-action]");
    if (!target) return;
    e.stopPropagation();
    const [cmd,arg]=target.dataset.elyAction.split(":");
    if(cmd==="menu"||cmd==="sound"){
      if(popup.matches(":popover-open")&&tab===(cmd==="sound"?2:0)){popup.hidePopover();return}
      tab=cmd==="sound"?2:0;paintPanel();position();
      if(!popup.matches(":popover-open"))popup.showPopover();
      popup.querySelector("button")?.focus({preventScroll:true});return;
    }
    if(cmd==="close"){popup.hidePopover();return}
    if(cmd==="studio"){
      popup.hidePopover();
      openStudio=true;wake();return;
    }
    if(cmd==="tab"){tab=Number(arg);paintPanel();popup.scrollTop=0;return}
    if(cmd==="next"){subtitle.textContent=labels[++line%labels.length];return}
    if(cmd==="letter"){inbox.textContent="重读爱莉的信";companion.showLetter();return}
    if(cmd==="art"){popup.hidePopover();companion.viewArt(prefs.pic);return}
    if(cmd==="listen0"||cmd==="listen1"){companion.playVoice(Number(cmd.at(-1)));return}
    if(["hello","done","mark"].includes(cmd)){companion.playChime(cmd);return}
    if(cmd==="demo"){popup.hidePopover();companion.done();return}
    if(cmd.startsWith("import")){index=Number(cmd.at(-1));localAudio.click();return}
    if(cmd.startsWith("clear")){
      const k="custom"+cmd.at(-1);companion.hush();URL.revokeObjectURL(urls[k]);delete urls[k];paintPanel();return;
    }
    if(cmd==="light")commit({mode:root.dataset.elyPaper==="ink"?"day":"night"});
    if(cmd==="focus"||arg==="focus") {
      quiet=!quiet;
      if(prefs.motion===3){quiet=false;commit({motion:1})}else ensure();
    } else if(cmd==="toggle") {
      if (arg==="enabled"){suspend();return}
      commit({[arg]:!prefs[arg]});
    } else if(Object.hasOwn(choices,cmd)){
      if(cmd==="motion")quiet=false;
      commit({[cmd]:choices[cmd][Number(arg)],...(cmd==="day"?{mode:"day"}:{})});
    }
    if (popup.matches(":popover-open"))paintPanel();
  }
  listen(localAudio,"change",()=>{
    const file=localAudio.files[0];localAudio.value="";
    if(!file)return;
    if(!file.type.startsWith("audio/")||file.size>12*1024*1024){reportError("请选择 12 MB 以内的音频片段。");return}
    const src=URL.createObjectURL(file),probe=new Audio(),k="custom"+index;
    probe.onerror=()=>{URL.revokeObjectURL(src);if(!destroyed)reportError("当前音频格式无法播放。")};
    probe.onloadedmetadata=()=>{
      if(destroyed){URL.revokeObjectURL(src);return}
      companion.hush();
      if(urls[k])URL.revokeObjectURL(urls[k]);
      urls[k]=src;paintPanel();
    };
    probe.src=src;
  });
  for(const n of [control,popup,seal,expand,salutation])listen(n,"click",action);
  listen(popup,"input",e=>{
    if(e.target.type!=="range")return;
    commit({volume:Number(e.target.value)/100});
    e.target.nextElementSibling.textContent=e.target.value+"%";
  });
  listen(popup,"beforetoggle",e=>{if(e.newState==="closed")companion.hush()});
  listen(window,"resize",schedule);
  listen(reduce,"change",ensure);
  const stopSelector='[data-testid="stop-button"],[aria-label="停止流式传输"],button[aria-label="Stop generating"],button[aria-label="停止生成"],button[aria-label="停止回答"]';
  listen(document,"click",e=>{if(e.target.closest?.(stopSelector))stopped=true},true);
  function track(thread, main) {
    const onTask=thread&&main.dataset.elysiaSurface==="task";
    const busy=onTask&&[...main.querySelectorAll(stopSelector)].some(el=>el.offsetWidth);
    if(lastThread!==thread){
      clearTimeout(doneTimer);lastThread=thread;stopped=false;
    }else if(onTask&&inProgress&&!busy&&!stopped) {
      clearTimeout(doneTimer);
      doneTimer=setTimeout(()=>{
        if(!thread.isConnected||!thread.clientWidth||inProgress||document.hidden||!document.hasFocus()||
          main.querySelector('[role="alertdialog"],[data-codex-approval-surface],[data-request-input-activity-root]'))return;
        const run=[...thread.querySelectorAll("[data-turn-key]")].at(-1);
        if(!run?.querySelector('[data-markdown-text-style],.markdown')||run.querySelector('[role="alert"]'))return;
        const editor=main.querySelector('[contenteditable="true"][role="textbox"]');
        if(editor?.textContent.trim())return;
        companion.done();
      },550);
    }
    if(!busy)stopped=false;
    inProgress=!!busy;
  }
  function refresh({compact,main,home,homeMode,titleHost,thread,auxiliaryPage}) {
    if(!compact||!main) {
      for(const el of [control,popup,portrait,salutation,seal,expand])el.remove();
      companion.update();lastHome=null;lastThread=null;inProgress=false;
      return;
    }
    if(!control.isConnected) document.body.append(control,popup);
    if(!style.isConnected) document.head.append(style);
    control.hidden=false;
    const night=root.dataset.elyPaper==="ink";
    if (popup.matches(":popover-open") && popup.dataset.paper!==root.dataset.elyPaper) paintPanel();
    const reading=root.dataset.elyFocus==="1";
    draw(day,night?"sun":"moon");
    draw(sound,prefs.effects||prefs.voice?"voice":"mute");
    focus.hidden=!thread&&!quiet;
    focus.setAttribute("aria-pressed",String(reading));
    if(reading)name.textContent!=="专注中"&&(name.textContent="专注中");
    else if(name.textContent!=="始源花海")name.textContent="始源花海";
    const canShow=!reading&&!auxiliaryPage;
    if(canShow&&(home||thread)){
      const art=night?(prefs.pic==="letter"?"billet":"nocturne"):prefs.pic;
      if(portrait.dataset.art!==art){
        portrait.style.backgroundImage='url("'+url(art)+'")';
        portrait.dataset.art=art;
      }
      if(portrait.parentElement!==main)main.prepend(portrait);
    }else portrait.remove();
    const codex=canShow&&home&&homeMode==="codex";
    if(codex&&titleHost) {
      if(salutation.nextElementSibling!==titleHost)titleHost.before(salutation);
    }else salutation.remove();
    if(codex){
      if(seal.parentElement!==main)main.append(seal,expand);
      if(lastHome!==home&&!home.querySelector('[contenteditable="true"]')?.textContent.trim())companion.greet();
    } else {seal.remove();expand.remove()}
    lastHome=home;
    track(thread,main);
    companion.update();
    schedule();
  }
  return {
    palette, refresh, mark:companion.mark,
    takeChange(){
      if (pending) {const x=pending;pending=null;if(openStudio)wake();return x}
      if (openStudio) {openStudio=false;return "studio"}
    },
    receive(values){Object.assign(prefs,values,pending);ensure();if(popup.matches(":popover-open"))paintPanel()},
    reportError,
    destroy(){
      destroyed=true;
      events.abort();cancelAnimationFrame(placeFrame);clearTimeout(doneTimer);
      companion.destroy();
      for(const el of [control,popup,portrait,salutation,seal,expand,style])el.remove();
      for(const k of ["custom0","custom1"])if(urls[k])URL.revokeObjectURL(urls[k]);
      for(const attr of ["elyPaper","elyStill","elyFocus"])delete root.dataset[attr];
    }
  };
}
