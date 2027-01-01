import assert from "node:assert/strict";

/** Synthetic listings on the disposable local PostgreSQL connection only. */
export async function narrow({db,device,ids,rpc,area,panel}) {
  const {page,context,press,go} = await device(320);
  const scope = panel(page);
  const link = id => scope.locator('a[href="/v2/listing/'+id+'"]');
  const button = name => scope.getByRole("button",{name,exact:true});
  const expectWidth = async () => {
    assert.ok(await scope.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
  };
  try {
    await db.query(`INSERT INTO public.listings(id,identity_id,user_id,status,title,price_kind,price_amount,currency,
      price_revision,country,city)
      SELECT n,$1,$2,'active',n::text||repeat('W',72),'fixed',8900,'EUR',1,'EE','Tallinn'
      FROM generate_series(82001,82013) n`,[ids.otherIdentity,ids.otherUser]);
    for (let id=82001; id<=82013; id++) {
      const result = await rpc({p_user_id:ids.user,p_identity_id:ids.identity,p_action:"save",p_listing_id:String(id),p_cursor:null});
      assert.equal(result.saved,true);
    }
    await go(area+"#my-area-saved");
    await link(82013).waitFor();
    assert.equal(await scope.locator("li").count(),12);
    await expectWidth();
    await press(button("Järgmine leht"));
    await link(82001).waitFor();
    assert.equal(await scope.locator("li").count(),1);
    await expectWidth();
    await press(button("Eelmine leht"));
    await link(82013).waitFor();
    assert.equal(await scope.locator("li").count(),12);
    console.log("PASS 320px touch page 1 → 2 → 1, thirteen long titles");

    // Commit one removal, but lose the response. The recovery button must only read.
    let removals = 0;
    await page.route("**/rest/v1/rpc/saved_listings_v1",async route=>{
      const req = route.request();
      if (req.method()!=="POST" || req.postDataJSON().p_action!=="remove") return route.fallback();
      removals++;
      const result = await rpc(req.postDataJSON());
      assert.equal(result.saved,false);
      return route.abort("failed");
    });
    await press(scope.getByRole("button",{name:/^Eemalda „82013/}));
    await scope.getByRole("alert").waitFor();
    await press(button("Kontrolli nimekirja"));
    await link(82012).waitFor();
    assert.equal(await link(82013).count(),0);
    assert.equal(await scope.locator("li").count(),12);
    assert.equal(removals,1);
    console.log("PASS uncertain removal, one write followed by a read");

    // Set an imminent real listing deadline, signal a changed visibility scope and
    // verify its disappearance while the page remains open with no manual reload.
    await db.query("UPDATE public.listings SET active_until=clock_timestamp()+interval '3 seconds' WHERE id=82012");
    await page.evaluate(()=>window.dispatchEvent(new StorageEvent("storage",{key:"selqiro:provider-hidden-version"})));
    await page.waitForFunction(()=>{
      const stamp = document.querySelector('#my-area-saved a[href="/v2/listing/82012"] time')?.dateTime;
      return stamp && Date.parse(stamp)-Date.now()<6000;
    });
    await link(82012).waitFor({state:"detached"});
    assert.equal(await scope.locator("li").count(),11);
    await expectWidth();
    console.log("PASS earlier listing deadline removes a row from the open panel");
  } catch (error) {
    console.error("Narrow panel", (await scope.innerText({timeout:1500}).catch(()=>"")).slice(0,350));
    throw error;
  } finally {
    await context.close();
    await db.query("DELETE FROM public.listings WHERE id BETWEEN 82001 AND 82013");
  }
}
