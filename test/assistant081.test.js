const {test}=require("node:test"),assert=require("node:assert/strict");
const {nativeRun}=require("../app/lesson-native");
const {telegram}=require("../app/telegram");
const fs=require("fs"),path=require("path"),os=require("os");
test("same window native replay verifies the result and stops before a different window",async()=>{
 let id="one",name="Open reports";const calls=[];
 const run=nativeRun({signal:new AbortController().signal,map:async()=>[{name,role:"button",target:{window:id}}],access:{run:async method=>{calls.push(method);return true}}});
 const check=async()=>{};
 await run({kind:"click",label:name},check);
 name="Report ready";
 await run({kind:"check",label:name},check);
 id="two";
 await assert.rejects(run({kind:"check",label:name},check),/Window changed/);
 assert.deepEqual(calls,["press","matches"]);
});
test("Telegram pairs by one-time code, ignores other senders and supports task and reminder only",async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"lui-tg-")),file=path.join(dir,"config");
 const saved=[],sent=[];let receive;
 const token="123456:"+"x".repeat(35);
 const request=async(url,options)=>{
 const method=url.split("/").at(-1);
 let result;
 if(method==="getMe")result={is_bot:true,username:"DemoLuiBot"};
 if(method==="getWebhookInfo")result={url:""};
 if(method==="getUpdates")result=await new Promise(resolve=>receive=resolve);
 if(method==="sendMessage"){sent.push(JSON.parse(options.body).chat_id);result=true}
 return {ok:true,json:async()=>({ok:true,result})};
 };
 const bot=telegram({file,request,vault:{isEncryptionAvailable:()=>true,encryptString:x=>Buffer.from(x)},add:item=>saved.push(item)});
 t.after(()=>{bot.stop();fs.rmSync(dir,{recursive:true,force:true})});
 const state=await bot.handle("connect",token);
 assert(!JSON.stringify(state).includes(token));
 const msg=(id,text,chat=42)=>({update_id:id,message:{chat:{id:chat,type:"private"},from:{id:chat},text}});
 receive([msg(1,"/start "+state.code),msg(2,"/task unauthorized",43),msg(3,"/task Buy milk"),msg(4,"/remind in 10 minutes to drink water"),msg(5,"/run something")]);
 await new Promise(setImmediate);
 assert.deepEqual(saved.map(x=>x.kind),["task","reminder"]);
 assert.deepEqual(sent,[42,42,42,42]);
 await bot.handle("disconnect");assert(!fs.existsSync(file));
});
