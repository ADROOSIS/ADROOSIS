/* ADROOSIS · entrega de la página en Cloudflare. Los archivos salen directo;
   aquí solo llega lo que no coincide con uno, como "/" o "/guias/". */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const ultimo = url.pathname.split('/').pop();
    let r;
    if (!ultimo) {
      url.pathname += 'index.html';
      r = await env.ASSETS.fetch(new Request(url, req));
    } else if (!ultimo.includes('.')) {
      const barra = new URL(url);
      barra.pathname += '/index.html';
      const existe = await env.ASSETS.fetch(new Request(barra, { method: 'HEAD' }));
      if (existe.ok) {
        // Ruta relativa a este sitio: "//otra.com" no debe sacar a nadie de aquí
        return new Response(null, { status: 301, headers: { Location: `${url.pathname.replace(/^\/+/, '/')}/${url.search}` } });
      }
    }
    r ??= new Response('No encontrado', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    // Las copias de prueba no deben salir en Google
    if (!url.hostname.endsWith('.workers.dev')) return r;
    r = new Response(r.body, r);
    r.headers.set('X-Robots-Tag', 'noindex');
    return r;
  },
};
