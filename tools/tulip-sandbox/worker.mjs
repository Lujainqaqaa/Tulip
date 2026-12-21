const fields = ['paypal-transmission-id','paypal-transmission-sig','paypal-transmission-time','paypal-cert-url','paypal-auth-algo'];
export default {
  async fetch(req, env) {
    const fail = (status = 404) => new Response(null,{status});
    const path = new URL(req.url).pathname;
    if (!env.INBOX || !env.PULL_TOKEN || !env.HOOK_TOKEN) return fail(503);
    if (path === '/notify/' + env.HOOK_TOKEN && req.method === 'POST') {
      const headers = Object.fromEntries(fields.map(k=>[k,req.headers.get(k)]));
      if (fields.some(k=>!headers[k]) || !/^https:\/\/api(?:-m)?\.sandbox\.paypal\.com\/v1\/notifications\/certs\/[\w-]+$/.test(headers['paypal-cert-url'])) return fail(403);
      if (!req.headers.has('content-length') || Number(req.headers.get('content-length')) > 1048576) return fail(413);
      const body = await req.text();
      if (body.length > 1048576) return fail(413);
      try { if (!JSON.parse(body).event_type) return fail(400); } catch { return fail(400); }
      await env.INBOX.put(crypto.randomUUID(),JSON.stringify({headers,body}),{expirationTtl:86400});
      return fail(202);
    }
    if (req.headers.get('Authorization') !== 'Bearer '+env.PULL_TOKEN) return fail();
    if (path === '/inbox' && req.method === 'GET') {
      const {keys}=await env.INBOX.list({limit:10});
      const items=await Promise.all(keys.map(async ({name})=>({name,data:await env.INBOX.get(name,'json')})));
      return Response.json(items.filter(i=>i.data),{headers:{'Cache-Control':'no-store'}});
    }
    if (/^\/inbox\/[a-f0-9-]{36}$/.test(path) && req.method==='DELETE') {
      await env.INBOX.delete(path.slice(7));
      return fail(204);
    }
    return fail();
  }
};
