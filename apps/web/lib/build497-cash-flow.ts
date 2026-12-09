export type CashFlowInput={openingCents:number;monthlyIncomeCents:number;monthlyExpensesCents:number;monthlyDebtCents:number;reserveCents:number;months:number;incomeChangePercent:number;expenseChangePercent:number};
export function parseCashAmount(value:unknown):number|null{
 if(typeof value!=="string"||!/^\d{1,9}(\.\d{1,2})?$/.test(value))return null;
 const [whole,fraction=""]=value.split(".");
 return Number(whole)*100+Number(fraction.padEnd(2,"0"));
}
export function forecastCashFlow(input:CashFlowInput){
 for(const key of ["openingCents","monthlyIncomeCents","monthlyExpensesCents","monthlyDebtCents","reserveCents"] as const){if(!Number.isSafeInteger(input[key])||input[key]<0||input[key]>99999999999)throw Error("invalid_cash_amount");}
 if(!Number.isInteger(input.months)||input.months<1||input.months>24)throw Error("invalid_forecast_horizon");
 for(const n of [input.incomeChangePercent,input.expenseChangePercent])if(!Number.isInteger(n)||n< -100||n>200)throw Error("invalid_scenario_change");
 const income=Math.round(input.monthlyIncomeCents*(100+input.incomeChangePercent)/100);
 const expenses=Math.round(input.monthlyExpensesCents*(100+input.expenseChangePercent)/100);
 const net=income-expenses-input.monthlyDebtCents;
 let balance=input.openingCents;
 const rows=Array.from({length:input.months},(_,i)=>{const opening=balance;balance+=net;return {month:i+1,openingCents:opening,incomeCents:income,expensesCents:expenses,debtCents:input.monthlyDebtCents,netCents:net,closingCents:balance,reserveGapCents:Math.max(0,input.reserveCents-balance)};});
 return {rows,closingCents:balance,netCents:net,firstReserveBreach:rows.find(r=>r.reserveGapCents>0)?.month??null,firstNegativeBalance:rows.find(r=>r.closingCents<0)?.month??null,minimumBalanceCents:Math.min(input.openingCents,...rows.map(r=>r.closingCents)),additionalFundingCents:Math.max(0,input.reserveCents-Math.min(input.openingCents,...rows.map(r=>r.closingCents))),currency:"CAD",actualLedgerImported:false};
}
