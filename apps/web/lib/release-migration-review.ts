export function reviewMigrations(files:readonly string[],applied:readonly string[]){
  const expected=files.filter(name=>name.endsWith(".sql")).sort();
  if(!expected.length || new Set(expected).size!==expected.length) throw Error("Invalid release migration inventory");
  const known=new Set(expected),present=new Set(applied);
  const missing=expected.filter(name=>!present.has(name));
  const unexpected=applied.filter(name=>!known.has(name));
  const gap=missing.length>0 && expected.slice(expected.indexOf(missing[0])+1).some(name=>present.has(name));
  const status=unexpected.length || gap || present.size!==applied.length
    ? "REVIEW_HISTORY" : !applied.length ? "EMPTY_HISTORY" : missing.length ? "PENDING_MIGRATIONS" : "MATCH";
  return {status,expected:expected.length,applied:applied.length,missing,unexpectedCount:unexpected.length,gap};
}
