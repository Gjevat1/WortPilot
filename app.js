(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const STORE = { key:"wortpilot_api_key", endpoint:"wortpilot_api_endpoint", model:"wortpilot_model", history:"wortpilot_history", saved:"wortpilot_saved", dark:"wortpilot_dark", native:"wortpilot_native_language", packs:"wortpilot_language_packs" };
  let undoStack = [];
  let recognition = null;
  let busy = false;

  const read = (key, fallback) => { try { const v=localStorage.getItem(key); return v===null?fallback:JSON.parse(v); } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const say = message => $("status").textContent = message;
  const currentText = () => $("sourceText").value.trim();

  const START_LANGUAGES = [
    {code:"de",name:"Deutsch",speech:"de-DE"},
    {code:"hr",name:"Kroatisch",speech:"hr-HR"},
    {code:"sr",name:"Serbisch",speech:"sr-RS"},
    {code:"bs",name:"Bosnisch",speech:"bs-BA"},
    {code:"en",name:"Englisch",speech:"en-US"},
    {code:"sl",name:"Slowenisch",speech:"sl-SI"},
    {code:"it",name:"Italienisch",speech:"it-IT"},
    {code:"tr",name:"Türkisch",speech:"tr-TR"},
    {code:"sq",name:"Albanisch",speech:"sq-AL"},
    {code:"fr",name:"Französisch",speech:"fr-FR"}
  ];
  const allLanguages = () => {
    const extra = read(STORE.packs, []);
    const byCode = new Map(START_LANGUAGES.map(x=>[x.code,x]));
    extra.forEach(x=>{ if(x && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(x.code||"") && typeof x.name==="string" && x.name.trim()) byCode.set(x.code,{code:x.code,name:x.name.trim(),speech:x.speech||x.code}); });
    return [...byCode.values()].sort((a,b)=>a.name.localeCompare(b.name,"de"));
  };
  const languageName = code => allLanguages().find(x=>x.code===code)?.name || code;
  const selectedOutputLanguage = () => $("language").value === "__native__" ? $("nativeLanguage").value : $("language").value;
  const outputLanguageInstruction = () => {
    const target = selectedOutputLanguage();
    return `\n\nSPRACHREGELN: Erkenne zuerst selbstständig die Sprache des eingegebenen Textes. Die gewünschte Ausgabesprache ist ${languageName(target)} (Sprachcode ${target}). Gib das Ergebnis vollständig in dieser Ausgabesprache aus. Wenn der Nutzer ausdrücklich eine andere Zielsprache im Auftrag nennt, hat dieser ausdrückliche Auftrag Vorrang. Namen, Zahlen und Tatsachen nicht verändern.`;
  };
  function fillLanguageSelects() {
    const languages = allLanguages();
    const native = $("nativeLanguage");
    const settingsNative = $("settingsNativeLanguage");
    const output = $("language");
    const oldOutput = output.value || "__native__";
    [native,settingsNative].forEach(sel=>{
      const current = sel.value;
      sel.replaceChildren();
      languages.forEach(lang=>{const o=document.createElement("option");o.value=lang.code;o.textContent=lang.name;sel.append(o);});
      sel.value = languages.some(x=>x.code===current) ? current : (read(STORE.native,"de"));
    });
    output.replaceChildren();
    const own=document.createElement("option");own.value="__native__";own.textContent="Wie meine Muttersprache";output.append(own);
    languages.forEach(lang=>{const o=document.createElement("option");o.value=lang.code;o.textContent=lang.name;output.append(o);});
    output.value = [...output.options].some(x=>x.value===oldOutput) ? oldOutput : "__native__";
    native.value = read(STORE.native,"de");
    settingsNative.value = native.value;
  }
  function importLanguagePack(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result||""));
        const list = Array.isArray(data) ? data : (Array.isArray(data.languages) ? data.languages : [data]);
        if (!list.length) throw new Error("Die Datei enthält keine Sprachen.");
        const existing = read(STORE.packs,[]);
        const map = new Map(existing.map(x=>[x.code,x]));
        list.forEach(item=>{
          if (!item || !/^[a-z]{2,3}(-[A-Z]{2})?$/.test(item.code||"") || typeof item.name!=="string" || !item.name.trim()) throw new Error("Jede Sprache braucht einen gültigen code und name.");
          map.set(item.code,{code:item.code,name:item.name.trim(),speech:item.speech||item.code});
        });
        write(STORE.packs,[...map.values()]);
        fillLanguageSelects();
        $("languagePackStatus").textContent = `${list.length} Sprachpaket(e) importiert.`;
        say("Sprachpaket(e) hinzugefügt.");
      } catch(e) { $("languagePackStatus").textContent = "Import fehlgeschlagen: " + e.message; }
    };
    reader.onerror = () => { $("languagePackStatus").textContent = "Datei konnte nicht gelesen werden."; };
    reader.readAsText(file);
  }


  function saveUndo() {
    undoStack.push($("sourceText").value);
    if (undoStack.length > 30) undoStack.shift();
  }
  function setText(value) {
    saveUndo();
    $("sourceText").value = String(value || "").slice(0,5000);
    updateCount();
  }
  function updateCount() { $("charCount").textContent = `${$("sourceText").value.length} / 5000`; }

  function loadSettings() {
    $("apiKey").value = read(STORE.key, "");
    $("apiEndpoint").value = read(STORE.endpoint, "");
    $("modelName").value = read(STORE.model, "gemini-flash-lite-latest").replace("gemini-2.5-flash", "gemini-flash-lite-latest");
    fillLanguageSelects();
    const dark = read(STORE.dark, true);
    $("darkMode").checked = dark;
    document.body.classList.toggle("light", !dark);
  }
  $("settingsOpen").addEventListener("click", () => $("settingsDialog").showModal());
  $("saveSettings").addEventListener("click", () => {
    write(STORE.key, $("apiKey").value.trim());
    write(STORE.endpoint, $("apiEndpoint").value.trim());
    write(STORE.native, $("settingsNativeLanguage").value || "de");
    $("nativeLanguage").value = $("settingsNativeLanguage").value || "de";
    write(STORE.model, $("modelName").value.trim() || "gemini-flash-lite-latest");
    write(STORE.dark, $("darkMode").checked);
    document.body.classList.toggle("light", !$("darkMode").checked);
    $("settingsDialog").close();
    say("Einstellungen gespeichert.");
  });

  async function askAI(prompt) {
    prompt = String(prompt) + outputLanguageInstruction();
    const endpoint = read(STORE.endpoint, "").trim();
    const key = read(STORE.key, "");
    const model = read(STORE.model, "gemini-flash-lite-latest").replace("gemini-2.5-flash", "gemini-flash-lite-latest");
    if (!endpoint && !key) { $("settingsDialog").showModal(); throw new Error("Bitte zuerst den geschützten Server-Endpunkt eintragen oder für einen privaten Test einen Gemini-Schlüssel hinterlegen."); }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      let response;
      if (endpoint) {
        response = await fetch(endpoint, {
          method:"POST", signal:controller.signal,
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({prompt,model})
        });
      } else {
        response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method:"POST", signal:controller.signal,
          headers:{"Content-Type":"application/json","x-goog-api-key":key},
          body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.65}})
        });
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = data?.error?.message || data?.message || `HTTP ${response.status}`;
        if (response.status === 400 || response.status === 403 || response.status === 401) throw new Error("KI-Anfrage abgelehnt. Bitte Server-Endpunkt oder API-Schlüssel prüfen. " + detail);
        if (response.status === 429) throw new Error("Das KI-Limit ist erreicht. Bitte später erneut versuchen.");
        throw new Error("KI-Fehler: " + detail);
      }
      const result = endpoint
        ? (data.text || data.result || data.output || "")
        : (data?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "");
      if (!String(result).trim()) throw new Error("Die KI hat keinen Text zurückgegeben. Prüfe die Antwort des Servers.");
      return String(result).trim();
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Die Anfrage dauerte zu lange. Bitte erneut versuchen.");
      if (error instanceof TypeError) throw new Error("Keine Verbindung zur KI. Bitte Internetverbindung und Serveradresse prüfen.");
      throw error;
    } finally { clearTimeout(timeout); }
  }

  const prompts = {
    correct: text => `Du bist ein sorgfältiger deutscher Korrektor. Korrigiere ausschließlich Rechtschreibung, Grammatik und Zeichensetzung. Behalte Bedeutung, persönliche Stimme, Namen und Anrede bei. Schreibe nichts hinzu und kürze nichts. Gib nur den korrigierten vollständigen Text aus.\n\n${text}`,
    rewrite: (text, count) => `Du bist ein sehr guter deutschsprachiger Schreibassistent. Formuliere den vollständigen Text natürlich, menschlich und ${$("tone").value}. Anlass: ${$("purpose").value}. ${$("address").value}. Sprache: ${$("language").value}. ${$("extraInfo").value.trim() ? "Zusatzinformation (nur als Kontext, nicht erfinden): "+$("extraInfo").value.trim() : ""} Erfinde keine Tatsachen. Jede Variante muss die gesamte Nachricht enthalten. Gib genau ${count} Varianten aus, getrennt durch eine Zeile mit --- . Keine Erklärungen.\n\nORIGINAL:\n${text}`,
    reply: text => `Du bist ein deutschsprachiger Assistent. Erstelle eine passende, natürliche Antwort auf die folgende Nachricht. Wenn wichtige Informationen fehlen, erfinde nichts und formuliere neutral. Anlass: ${$("purpose").value}. Ton: ${$("tone").value}. ${$("address").value}. Sprache: ${$("language").value}. Zusatzinfo: ${$("extraInfo").value.trim() || "Keine"}. Gib nur den Antwortvorschlag aus.\n\nNACHRICHT:\n${text}`,
    simple: text => `Erkläre den folgenden Text in einfachem, gut verständlichem Deutsch. Erhalte alle wichtigen Aussagen und erfinde nichts. Wenn es sich um eine Nachricht handelt, formuliere eine einfachere vollständige Version. Gib nur das Ergebnis aus.\n\n${text}`,
    socialReplies: text => `Du bist ein hilfreicher deutschsprachiger Social-Media-Assistent. Analysiere den folgenden fremden Beitrag oder Kommentar. Erfinde keine Fakten und unterstelle dem Verfasser keine sichere Absicht. Wenn etwas nur vermutet werden kann, kennzeichne es als Möglichkeit. Schreibe zuerst eine kurze, neutrale Erklärung in 1 bis 3 Sätzen, was ausgesagt wird. Erstelle danach genau drei unterschiedliche, direkt verwendbare Antwortvorschläge: (1) freundlich und sachlich, (2) klar und bestimmt, (3) kurz und prägnant. Bleibe respektvoll, keine Beleidigungen oder persönlichen Angriffe. Nutze den gewählten Stil ${$("tone").value}, die Sprache ${$("language").value} und die Anrede-Einstellung: ${$("address").value}. Zusatzinfo: ${$("extraInfo").value.trim() || "Keine"}. Ausgabeformat mit Überschriften: KURZE ERKLÄRUNG, ANTWORT 1 – FREUNDLICH, ANTWORT 2 – BESTIMMT, ANTWORT 3 – KURZ.\n\nBEITRAG/KOMMENTAR:\n${text}`,
    socialExplain: text => `Erkläre diesen Social-Media-Beitrag oder Kommentar in verständlichem Deutsch. Fasse zuerst die Kernaussage zusammen. Nenne danach die erkennbaren Argumente. Beschreibe mögliche Tonlage (z. B. sachlich, ironisch, emotional oder provokant), aber behaupte keine sichere Absicht der Person. Trenne klar zwischen dem, was im Text steht, und deiner Interpretation. Erfinde keine Fakten.\n\nTEXT:\n${text}`,
    socialPost: text => `Formuliere aus den folgenden Gedanken einen natürlichen Social-Media-Kommentar. Schreibe verständlich, menschlich und nicht künstlich. Behalte die Meinung des Nutzers bei, ergänze keine erfundenen Tatsachen und vermeide Beleidigungen. Ton: ${$("tone").value}. Sprache: ${$("language").value}. Länge: passend für einen Social-Media-Kommentar. Zusatzinfo: ${$("extraInfo").value.trim() || "Keine"}. Gib drei unterschiedliche Varianten aus, getrennt durch eine Zeile mit --- .\n\nMEINE GEDANKEN:\n${text}`,
    socialArguments: text => `Hilf dabei, auf diesen Social-Media-Beitrag sachlich zu reagieren. Fasse zuerst die Hauptaussage zusammen. Nenne dann mögliche sachliche Argumente dafür und dagegen. Erstelle anschließend drei respektvolle Gegenargumente oder Rückfragen, sofern sie sich aus dem Text sinnvoll ableiten lassen. Erfinde keine Statistiken, Quellen oder Tatsachen. Weise auf fehlende Informationen hin.\n\nBEITRAG/KOMMENTAR:\n${text}`,
    explain: (before, after) => `Erkläre in 3 bis 5 einfachen Stichpunkten, was du am Text verändert hast und warum. Sei konkret und freundlich. Vorher:\n${before}\n\nNachher:\n${after}`,
    translate: text => `Übersetze den folgenden Text vollständig und sinngemäß in ${languageName(selectedOutputLanguage())}. Bewahre Ton, Anrede, Absätze, Namen und Zahlen. Füge keine Erklärungen hinzu. Gib nur die Übersetzung aus.\n\nTEXT:\n${text}`
  };

  function splitVariants(text) {
    return text.split(/\n\s*---+\s*\n/g).map(x=>x.trim()).filter(Boolean).slice(0,3);
  }
  function addResult(text, label, original) {
    const card = document.createElement("article");
    card.className = "result-card";
    const top = document.createElement("div"); top.className="result-top";
    const heading = document.createElement("span"); heading.textContent=label;
    const mark = document.createElement("span"); mark.textContent="✓ Fertig";
    top.append(heading,mark);
    const body = document.createElement("p"); body.className="result-text"; body.textContent=text;
    const actions = document.createElement("div"); actions.className="result-actions";
    const make = (label, fn) => { const b=document.createElement("button"); b.textContent=label; b.addEventListener("click",fn); return b; };
    actions.append(
      make("▣ Kopieren", async()=>{try{await navigator.clipboard.writeText(text);say("Text kopiert.");}catch{say("Kopieren nicht möglich. Bitte Text markieren.");}}),
      make("↗ Teilen", async()=>{if(navigator.share){try{await navigator.share({title:"WortPilot",text});}catch{}}else{try{await navigator.clipboard.writeText(text);say("Text kopiert – Teilen wird von diesem Gerät nicht unterstützt.");}catch{say("Teilen nicht verfügbar.");}}}),
      make("↑ Übernehmen",()=>{setText(text);window.scrollTo({top:0,behavior:"smooth"});say("Text in den Editor übernommen.");}),
      make("♫ Vorlesen",()=>speak(text)),
      make("☆ Merken",()=>savePhrase(text))
    );
    const explain = document.createElement("div");
    actions.append(make("Was wurde geändert?",async()=>{
      explain.textContent="Erklärung wird erstellt …";
      try{explain.textContent=await askAI(prompts.explain(original||"",text));}
      catch(e){explain.textContent=e.message;}
    }));
    card.append(top,body,actions,explain); $("results").append(card);
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) { say("Vorlesen wird von diesem Browser nicht unterstützt."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang="de-DE"; utterance.rate=0.95;
    window.speechSynthesis.speak(utterance);
  }
  function savePhrase(text) {
    const saved=read(STORE.saved,[]);
    if(!saved.includes(text)){saved.unshift(text);write(STORE.saved,saved.slice(0,100));}
    say("Satz gespeichert.");
  }

  async function run(mode) {
    if (busy) return;
    const text=currentText();
    if(!text){say("Bitte zuerst einen Text eingeben.");$("sourceText").focus();return;}
    busy=true;
    const buttons=["correctBtn","rewriteBtn","replyBtn","simpleBtn","socialRepliesBtn","socialExplainBtn","socialPostBtn","socialArgumentsBtn","translateBtn"].map(id=>$(id));
    buttons.forEach(b=>b.disabled=true);
    $("results").replaceChildren();
    say("WortPilot arbeitet an deinem Text …");
    try {
      if(mode==="correct"){
        const result=await askAI(prompts.correct(text));
        addResult(result,"Korrigierte Version",text);
      } else if(mode==="rewrite"){
        const count=Number($("variantCount").value)||1;
        const result=await askAI(prompts.rewrite(text,count));
        const variants=splitVariants(result);
        if(!variants.length) throw new Error("Die KI hat keine verwendbare Variante geliefert.");
        variants.forEach((v,i)=>addResult(v,`Variante ${i+1}`,text));
      } else if(mode==="reply"){
        const result=await askAI(prompts.reply(text));
        addResult(result,"Antwortvorschlag",text);
      } else if(mode==="simple"){
        const result=await askAI(prompts.simple(text));
        addResult(result,"Einfach erklärt",text);
      } else if(mode==="socialReplies"){
        const result=await askAI(prompts.socialReplies(text));
        addResult(result,"Kommentar verstehen & drei Antworten",text);
      } else if(mode==="socialExplain"){
        const result=await askAI(prompts.socialExplain(text));
        addResult(result,"Kommentar erklärt",text);
      } else if(mode==="socialPost"){
        const result=await askAI(prompts.socialPost(text));
        const variants=splitVariants(result);
        if(!variants.length) throw new Error("Die KI hat keine verwendbaren Varianten geliefert.");
        variants.forEach((v,i)=>addResult(v,`Social-Media-Kommentar – Variante ${i+1}`,text));
      } else if(mode==="socialArguments"){
        const result=await askAI(prompts.socialArguments(text));
        addResult(result,"Argumente und Gegenargumente",text);
      } else if(mode==="translate"){
        const result=await askAI(prompts.translate(text));
        addResult(result,`Übersetzung – ${languageName(selectedOutputLanguage())}`,text);
      }
      const history=read(STORE.history,[]);
      history.unshift({input:text,mode,at:new Date().toISOString()});
      write(STORE.history,history.slice(0,50));
      say("Fertig. Du kannst den Text kopieren, teilen oder übernehmen.");
    } catch(error) { say(error.message || "Etwas ist schiefgelaufen."); }
    finally {busy=false;buttons.forEach(b=>b.disabled=false);}
  }

  $("correctBtn").addEventListener("click",()=>run("correct"));
  $("rewriteBtn").addEventListener("click",()=>run("rewrite"));
  $("replyBtn").addEventListener("click",()=>run("reply"));
  $("simpleBtn").addEventListener("click",()=>run("simple"));
  $("translateBtn").addEventListener("click",()=>run("translate"));
  $("nativeLanguage").addEventListener("change",()=>{write(STORE.native,$("nativeLanguage").value);$("settingsNativeLanguage").value=$("nativeLanguage").value;});
  $("settingsNativeLanguage").addEventListener("change",()=>{$("nativeLanguage").value=$("settingsNativeLanguage").value;write(STORE.native,$("settingsNativeLanguage").value);});
  $("languagePackFile").addEventListener("change",e=>{const file=e.target.files && e.target.files[0];if(file)importLanguagePack(file);e.target.value="";});
  $("socialRepliesBtn").addEventListener("click",()=>run("socialReplies"));
  $("socialExplainBtn").addEventListener("click",()=>run("socialExplain"));
  $("socialPostBtn").addEventListener("click",()=>run("socialPost"));
  $("socialArgumentsBtn").addEventListener("click",()=>run("socialArguments"));
  $("sourceText").addEventListener("input",updateCount);
  $("undoBtn").addEventListener("click",()=>{if(!undoStack.length){say("Nichts zum Rückgängigmachen vorhanden.");return;}$("sourceText").value=undoStack.pop();updateCount();});
  $("clearBtn").addEventListener("click",()=>{if($("sourceText").value){setText("");$("results").replaceChildren();say("Eingabefeld geleert.");}});
  $("pasteBtn").addEventListener("click",async()=>{try{const clip=await navigator.clipboard.readText();setText($("sourceText").value+clip);say("Text eingefügt.");}catch{say("Bitte im Textfeld lange drücken und „Einfügen“ wählen.");}});
  $("micBtn").addEventListener("click",()=>{
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Speech){say("Spracheingabe wird von diesem Browser nicht unterstützt. Nutze die Mikrofontaste deiner Tastatur.");return;}
    if(recognition){recognition.stop();recognition=null;return;}
    recognition=new Speech();recognition.lang=(allLanguages().find(x=>x.code===selectedOutputLanguage())||{speech:"de-DE"}).speech;recognition.interimResults=false;recognition.continuous=false;
    recognition.onstart=()=>say("Ich höre zu …");
    recognition.onresult=e=>{const spoken=e.results[0][0].transcript;setText(($("sourceText").value+" "+spoken).trim());say("Spracheingabe übernommen.");};
    recognition.onerror=()=>say("Mikrofon nicht verfügbar oder keine Berechtigung.");
    recognition.onend=()=>{recognition=null;};
    recognition.start();
  });

  function showEntries(target, entries, kind) {
    target.replaceChildren();
    if(!entries.length){const p=document.createElement("p");p.className="hint";p.textContent="Noch keine Einträge vorhanden.";target.append(p);return;}
    entries.forEach((entry,index)=>{
      const value=typeof entry==="string"?entry:entry.input;
      const row=document.createElement("div");row.className="entry";
      const p=document.createElement("p");p.textContent=value;
      const use=document.createElement("button");use.textContent="In Editor übernehmen";use.onclick=()=>{setText(value);document.querySelectorAll("dialog[open]").forEach(d=>d.close());window.scrollTo({top:0,behavior:"smooth"});};
      row.append(p,use);
      if(kind==="saved"){const del=document.createElement("button");del.textContent="Entfernen";del.onclick=()=>{const list=read(STORE.saved,[]);list.splice(index,1);write(STORE.saved,list);showEntries(target,list,kind);};row.append(del);}
      target.append(row);
    });
  }
  $("historyOpen").addEventListener("click",()=>{showEntries($("historyList"),read(STORE.history,[]),"history");$("historyDialog").showModal();});
  $("savedOpen").addEventListener("click",()=>{showEntries($("savedList"),read(STORE.saved,[]),"saved");$("savedDialog").showModal();});
  $("clearHistory").addEventListener("click",()=>{write(STORE.history,[]);showEntries($("historyList"),[],"history");});
  loadSettings();updateCount();
  if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();
