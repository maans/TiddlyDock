// google.script.run as a promise, with the wiki session when there is one.
module.exports=session=>(method,payload)=>new Promise((ok,no)=>{
 const run=window.google.script.run.withSuccessHandler(ok).withFailureHandler(no);
 run[method==='dockLargeCommitPrototype'?'labLargeCommit':method](session?{...payload,session}:payload);
});
