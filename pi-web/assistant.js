"use strict";
// Eigener, kurzlebiger WebRTC-Kanal ohne Zugriff auf Konten oder Emulator-Verlauf.
window.guAssistant = function({view, button, home, state, audio, read, capture, up}) {
  let peer, dc, sender, track, timer, limit, holding=false, active=false, playing=false;
  let photo, transcript="", ended=false, turn=0, attempt=0, answering=null;
  const cancelled=new Set();
  const output=new Audio();
  const status=document.createElement("p"), answer=document.createElement("p");
  status.id="voiceStatus";answer.id="answer";answer.setAttribute("aria-live","polite");
  const panel=document.createElement("div");panel.id="voice";
  panel.append(status,answer);view.append(panel);
  const actions=document.createElement("div");actions.className="voiceActions";
  view.append(actions);
  const connect=button(actions,"Verbinden","mic",start,"primary");
  const snap=button(actions,"Foto aufnehmen","camera",askPhoto);
  const sendPhoto=button(actions,"An OpenAI senden","send",share,"primary");
  const discard=button(actions,"Verwerfen",null,()=>clearPhoto());
  const stop=button(actions,"Beenden","stop",home);
  status.textContent="OpenAI Realtime · kostenpflichtig";
  answer.textContent="Halte nach dem Verbinden den orangen Knopf zum Sprechen. Text und Sprache gehen an OpenAI. Jedes Foto gibst du einzeln frei.";
  function ready(){return !ended&&dc?.readyState==="open"}
  function say(text){status.textContent=text}
  function render(){
    snap.hidden=!ready()||!!photo;
    sendPhoto.hidden=discard.hidden=!photo;
    connect.hidden=!!peer;
    stop.hidden=!peer;
    output.muted=state().muted;
  }
  function clearPhoto(){
    if(photo){photo.remove();answer.textContent=""}
    photo=null;render();
    if(ready())say("Bereit · Knopf halten oder tippen");
  }
  function close(){
    if(ended)return;
    ended=true;turn++;attempt++;holding=false;
    clearTimeout(timer);clearTimeout(limit);
    track?.stop();track=null;
    dc?.close();peer?.close();peer=null;
    output.pause();output.srcObject=null;
    audio(false);
  }
  function fail(msg){
    if(ended)return;
    close();clearPhoto();say("Sitzung beendet");
    answer.textContent=msg;connect.hidden=true;
    stop.hidden=false;stop.textContent="Zum Start";
  }
  function resetTimeout(){
    clearTimeout(timer);
    timer=setTimeout(()=>fail("90 Sekunden ohne Eingabe. Öffne den Assistenten für ein neues Gespräch."),90000);
  }
  function send(obj){if(ready())dc.send(JSON.stringify(obj))}
  function interrupt(){
    if(active&&answering){
      cancelled.add(answering);
      send({type:"response.cancel",response_id:answering});
    }
    if(playing||active)send({type:"output_audio_buffer.clear"});
    active=false;playing=false;turn++;attempt++;transcript="";
  }
  function respond(){
    say("Gu denkt …");resetTimeout();send({type:"response.create"});
  }
  function request(content){
    if(!ready()||holding||snap.disabled||photo)return;
    interrupt();answer.textContent="";
    send({type:"conversation.item.create",item:{type:"message",role:"user",content}});
    respond();
  }
  function text(value){
    if(!ready()){if(!ended)say("Zuerst verbinden");return}
    if(photo||snap.disabled){say("Foto zuerst senden oder verwerfen");return}
    request([{type:"input_text",text:value}]);
  }
  async function handle(event){
    if(ended)return;
    const e=JSON.parse(event.data);
    if(cancelled.has(e.response_id||e.response?.id))return;
    switch(e.type){
      case "response.created": answering=e.response.id;active=true;transcript="";break;
      case "output_audio_buffer.started":playing=true;say("Gu spricht");break;
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":playing=false;if(!holding&&!photo)say("Bereit · Knopf halten oder tippen");break;
      case "response.output_audio_transcript.delta":
      case "response.output_text.delta":
        transcript+=e.delta;answer.textContent=transcript;panel.scrollTop=panel.scrollHeight;break;
      case "response.output_audio_transcript.done":
      case "response.output_text.done":answer.textContent=e.transcript||e.text;break;
      case "response.done":{
        active=false;
        if(e.response.status==="failed"){say("Anfrage fehlgeschlagen");break}
        if(e.response.status!=="completed"||holding)break;
        const calls=e.response.output.filter(x=>x.type==="function_call");
        const current=turn;
        let ask=false;
        for(const c of calls){
          let result={error:"Unbekannte Funktion"};
          if(c.name==="pi_status"){
            try{
              const {temperature,free,memory,uptime,wifi,model}=await read("/status");
              result={temperature,free,memory,uptime,wifi,model};
            }catch{result={error:"Pi nicht erreichbar"}}
          }else if(c.name==="bild_anfragen"){
            ask=true;result={status:"Nutzer muss die Aufnahme und das Senden selbst bestätigen."};
          }
          if(ended||current!==turn)return;
          send({type:"conversation.item.create",item:{type:"function_call_output",call_id:c.call_id,output:JSON.stringify(result)}});
        }
        if(ask){
          say("Kamera");answer.textContent=photo?"Möchtest du das Bild senden?":"Tippe auf «Foto aufnehmen» und prüfe das Bild vor dem Senden.";
        }else if(calls.length)respond();
        else if(!playing)say("Bereit · Knopf halten oder tippen");
        break;
      }
      case "error":
        // Der Server kann den letzten Audioblock schon vor unserem Stopp beendet haben.
        if(e.error?.code==="response_cancel_not_active")break;
        if(!holding){say("Anfrage abgelehnt");answer.textContent=e.error?.message||"Bitte erneut versuchen."}
    }
  }
  async function start(){
    if(ended||peer)return;
    say("Verbinde …");answer.textContent="";
    try{
      const pc=peer=new RTCPeerConnection();render();
      sender=pc.addTransceiver("audio",{direction:"sendrecv"}).sender;
      pc.ontrack=e=>{
        if(ended)return;
        output.srcObject=e.streams[0]||new MediaStream([e.track]);
        output.play().catch(()=>{if(!ended){output.controls=true;panel.append(output)}});
      };
      pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed")fail("Sprachverbindung verloren.")};
      dc=pc.createDataChannel("oai-events");
      dc.onmessage=handle;
      dc.onclose=()=>fail("Sprachverbindung geschlossen.");
      dc.onopen=()=>{
        if(ended)return;
        resetTimeout();render();say("Bereit · Knopf halten oder tippen");
        answer.textContent="Frag mich zum Beispiel «Wie warm ist der Pi?» oder «Was siehst du?»";
        view.focus({preventScroll:true});
      };
      timer=setTimeout(()=>fail("Verbindungsaufbau dauerte zu lange."),30000);
      const offer=await pc.createOffer();
      await pc.setLocalDescription(offer);
      if(ended)return;
      const r=await fetch("http://127.0.0.1:8793/session",{method:"POST",headers:{
        "Content-Type":"application/sdp","X-GuOS":"voice"},body:offer.sdp,signal:AbortSignal.timeout(24000)});
      const body=await r.text();
      if(!r.ok)return fail(body||"Sprachverbindung abgelehnt.");
      if(!ended)await pc.setRemoteDescription({type:"answer",sdp:body});
    }catch{fail("Sprachverbindung fehlgeschlagen. Prüfe den Mac-Start und das Internet.")}
  }
  async function down(){
    if(!ready()||holding||document.hidden||snap.disabled||photo)return;
    resetTimeout();interrupt();holding=true;
    const id=++attempt;
    say("Mikrofon wird geöffnet …");
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if(ended||id!==attempt||!holding){stream.getTracks().forEach(t=>t.stop());return}
      track=stream.getAudioTracks()[0];track.enabled=false;
      await sender.replaceTrack(track);
      if(ended||id!==attempt||!holding)return;
      send({type:"input_audio_buffer.clear"});
      track.enabled=true;track.startedAt=performance.now();audio(true,false);
      say("Ich höre zu …");answer.textContent="";limit=setTimeout(up,20000);
    }catch{
      if(ended||id!==attempt)return;
      track?.stop();track=null;holding=false;audio(false);say("Mikrofon fehlt · Text eingeben");
    }
  }
  function release(cancel=false){
    if(!holding)return;
    holding=false;const id=++attempt;
    clearTimeout(limit);
    const enough=track?.enabled && performance.now()-track.startedAt>=350;
    track?.stop();track=null;audio(false);
    sender.replaceTrack(null).catch(()=>{});
    if(cancel||!enough){say("Erneut halten und sprechen");return}
    say("Verarbeite Sprache …");
    setTimeout(()=>{
      if(!ready()||id!==attempt)return;
      send({type:"input_audio_buffer.commit"});respond();
    },200);
  }
  async function askPhoto(){
    if(!ready()||holding||snap.disabled)return;
    snap.disabled=true;resetTimeout();interrupt();say("Foto wird aufgenommen …");
    try{
      const blob=await capture();
      if(ended)return;
      const bitmap=await createImageBitmap(blob);
      if(ended){bitmap.close();return}
      const canvas=document.createElement("canvas");
      canvas.width=768;canvas.height=432;
      canvas.getContext("2d").drawImage(bitmap,0,0,768,432);bitmap.close();
      const img=document.createElement("img");img.alt="Vorschau vor dem Senden";
      for(const quality of [0.8,0.6,0.4,0.25]){
        img.src=canvas.toDataURL("image/jpeg",quality);
        if(img.src.length<Math.min(peer.sctp?.maxMessageSize||64000,115000)-1024)break;
      }
      if(img.src.length>=Math.min(peer.sctp?.maxMessageSize||64000,115000)-1024)throw Error("Bild zu gross");
      photo=img;answer.replaceChildren(img);say("Dieses Foto an OpenAI senden?");render();
    }catch{if(!ended)say("Foto fehlgeschlagen. Kamera prüfen.")}
    finally{snap.disabled=false}
  }
  function share(){
    if(!photo||!ready()||holding)return;
    const data=photo.src;clearPhoto();
    try{request([{type:"input_image",image_url:data},{type:"input_text",text:"Was siehst du auf diesem Bild? Beschreibe es kurz."}])}
    catch{say("Bild zu gross. Bitte erneut versuchen.")}
  }
  render();
  return {close,render,text,down,release,single(){
    if(ready()&&!photo&&!snap.disabled){interrupt();say("Bereit · Knopf halten oder tippen")}
  }};
};
