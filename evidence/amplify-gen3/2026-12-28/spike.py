"""Throwaway check: what each permission mistake looks like through the Amplify Gen 3 Data API (local stack)."""
import json, subprocess, urllib.request, urllib.error, uuid
U="http://localhost:3001"; K="hpk_v1.local"; APP="/tmp/kitchen-spike/app"
def call(m,p,body=None,jwt=None,cookie=None,prefer=None):
    h={"apikey":K,"content-type":"application/json","origin":"http://localhost:3000"}
    if jwt: h["authorization"]="Bearer "+jwt
    if cookie: h["cookie"]=cookie
    if prefer: h["prefer"]=prefer
    r=urllib.request.Request(U+p,method=m,headers=h,data=json.dumps(body).encode() if body is not None else None)
    try: x=urllib.request.urlopen(r)
    except urllib.error.HTTPError as e: x=e
    return x.status, x.read().decode(), x.headers
def user(n):
    e=f"{n}-{uuid.uuid4().hex[:6]}@example.com"; b={"email":e,"password":"Passw0rd!"+n,"name":n}
    s,t,h=call("POST","/auth/sign-up/email",b); s,t,h=call("POST","/auth/sign-in/email",b)
    c="; ".join(v.split(";")[0] for v in h.get_all("set-cookie") or [])
    s,t,_=call("GET","/auth/token",cookie=c); return json.loads(t)["token"]
def sql(name,q):
    r=subprocess.run(["aws","amplifygen3","local","migration","apply","--sql",q,"--migration-name",name],cwd=APP,capture_output=True,text=True)
    assert r.returncode==0,(r.stdout+r.stderr)[-600:]
a,b=user("shop-a"),user("shop-b"); P="return=representation"
def show(label):
    print("##",label)
    for who,j in (("shop A",a),("shop B",b),("signed out",None)):
        s,t,_=call("GET","/rest/orders?select=item,owner_id",jwt=j); print(f"  read as {who}: {s} {t}")
sql("create orders","create table public.orders(id bigint generated always as identity primary key, owner_id text not null default auth.uid(), item text not null, status text not null default 'new')")
show("1. no grant")
sql("grant orders","grant select,insert,update on public.orders to authenticated")
show("2. grant, no policy")
print("  insert as shop A:",*call("POST","/rest/orders",{"item":"pho"},a,prefer=P)[:2])
sql("open policy","create policy open_all on public.orders for all to authenticated using (true) with check (true)")
print("  insert A:",call("POST","/rest/orders",{"item":"pho"},a,prefer=P)[0],"insert B:",call("POST","/rest/orders",{"item":"banh mi"},b,prefer=P)[0])
show("3. policy 'to authenticated using (true)'")
sql("own rows","drop policy open_all on public.orders; create policy ins on public.orders for insert to authenticated with check ((select auth.uid())=owner_id); create policy upd on public.orders for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id)")
print("## 4. UPDATE policy without a SELECT policy\n  update as shop A:",*call("PATCH","/rest/orders?item=eq.pho",{"status":"done"},a,prefer=P)[:2])
sql("select own","create policy sel on public.orders for select to authenticated using ((select auth.uid())=owner_id)")
show("5. fixed"); print("  update as shop A:",*call("PATCH","/rest/orders?item=eq.pho",{"status":"done"},a,prefer=P)[:2])
print("  update A's order as shop B:",*call("PATCH","/rest/orders?item=eq.pho",{"status":"done"},b,prefer=P)[:2])
