// Test ohne reale Kamera, Konten oder Mikrofon. Aufruf mit laufendem GuOS über node test.cjs.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");

(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true,args:[
    "--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"
  ]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.setDefaultTimeout(5000);
    page.on("pageerror",e=>errors.push(e.message));
    const base="http://127.0.0.1:8792";
    await page.route("**/*",r=>{
      if(!r.request().url().startsWith(base+"/")||r.request().method()!=="GET"){
        errors.push(r.request().url());return r.abort();
      }
      return r.continue();
    });
    const click=label=>page.getByRole("button",{name:label,exact:true}).click();
    const select=label=>page.locator(".option").filter({hasText:label}).click();
    const expect=text=>page.locator("#view").getByText(text,{exact:false}).first().waitFor();
    const home=()=>click("Startseite");
    const press=async(count=1)=>{
      await page.locator("#btn").click({clickCount:count,delay:35});
      await page.waitForTimeout(525);
    };
    await page.goto(base);
    await page.locator("#connection.ok").waitFor();
    for (const width of [1280,768,390,320]){
      await page.setViewportSize({width,height:800});
      assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth));
    }
    await page.setViewportSize({width:1280,height:800});
    await select("Gerätestatus");await expect("WLAN verbunden");
    await click("Zurück");await select("Posteingang");await select("Abendessen");
    await expect("Restaurant");await click("Zurück");await expect("Terminbestätigung");
    await home();await select("Signal");await select("Bastelgruppe");await expect("Werkstatt");
    await home();await select("Kontakte");await select("Anna Muster");
    await page.locator("#view [data-l]").click();await expect("Im Gespräch");
    await press();await expect("Anruf beendet");
    await click("Anruf testen");await expect("ruft an");
    await press();await expect("Im Gespräch");await press();await expect("Anruf beendet");
    await home();await page.locator("#txt").fill("Kamera");await page.locator("#txt").press("Enter");
    await expect("Kamera aus");await click("180°");await expect("Nächste Aufnahme · 0°");
    await home();await page.locator("#kbtog").click();
    for(const k of "post")await page.locator('#kbkeys [data-c="'+k+'"]').click();
    await page.locator('[data-k="go"]').click();await expect("Abendessen");
    await press(3);assert.equal(await page.locator("#mute").textContent(),"STUMM");
    await press(3);assert.equal(await page.locator("#mute").textContent(),"");
    await press(5);await page.locator("#screen.off").waitFor();await press(5);await expect("Was möchtest");
    await press(2);await page.locator("meter").waitFor();await press(2);await expect("Was möchtest");
    await page.keyboard.down("Space");
    await expect("Sprich kurz");await page.waitForTimeout(600);await page.keyboard.up("Space");
    await page.locator("#view audio").waitFor();await home();
    await click("Bedienung");await click("Schliessen");
    assert.deepEqual(errors,[]);
    console.log("OK: Pi, vier Breiten, Status, Mail, Signal, Telefon, Kamera-Menü, Tastatur, Gesten, Testaudio und Hilfe");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
