// A successful data event alone may precede more requests; wait for idle as well.
export function createRecovery(onError:()=>void,onRecovered:()=>void){
 let failed=false,receivedData=false;
 return {
  error(){failed=true;receivedData=false;onError();},
  data(){if(failed)receivedData=true;},
  idle(){if(failed&&receivedData){failed=false;receivedData=false;onRecovered();}},
 };
}
