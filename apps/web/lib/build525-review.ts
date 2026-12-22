type Result={rows:unknown[];excluded:number;exceptions:number;windowTruncated:boolean};
export function nextReview(failures:number,result:Result|null){
  if(!Number.isInteger(failures)||failures<0||failures>2) throw Error("Invalid attempt");
  if(!result) return {outcome:failures===2?"paused":"retry",attempts:failures+1,
    minutes:[5,30,0][failures],checked:null};
  const review=!result.rows.length||result.excluded||result.exceptions||result.windowTruncated;
  return {outcome:review?"review":"clear",attempts:0,minutes:1440,checked:result.rows.length};
}
