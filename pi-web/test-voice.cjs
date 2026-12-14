// Kein API-Aufruf. Prüft die Bedienung mit simuliertem WebRTC und einer Bildattrappe.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true,args:[
    "--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"
  ]});
  try{
    const p=await browser.newPage();
    p.setDefaultTimeout(5000);
    const errors=[];let starts=0, photos=0;
    p.on("pageerror",e=>errors.push(e.message));
    const url="http://127.0.0.1:8792";
    await p.route("**/*",async route=>{
      const request=route.request();
      if(request.url()==="http://127.0.0.1:8793/session"){
        starts++;
        return route.fulfill({headers:{"Access-Control-Allow-Origin":url},body:"v=0"});
      }
      if(request.url()===url+"/photo/180"){
        photos++;
        return route.fulfill({contentType:"image/jpeg",body:Buffer.from(await p.evaluate(()=>
          document.createElement("canvas").toDataURL("image/jpeg").split(",")[1]),"base64")});
      }
      if(request.url().startsWith(url+"/")&&request.method()==="GET")return route.continue();
      errors.push(request.url());return route.abort();
    });
    await p.addInitScript(()=>{
      window.events=[];
      window.RTCPeerConnection=class {
        addTransceiver(){return {sender:{async replaceTrack(t){window.track=t}}}}
        createDataChannel(){return window.channel={
          readyState:"connecting",send:s=>window.events.push(JSON.parse(s)),close(){this.readyState="closed"}
        }}
        createOffer(){return {sdp:"v=0"}}
        setLocalDescription(){}
        setRemoteDescription(){window.channel.readyState="open";window.channel.onopen()}
        close(){}
      };
    });
    await p.goto(url);
    const click=name=>p.getByRole("button",{name,exact:true}).click();
    const event=e=>p.evaluate(e=>window.channel.onmessage({data:JSON.stringify(e)}),e);
    const sent=()=>p.evaluate(()=>window.events);
    await p.locator(".option").filter({hasText:"Assistent"}).click();
    assert.equal(starts,0);
    await click("Verbinden");
    await p.getByText("Bereit · Knopf halten oder tippen").waitFor();
    assert.equal(starts,1);
    await p.keyboard.down("Space");await p.getByText("Ich höre zu …",{exact:true}).waitFor();
    await p.waitForTimeout(500);await p.keyboard.up("Space");
    await p.waitForFunction(()=>window.events.some(e=>e.type==="input_audio_buffer.commit"));
    assert.equal(await p.evaluate(()=>window.track),null);
    await event({type:"response.created",response:{id:"test"}});
    await event({type:"response.done",response:{id:"test",status:"completed",
      output:[{name:"bild_anfragen",type:"function_call",call_id:"img"}]}});
    assert.equal(photos,0);
    const isImage=e=>e.item?.content?.some(c=>c.type==="input_image");
    await click("Foto aufnehmen");await click("Verwerfen");
    assert.equal((await sent()).some(isImage),false);
    await click("Foto aufnehmen");await p.getByText("Dieses Foto an OpenAI senden?").waitFor();
    assert.equal((await sent()).some(isImage),false);
    await event({type:"error",error:{code:"response_cancel_not_active"}});
    await click("An OpenAI senden");
    assert.equal((await sent()).filter(isImage).length,1);
    await event({type:"response.done",response:{id:"more",status:"completed",
      output:[{name:"pi_status",type:"function_call",call_id:"info"}]}});
    const result=(await sent()).find(e=>e.item?.call_id==="info");
    assert.equal(typeof JSON.parse(result.item.output).temperature,"number");
    assert(!result.item.output.includes('"host"'));
    await click("Beenden");
    assert.equal(await p.evaluate(()=>window.channel.readyState),"closed");
    assert.deepEqual(errors,[]);
    console.log("OK: Verbindungsstart, Push-to-talk, Bildfreigabe, Stoppmeldung, Pi-Status und Gesprächsende");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
