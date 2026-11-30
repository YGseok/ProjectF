import {spawn} from 'node:child_process';
import {once} from 'node:events';
await import('./build.mjs');
const url=`http://127.0.0.1:${Number(process.env.PORT||4173)}/`;
let running=false;
try{const response=await fetch(url,{signal:AbortSignal.timeout(1000)});running=response.ok&&(await response.text()).includes('<title>ProjectF');}catch{}
if(!running){const {server}=await import('./serve.mjs');if(!server.listening)await once(server,'listening');}
if(process.platform==='win32'){
 const browser=spawn('cmd.exe',['/d','/c','start','','chrome',url],{windowsHide:true,stdio:'ignore'});
 browser.on('error',()=>console.log(`Chrome에서 다음 주소를 여세요: ${url}`));
}else console.log(`Chrome에서 다음 주소를 여세요: ${url}`);
console.log(running?'이미 실행 중인 ProjectF 서버를 사용합니다.':'이 창을 열어두세요. 서버 종료: Ctrl+C');
