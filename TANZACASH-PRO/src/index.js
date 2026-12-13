const headers = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
const json = (data, status=200, extra={}) => new Response(JSON.stringify(data), {status, headers:{...headers,...extra}});
const id = () => crypto.randomUUID();
const text = v => String(v ?? "").trim();
const cookie = req => Object.fromEntries((req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf("=");return i<0?[x,""]:[x.slice(0,i),x.slice(i+1)]}));
const enc = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const dec = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
async function hashPassword(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},material,256);
  return enc(bits);
}
async function passwordRecord(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {salt:enc(salt), hash:await hashPassword(password,salt)};
}
async function verifyPassword(password, salt, expected) {
  return (await hashPassword(password,dec(salt))) === expected;
}
async function audit(env, actor, event, details={}) {
  await env.DB.prepare("INSERT INTO audit_events (id,actor_type,actor_id,event_type,details_json) VALUES (?,?,?,?,?)")
    .bind(id(),"admin",actor,event,JSON.stringify(details)).run();
}
async function adminSession(req, env) {
  const token = cookie(req).tanza_admin;
  if (!token) return null;
  return env.DB.prepare("SELECT s.token,a.id,a.email,a.name,a.role FROM admin_sessions s JOIN admin_users a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at > datetime('now') AND a.active=1")
    .bind(await shaToken(token)).first();
}
async function shaToken(token) {
  const b = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  return enc(b);
}
const setCookie = token => `tanza_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`;
const clearCookie = "tanza_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
async function body(req) { try { return await req.json(); } catch { return {}; } }
function csv(rows) {
  if (!rows.length) return "";
  const keys=Object.keys(rows[0]);
  const q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
  return [keys.join(","),...rows.map(r=>keys.map(k=>q(r[k])).join(","))].join("\r\n");
}
async function route(req, env) {
  const u=new URL(req.url), p=u.pathname, method=req.method;
  if (p==="/api/health") return json({ok:true,app:"TANZACASH",mode:"admin-backend"});
  if (p==="/api/admin/setup" && method==="POST") {
    const b=await body(req), setup=text(b.setup_key), email=text(b.email).toLowerCase(), password=text(b.password), name=text(b.name)||"Administrator";
    if (!env.ADMIN_SETUP_KEY || setup!==env.ADMIN_SETUP_KEY) return json({error:"Invalid setup key."},403);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length<12) return json({error:"Use a valid email and a password of at least 12 characters."},400);
    const exists=await env.DB.prepare("SELECT id FROM admin_users LIMIT 1").first();
    if (exists) return json({error:"Initial setup is already complete. Ask an existing administrator to add another admin."},409);
    const rec=await passwordRecord(password), adminId=id();
    await env.DB.prepare("INSERT INTO admin_users(id,email,name,password_salt,password_hash,role) VALUES(?,?,?,?,?,'owner')")
      .bind(adminId,email,name,rec.salt,rec.hash).run();
    await audit(env,adminId,"admin.initial_setup",{email});
    return json({ok:true,message:"Administrator created. Sign in now."},201);
  }
  if (p==="/api/admin/login" && method==="POST") {
    const b=await body(req), email=text(b.email).toLowerCase(), password=text(b.password);
    const a=await env.DB.prepare("SELECT * FROM admin_users WHERE email=? AND active=1").bind(email).first();
    if (!a || !(await verifyPassword(password,a.password_salt,a.password_hash))) return json({error:"Email or password is incorrect."},401);
    const token=enc(crypto.getRandomValues(new Uint8Array(32))), tokenHash=await shaToken(token);
    await env.DB.prepare("INSERT INTO admin_sessions(token_hash,admin_id,expires_at) VALUES(?,?,datetime('now','+8 hours'))").bind(tokenHash,a.id).run();
    await audit(env,a.id,"admin.login",{});
    return json({ok:true,admin:{name:a.name,email:a.email,role:a.role}},200,{"set-cookie":setCookie(token)});
  }
  if (p==="/api/admin/logout" && method==="POST") {
    const token=cookie(req).tanza_admin;
    if (token) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await shaToken(token)).run();
    return json({ok:true},200,{"set-cookie":clearCookie});
  }
  if (!p.startsWith("/api/admin/")) return null;
  const admin=await adminSession(req,env);
  if (!admin) return json({error:"Administrator sign-in required."},401);
  if (p==="/api/admin/me" && method==="GET") return json({admin:{id:admin.id,name:admin.name,email:admin.email,role:admin.role}});
  if (p==="/api/admin/overview" && method==="GET") {
    const [customers,apps,pending,approved,repayments,paid,products,recent]=await Promise.all([
      env.DB.prepare("SELECT COUNT(*) n FROM customers").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM loan_applications").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM loan_applications WHERE status IN ('submitted','under_review')").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM loan_applications WHERE status='approved'").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM repayments WHERE status='overdue'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(amount_tzs),0) n FROM repayments WHERE status='paid'").first(),
      env.DB.prepare("SELECT COUNT(*) n FROM loan_products").first(),
      env.DB.prepare("SELECT la.id,la.amount_tzs,la.status,la.created_at,c.full_name,c.phone FROM loan_applications la JOIN customers c ON c.id=la.customer_id ORDER BY la.created_at DESC LIMIT 8").all()
    ]);
    return json({stats:{customers:customers.n,applications:apps.n,pending:pending.n,approved:approved.n,overdue:repayments.n,repayments_paid:paid.n,products:products.n},recent:recent.results});
  }
  if (p==="/api/admin/customers" && method==="GET") {
    const q=`%${text(u.searchParams.get("q"))}%`;
    const r=await env.DB.prepare("SELECT c.*,COUNT(la.id) application_count FROM customers c LEFT JOIN loan_applications la ON la.customer_id=c.id WHERE c.full_name LIKE ? OR c.phone LIKE ? OR COALESCE(c.email,'') LIKE ? GROUP BY c.id ORDER BY c.created_at DESC LIMIT 300").bind(q,q,q).all();
    return json({customers:r.results});
  }
  if (p==="/api/admin/applications" && method==="GET") {
    const status=text(u.searchParams.get("status"));
    const sql="SELECT la.*,c.full_name,c.phone,c.email,lp.name_en,lp.name_sw FROM loan_applications la JOIN customers c ON c.id=la.customer_id JOIN loan_products lp ON lp.id=la.product_id "+(status?"WHERE la.status=? ":"")+"ORDER BY la.created_at DESC LIMIT 500";
    const r=status?await env.DB.prepare(sql).bind(status).all():await env.DB.prepare(sql).all();
    return json({applications:r.results});
  }
  const appMatch=p.match(/^\/api\/admin\/applications\/([^/]+)$/);
  if (appMatch && method==="PATCH") {
    const b=await body(req), status=text(b.status), allowed=["submitted","under_review","approved","rejected","cancelled"];
    if (!allowed.includes(status)) return json({error:"Invalid application status."},400);
    const result=await env.DB.prepare("UPDATE loan_applications SET status=? WHERE id=?").bind(status,appMatch[1]).run();
    if (!result.meta?.changes) return json({error:"Application not found."},404);
    await audit(env,admin.id,"application.status_changed",{application_id:appMatch[1],status,notes:text(b.notes)});
    return json({ok:true});
  }
  if (p==="/api/admin/products" && method==="GET") {
    const r=await env.DB.prepare("SELECT * FROM loan_products ORDER BY name_en").all(); return json({products:r.results});
  }
  if (p==="/api/admin/products" && (method==="POST" || method==="PUT")) {
    const b=await body(req), name=text(b.name_en), sw=text(b.name_sw), min=Number(b.min_amount_tzs), max=Number(b.max_amount_tzs), minDays=Number(b.min_term_days), maxDays=Number(b.max_term_days);
    if (!name||!sw||!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min<1||max<min||!Number.isInteger(minDays)||!Number.isInteger(maxDays)||minDays<1||maxDays<minDays) return json({error:"Check product names, amounts and term limits."},400);
    const productId=text(b.id)||id(), active=b.active?1:0;
    await env.DB.prepare("INSERT INTO loan_products(id,name_en,name_sw,min_amount_tzs,max_amount_tzs,min_term_days,max_term_days,active) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name_en=excluded.name_en,name_sw=excluded.name_sw,min_amount_tzs=excluded.min_amount_tzs,max_amount_tzs=excluded.max_amount_tzs,min_term_days=excluded.min_term_days,max_term_days=excluded.max_term_days,active=excluded.active")
      .bind(productId,name,sw,min,max,minDays,maxDays,active).run();
    await audit(env,admin.id,"product.saved",{product_id:productId});
    return json({ok:true,id:productId});
  }
  if (p==="/api/admin/repayments" && method==="GET") {
    const r=await env.DB.prepare("SELECT r.*,la.amount_tzs loan_amount,c.full_name,c.phone FROM repayments r JOIN loan_applications la ON la.id=r.application_id JOIN customers c ON c.id=la.customer_id ORDER BY r.due_date DESC LIMIT 500").all();
    return json({repayments:r.results});
  }
  const repMatch=p.match(/^\/api\/admin\/repayments\/([^/]+)$/);
  if (repMatch && method==="PATCH") {
    const b=await body(req), status=text(b.status);
    if (!["scheduled","paid","overdue"].includes(status)) return json({error:"Invalid repayment status."},400);
    const r=await env.DB.prepare("UPDATE repayments SET status=? WHERE id=?").bind(status,repMatch[1]).run();
    if (!r.meta?.changes) return json({error:"Repayment not found."},404);
    await audit(env,admin.id,"repayment.status_changed",{repayment_id:repMatch[1],status});
    return json({ok:true});
  }
  if (p==="/api/admin/reports" && method==="GET") {
    const apps=await env.DB.prepare("SELECT la.id,c.full_name,c.phone,lp.name_en product,la.amount_tzs,la.term_days,la.status,la.created_at FROM loan_applications la JOIN customers c ON c.id=la.customer_id JOIN loan_products lp ON lp.id=la.product_id ORDER BY la.created_at DESC").all();
    if (u.searchParams.get("format")==="csv") return new Response(csv(apps.results),{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":"attachment; filename=tanzacash-applications.csv","cache-control":"no-store"}});
    return json({applications:apps.results});
  }
  if (p==="/api/admin/audit" && method==="GET") {
    const r=await env.DB.prepare("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 200").all(); return json({events:r.results});
  }
  if (p==="/api/admin/settings" && method==="GET") return json({language:"sw",currency:"TZS",fee_model:"Not enabled"});
  return json({error:"Admin endpoint not found."},404);
}
export default {
 async fetch(request,env) {
  const url=new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    try {
      const response=await route(request,env);
      if (response) return response;
      if (url.pathname==="/api/products" && request.method==="GET") {
        const r=await env.DB.prepare("SELECT id,name_en,name_sw,min_amount_tzs,max_amount_tzs,min_term_days,max_term_days FROM loan_products WHERE active=1").all();
        return json({products:r.results});
      }
      return json({error:"API route not found."},404);
    } catch(e) { return json({error:"Server error. Check Worker logs.",detail:env.ENVIRONMENT==="development"?String(e):undefined},500); }
  }
  return env.ASSETS.fetch(request);
 }
};
