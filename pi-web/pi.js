"use strict";
// Baut auf dem Display, dem Markdown-Renderer und den Gesten des GuOS-Kiosks auf.
window.createGuOsTest = function ({$, show, log, ui, kbShow, power, up, state, audio}) {
  const view = $("view");
  const symbols = {
    camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
    phone:'<path d="M5 3h4l1 5-3 2q2 5 7 7l2-3 5 1v4q0 2-3 2C10 21 3 14 3 6q0-3 2-3Z"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2c0-6 16-6 16 0v2"/>',
    mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
    mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/>',
    cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M10 10h4v4h-4z"/>',
    back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
    home:'<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3Z"/>',
    arrow:'<path d="m9 5 7 7-7 7"/>',
    send:'<path d="M12 21V3m-7 7 7-7 7 7"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2.5-3 2.5-3 5m0 3h.01"/>',
    power:'<path d="M12 2v9M7 5a9 9 0 1 0 10 0"/>',
    chat:'<path d="M21 11a9 8 0 0 1-9 8l-8 2 1-5a9 8 0 1 1 16-5ZM8 11h.01m4 0h.01m4 0h.01"/>',
    stop:'<rect x="5" y="5" width="14" height="14" fill="currentColor"/>',
    rotate:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    download:'<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>'
  };
  const icon = k => k ? '<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[k]+'</svg>' : "";
  function button(node, label, symbol, action, cls="") {
    const b = document.createElement("button");
    b.type="button"; b.className=cls; b.innerHTML=icon(symbol);
    b.append(document.createTextNode(label)); b.onclick=action; node.append(b);
    return b;
  }
  let assistant, demo, sys, page="home", rotation=180, preview, photoURL, busy=false;
  let mic, recorder, monitor=false, session=0, micTimer, playback;
  const fail = () => "Verbindung zum Pi prüfen und nochmals versuchen.";
  const lamp = () => $("connection").classList.toggle("ok", !!sys);
  async function read(url) {
    const r=await fetch(url,{signal:AbortSignal.timeout(7000)});
    if(!r.ok)throw Error(fail());
    return r.json();
  }
  async function refresh() {
    try {
      sys=await read("/status");
      $("stats").textContent=sys.model.replace("Raspberry ","")+"  ·  "+sys.temperature.toLocaleString("de-CH")+" °C";
    } catch {sys=null; $("stats").textContent="Pi nicht erreichbar"}
    lamp(); update();
  }
  function update(){
    const s=state();
    $("net").textContent=sys?"Pi online":"Pi offline";
    if(playback)playback.muted=s.muted;
    $("power").setAttribute("aria-label",s.on?"Ruhezustand":"Aufwecken");
    $("power").title=$("power").getAttribute("aria-label");
    $("power").classList.toggle("asleep",!s.on);
    $("txt").disabled=$("submit").disabled=!s.on || !!s.call;
    assistant?.render();
    $("mic").textContent=(mic||$("mic").classList.contains("on"))?"MIC":"";
    $("rt").textContent=monitor?"PEGEL":"";
    if(mic) $("strip").textContent=monitor?"Pegeltest · Doppelklick beendet":"Aufnahme · zum Anhören loslassen";
    if(s.call)page="call";
  }
  function leaveView(){
    if(assistant){
      const old=assistant;assistant=null;old.close();
      $("txt").value="";
      document.querySelector(".keyhint").innerHTML="<kbd>Leertaste</kbd> für den Mikrofontest halten";
    }
    $("txt").placeholder="Befehl eingeben, z. B. «Status»";
    if(preview){preview.abort();preview=null}
    stopAudio();
    page="other";
  }
  function screen(title, text="", back=home) {
    show("# "+title+(text?"\n\n"+text:""));
    if(back)button(view,"Zurück","back",back,"back");
  }
  function row(label, symbol, action, hint=""){
    const b=button(view,label,symbol,action,"option");
    if(hint){const tag=document.createElement("small");tag.textContent=hint;b.append(tag)}
    b.insertAdjacentHTML("beforeend",icon("arrow"));
  }
  function home(){
    if(!state().on || state().call)return;
    kbShow(false);
    show("");
    page="home";
    const bars=[3,6,13,7,17,24,9,5,10,20,31,19,7,12,26,13,6,14,7,4,10,5,3];
    view.innerHTML='<div class="welcome"><div class="wave">'+bars.map(h=>'<i style="height:'+h+'px"></i>').join("")+
      '</div><h1>GuOS</h1><p>Was möchtest du testen?</p></div>';
    row("Assistent","mic",openAssistant,"KI");
    row("Kamera","camera",camera,"Pi");
    row("Kontakte","user",()=>examples("kontakte"));
    row("Posteingang","mail",()=>examples("mails"));
    row("Signal","chat",()=>examples("signal"));
    row("Gerätestatus","cpu",system);
    view.insertAdjacentHTML("beforeend",'<p class="foot">Kontakte und Nachrichten sind Beispiele.</p>');
  }
  function openAssistant(){
    kbShow(false);screen("Assistent");page="assistant";
    $("txt").value="";$("txt").placeholder="Frage an OpenAI eingeben";
    document.querySelector(".keyhint").innerHTML="<kbd>Leertaste</kbd> zum Sprechen halten";
    assistant=window.guAssistant({view,button,home,state,audio,read,up,capture:async()=>{
      const r=await requestCamera("photo",AbortSignal.timeout(20000));
      return r.blob();
    }});
  }
  async function system(){
    screen("Gerätestatus","Daten werden geladen …");
    page="status"; await refresh();
    if(page!=="status")return;
    if(!sys){screen("Pi offline",fail());button(view,"Erneut prüfen","rotate",system);return}
    const mins=Math.floor(sys.uptime/60);
    screen(sys.model,"**"+sys.host+"** · "+sys.os+"\n\n---\n\n"+
      ["WLAN "+(sys.wifi?"verbunden":"getrennt"),"CPU "+sys.temperature.toLocaleString("de-CH")+" °C",
      "RAM verfügbar "+sys.memory+" MiB","Speicher frei "+sys.free.toLocaleString("de-CH")+" GiB",
      "Laufzeit "+Math.floor(mins/60)+" h "+mins%60+" min"].join("\n\n"));
    button(view,"Aktualisieren","rotate",system);
    log("Systemdaten vom Pi gelesen");
  }
  async function examples(kind) {
    const title={mails:"Posteingang",kontakte:"Kontakte",signal:"Signal"}[kind];
    screen(title,"Beispieldaten");page=kind;
    try{demo=demo||await read("/demo")}catch{if(page===kind)screen(title,fail());return}
    if(page!==kind)return;
    for(const item of demo[kind]){
      const label=item.betreff||item.name;
      row(label,kind==="mails"?"mail":kind==="signal"?"chat":"user",()=>{
        const text=kind==="mails"?item.von+"\n\n"+item.text:
          kind==="signal"?item.nachrichten.map(m=>"**"+m.von+"**\n\n"+m.text).join("\n\n"):
          "["+item.telefon+"](tel:"+item.telefon.replaceAll(" ","")+")\n\n"+item.email+"\n\nNummer antippen für einen Testanruf.";
        screen(label,text,()=>examples(kind));
        log("Beispiel geöffnet · "+label);
      });
    }
    log(title+" · Beispieldaten");
  }
  function command(text){
    if(!state().on || state().call)return;
    if(assistant)return assistant.text(text);
    const q=text.trim().toLowerCase();
    if(/assistent|^ki$/.test(q))return openAssistant();
    if(/^(home|start|zurück|menü|hilfe)$/.test(q))return home();
    if(/kamera|foto|bild/.test(q))return camera();
    if(/kontakt|adressbuch/.test(q))return examples("kontakte");
    if(/post|mail/.test(q))return examples("mails");
    if(/signal|chat/.test(q))return examples("signal");
    if(/status|temperatur|speicher|system|wlan/.test(q))return system();
    if(/anruf|telefon/.test(q))return $("ring").click();
    screen("Lokaler Test","Probiere **Kamera**, **Kontakte**, **Post**, **Signal**, **Anruf** oder **Status**.\n\nDer KI-Dienst ist ausgeschaltet.");
  }

  // Fotos bleiben im Tab. Erst «Speichern» legt eine Datei auf dem Mac an.
  async function requestCamera(kind,signal){
    const r=await fetch("/"+kind+"/"+rotation,{method:"POST",headers:{"X-GuOS":"camera"},signal});
    if(!r.ok)throw Error((await r.json()).error || fail());
    return r;
  }
  function camera(){
    if(!state().on||state().call)return;
    screen("Kamera");page="camera";
    view.insertAdjacentHTML("beforeend",'<div class="finder" id="finder"><img id="image" hidden alt="Pi-Kamera"><span id="placeholder">'+icon("camera")+'</span></div><p id="notice" role="status"></p><div id="actions"></div>');
    if(photoURL)display(photoURL);
    controls();
    notice(busy?"Foto wird aufgenommen …":photoURL?"Foto im Tab · 12 MP":"Camera Module 3 Wide · Kamera aus");
  }
  function display(url){
    $("image").src=url;$("image").hidden=false;$("placeholder").hidden=true;
  }
  function notice(msg){if(page==="camera")$("notice").textContent=msg}
  function controls(){
    if(page!=="camera")return;
    const node=$("actions");node.replaceChildren();
    button(node,preview?"Stopp":"Livebild",preview?"stop":"camera",()=>preview?camera():live()).disabled=busy;
    button(node,"Foto",null,take,"primary").disabled=busy;
    button(node,rotation+"°","rotate",()=>{
      const restart=!!preview; rotation=rotation?0:180;
      camera();if(restart)live();else notice("Nächste Aufnahme · "+rotation+"°");
    }).disabled=busy;
    if(photoURL&&!preview){
      const a=document.createElement("a");a.href=photoURL;a.download="GuMobile-"+Date.now()+".jpg";
      a.innerHTML=icon("download")+"Speichern";node.append(a);
    }
  }
  async function live(){
    if(preview||busy)return;
    const controller=preview=new AbortController();
    controls();notice("Kamera startet …");
    try{
      const r=await requestCamera("live",controller.signal);
      const reader=r.body.getReader();
      const buffer=new Uint8Array(2**20);let used=0;
      log("Pi-Kamera · Livebild gestartet");
      while(preview===controller){
        const {value,done}=await reader.read();
        if(done)break;
        for(const byte of value){
          if(used>=buffer.length)throw Error("Fehlerhafter Bildstrom");
          buffer[used++]=byte;
          if(byte!==217 || buffer[used-2]!==255)continue;
          const jpg=new Blob([buffer.subarray(0,used)],{type:"image/jpeg"});used=0;
          const image=await createImageBitmap(jpg);
          if(preview!==controller){image.close();return}
          let canvas=$("frame");
          if(!canvas){
            canvas=document.createElement("canvas");canvas.id="frame";
            canvas.width=image.width;canvas.height=image.height;
            $("finder").replaceChildren(canvas);notice("Live · stoppt nach 2 Minuten");
          }
          canvas.getContext("2d").drawImage(image,0,0);image.close();
        }
      }
      if(preview===controller){camera();notice("Livebild beendet.")}
    }catch(e){if(preview===controller){camera();notice(e.message || fail())}}
  }
  async function take(){
    if(busy || page!=="camera" || document.hidden)return;
    busy=true; camera();
    try{
      const r=await requestCamera("photo",AbortSignal.timeout(20000));
      const blob=await r.blob();
      if(photoURL)URL.revokeObjectURL(photoURL);
      photoURL=URL.createObjectURL(blob);
      if(page==="camera"){display(photoURL);notice("Foto im Tab · 12 MP")}
      log("Foto aufgenommen · nur im Browser");
    }catch(e){notice(e.message || fail())}
    finally{busy=false;controls()}
  }

  // Kein Versand. Ein kurzer Mitschnitt zum Anhören oder ein reiner Pegeltest.
  function stopAudio(){
    session++;clearTimeout(micTimer);
    if(recorder && recorder.state==="recording")recorder.stop();
    if(mic)mic.getTracks().forEach(t=>t.stop());
    if(playback){playback.pause();URL.revokeObjectURL(playback.src);playback=null}
    recorder=null;mic=null;monitor=false;audio(false);
  }
  function release(){
    if(assistant)return assistant.release();
    if(!recorder){if(page==="audio")home();return}
    recorder.stop();mic.getTracks().forEach(t=>t.stop());mic=null;recorder=null;audio(false);
  }
  async function listen(continuous){
    if(assistant)return continuous?assistant.single():assistant.down();
    if(monitor){home();return}
    if(document.hidden)return
    if(state().call||!state().on)return;
    screen("Mikrofontest","Browser-Mikrofon freigeben. Die Aufnahme bleibt im Tab.");
    page="audio";const id=session;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(id!==session||(!continuous&&!state().holding)){
        stream.getTracks().forEach(t=>t.stop());return;
      }
      mic=stream;monitor=continuous;audio(true,continuous);
      view.querySelector("p").textContent=continuous?"Sprich ins Mikrofon des Mac. Der Pegel zeigt die Lautstärke.":"Sprich kurz ins Mikrofon des Mac. Lass los, um dich anzuhören.";
      if(continuous){
        const context=new AudioContext(), analyser=context.createAnalyser();
        context.createMediaStreamSource(stream).connect(analyser);
        const meter=document.createElement("meter");view.append(meter);
        const data=new Uint8Array(analyser.fftSize);
        function level(){
          if(id!==session){context.close();return}
          analyser.getByteTimeDomainData(data);
          meter.value=Math.min(1,Math.max(...data.map(x=>Math.abs(x-128)))/65);
          requestAnimationFrame(level);
        }
        level();button(view,"Beenden","stop",home);micTimer=setTimeout(home,60000);
      }else{
        const chunks=[];recorder=new MediaRecorder(stream);
        recorder.ondataavailable=e=>chunks.push(e.data);
        recorder.onstop=()=>{
          if(session!==id)return;
          const blob=new Blob(chunks,{type:chunks[0]?.type});
          screen("Mikrofontest",blob.size?"Deine Aufnahme bleibt bis zum Verlassen dieser Ansicht im Tab.":"Bitte etwas länger halten.");
          if(!blob.size)return;
          playback=new Audio(URL.createObjectURL(blob));playback.controls=true;
          view.append(playback);if(!state().muted)playback.play().catch(()=>{});
        };
        recorder.start();micTimer=setTimeout(up,15000);
      }
    }catch{if(id===session)screen("Kein Mikrofon","Erlaube den Zugriff im Browser und halte den Knopf erneut.")}
  }
  function start(){
    document.title="GuOS · Boombox";
    const header=document.querySelector("header");
    header.innerHTML='<div class="wordmark"><i></i>GuOS <span>Boombox</span></div><button id="connection"><i></i><span id="stats">Verbinde …</span></button><button id="help">'+icon("help")+'Bedienung</button>';
    $("connection").onclick=()=>{if(state().on&&!state().call)system()};
    const panel=document.createElement("dialog");
    panel.innerHTML='<h2>GuOS testen</h2><p>Die Oberfläche läuft auf dem Pi. Kamera und Systemdaten sind echt. Das Mikrofon und die Wiedergabe laufen über den Mac.</p>'+
      '<dl><dt>Halten</dt><dd>Bis zu 15 Sekunden aufnehmen und beim Loslassen anhören.</dd><dt>1× drücken</dt><dd>Anruf annehmen oder beenden, in der Kamera auslösen, sonst zurück zum Start.</dd><dt>2× drücken</dt><dd>Mikrofonpegel ein- oder ausblenden.</dd><dt>3× drücken</dt><dd>Automatische Wiedergabe stummschalten.</dd><dt>5× drücken</dt><dd>Display schlafen legen oder aufwecken. Der Pi läuft weiter.</dd></dl>'+
      '<p>Die Leertaste bedient den orangen Knopf. Anrufe sind simuliert. Im Menü «Assistent» startet «Verbinden» eine kostenpflichtige OpenAI-Sitzung. Halten zum Sprechen, ein Klick zum Unterbrechen. Ein Foto wird erst nach Freigabe übertragen.</p><details><summary>Protokoll dieser Sitzung</summary></details>';
    panel.querySelector("details").append($("log"));button(panel,"Schliessen",null,()=>panel.close());
    document.body.append(panel);$("help").onclick=()=>{if(preview||mic||assistant)home();panel.showModal()};
    const device=document.querySelector(".device");
    const cabinet=document.querySelector(".devicecol");
    const speaker='<div class="speaker" aria-hidden="true"><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><div class="woofer"></div><div class="woofer"></div></div>';
    cabinet.insertAdjacentHTML("afterbegin",speaker);
    cabinet.insertAdjacentHTML("beforeend",speaker);
    document.querySelector(".slot").remove();
    document.querySelector(".hint").remove();
    $("cam").title="Kamera öffnen";$("cam").setAttribute("aria-label","Kamera öffnen");
    $("btn").innerHTML=icon("mic")+"Halten zum Sprechen";
    $("btn").setAttribute("aria-label","Zum Mikrofontest halten");
    const deck=document.createElement("div");deck.className="deck";
    device.querySelector(".case").append(deck);
    const setup=(id,name,glyph)=>{
      const b=$(id); b.textContent="";b.title=name;b.setAttribute("aria-label",name);
      b.innerHTML=icon(glyph);deck.append(b);
    };
    setup("reset","Startseite","home");deck.append($("btn"));
    const powerButton=button(deck,"","power",power);powerButton.id="power";
    $("kbtog").textContent="Tastatur";
    const side=document.querySelector(".side"), form=$("form"), ring=$("ring");
    ring.innerHTML=icon("phone")+"Anruf testen";
    $("txt").placeholder="Befehl eingeben, z. B. «Status»";
    const send=form.querySelector("button");send.id="submit";send.innerHTML=icon("send");send.setAttribute("aria-label","Befehl ausführen");
    side.replaceChildren(form,ring);
    side.insertAdjacentHTML("beforeend",'<span class="keyhint"><kbd>Leertaste</kbd> für den Mikrofontest halten</span>');
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){if(assistant)home();up();if(preview||mic||page==="audio"||playback)home()}
      else refresh();
    });
    window.addEventListener("pagehide",leaveView);
    window.addEventListener("blur",()=>{if(state().holding){assistant?.release(true);up()}});
    log("GuOS · lokaler Test gestartet");home();ui();refresh();
    setInterval(()=>{if(!document.hidden)refresh()},15000);
  }
  return {start,leaveView,stop:leaveView,home,command,update,listen,release,openCamera:()=>{if(state().on&&!state().call)camera()},
    single:()=>assistant?assistant.single():page==="camera"?take():home()};
};
