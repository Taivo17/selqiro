// Upgrade the exact accepted review installation in an isolated native database.
import fs from 'node:fs';
import path from 'node:path';
import {setup as setupReview,root} from '../../advertising-review/sql/fixture.mjs';
export * from '../../advertising-review/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-review-decision-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export async function setup(db,{upgrade=true}={}){
 await setupReview(db);
 if(upgrade)await db.exec(read('changes.sql'));
}
