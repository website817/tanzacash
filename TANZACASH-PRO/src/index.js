function json(data, status = 200) {
 return new Response(JSON.stringify(data), {status, headers: {"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/api/health") return json({ok:true, app:"TANZACASH", mode:"demonstration"});
  if (url.pathname === "/api/products" && request.method === "GET") {
   const {results} = await env.DB.prepare("SELECT id,name_en,name_sw,min_amount_tzs,max_amount_tzs,min_term_days,max_term_days FROM loan_products WHERE active=1").all();
   return json({products:results});
  }
  if (url.pathname.startsWith("/api/")) return json({error:"This demonstration API route is not enabled."},404);
  return env.ASSETS.fetch(request);
 }
};
