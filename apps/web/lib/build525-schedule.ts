import {withUserDatabase} from "./database";
import {readLedgerInTransaction} from "./build520-currency-ledger-database";
import {nextReview} from "./build525-review";

export function ledgerSchedule(user:string,action:"read"|"start"|"run"|"pause"|"resume"){
  return withUserDatabase(user,async c=>{
    const role=await c.query("select app.current_master_sysop_role() as role");
    if(role.rows[0]?.role!=="owner") throw Error("Owner required");
    if(action==="start") await c.query("insert into app.ledger_reviews(actor) values($1) on conflict do nothing",[user]);
    if(action==="pause") await c.query("update app.ledger_reviews set outcome='paused' where actor=$1 and outcome<>'paused'",[user]);
    if(action==="resume") await c.query("update app.ledger_reviews set outcome='pending',attempts=0,due_at=now() where actor=$1 and outcome='paused'",[user]);
    if(action==="run"){
      const job=await c.query<{attempts:number}>(`select attempts from app.ledger_reviews
        where actor=$1 and outcome<>'paused' and due_at<=now() for update skip locked`,[user]);
      if(job.rows.length){
        await c.query("savepoint ledger_read");
        const result=await readLedgerInTransaction(c).catch(async()=>{
          await c.query("rollback to savepoint ledger_read");
          return null;
        });
        const step=nextReview(job.rows[0].attempts,result);
        await c.query(`update app.ledger_reviews set last_run=clock_timestamp(),
          due_at=clock_timestamp()+$2::int*interval '1 minute', outcome=$3,attempts=$4,checked=$5 where actor=$1`,
          [user,step.minutes,step.outcome,step.attempts,step.checked]);
      }
    }
    return (await c.query<{due_at:Date;last_run:Date|null;outcome:string;attempts:number;checked:number|null}>(
      "select due_at,last_run,outcome,attempts,checked from app.ledger_reviews where actor=$1",[user])).rows[0];
  });
}
