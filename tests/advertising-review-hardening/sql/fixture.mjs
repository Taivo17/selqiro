import fs from 'node:fs';
import path from 'node:path';
import {setup as setupLink,root} from '../../advertising-link-safety/sql/fixture.mjs';
export * from '../../advertising-link-safety/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-review-hardening-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const parts=['00_terminal_conflicts.sql'];
export async function setup(db,{upgrade=true}={}){
  await setupLink(db);
  if(upgrade)await db.exec(read('changes.sql'));
}
