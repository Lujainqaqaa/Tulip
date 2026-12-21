import {setTimeout as delay} from 'node:timers/promises';
const origin = process.env.TULIP_WORKER;
const token = process.env.TULIP_PULL_TOKEN;
if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(origin) || !token) throw Error('Sandbox worker configuration required');
const headers = {Authorization:'Bearer '+token};
while (true) {
  try {
    const r=await fetch(origin+'/inbox',{headers,redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!r.ok) throw Error();
    for (const {name,data} of await r.json()) {
      if(!/^[a-f0-9-]{36}$/.test(name)) continue;
      const signed={'Content-Type':'application/json'};
      for(const k of ['paypal-transmission-id','paypal-transmission-sig','paypal-transmission-time','paypal-cert-url','paypal-auth-algo']) signed[k]=data.headers[k];
      if(!/^https:\/\/api(?:-m)?\.sandbox\.paypal\.com\/v1\/notifications\/certs\/[\w-]+$/.test(signed['paypal-cert-url'])) continue;
      const result=await fetch('https://localhost:59579/plugins/paypalcommerce/webhook',{method:'POST',headers:signed,body:data.body,redirect:'error',signal:AbortSignal.timeout(25000)});
      if(result.ok) await fetch(origin+'/inbox/'+name,{method:'DELETE',headers,redirect:'error',signal:AbortSignal.timeout(10000)});
    }
  } catch {console.warn('Sandbox inbox unavailable. Retrying.');}
  await delay(15000);
}
