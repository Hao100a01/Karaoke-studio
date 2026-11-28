import type {NetworkInterfaceInfo} from 'node:os';
export interface LanAddress {name:string;address:string;url:string;virtual:boolean}
export function rankLanAddresses(interfaces:NodeJS.Dict<NetworkInterfaceInfo[]>,port:number):LanAddress[]{
  const result:LanAddress[]=[];
  for(const [name,entries] of Object.entries(interfaces))for(const entry of entries??[]){
    if(entry.family!=='IPv4'||entry.internal||entry.address.startsWith('169.254.')||entry.address.startsWith('127.')||entry.address==='0.0.0.0')continue;
    result.push({name,address:entry.address,url:`http://${entry.address}:${port}`,virtual:/vethernet|virtual|vmware|virtualbox|wsl|hyper-v|vpn|tap|tun\b|docker/i.test(name)});
  }
  const score=(item:LanAddress)=>(item.virtual?100:0)+(/wi-?fi|wireless|wlan/i.test(item.name)?0:/ethernet/i.test(item.name)?10:20);
  return result.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name));
}
