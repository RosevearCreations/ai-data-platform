export const OPERATIONS_PAGE_SIZE=25;
export function paginateOperations<T>(items:readonly T[],requested:unknown){
 const pages=Math.max(1,Math.ceil(items.length/OPERATIONS_PAGE_SIZE));
 const parsed=typeof requested==="string"&&/^\d{1,9}$/.test(requested)?Number(requested):1;
 const page=Math.min(pages,Math.max(1,parsed));
 const start=(page-1)*OPERATIONS_PAGE_SIZE;
 return {page,pages,total:items.length,first:items.length?start+1:0,last:Math.min(start+OPERATIONS_PAGE_SIZE,items.length),items:items.slice(start,start+OPERATIONS_PAGE_SIZE)};
}
