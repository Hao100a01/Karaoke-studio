import {test,expect} from 'vitest';
import type {NetworkInterfaceInfo} from 'node:os';
import {rankLanAddresses} from '../packages/shared/src/lan-addresses';
test('QR defaults to Wi-Fi instead of first WSL/link-local adapter',()=>{
  const entry=(address:string)=>({address,family:'IPv4',internal:false}) as NetworkInterfaceInfo;
  const ranked=rankLanAddresses({'vEthernet (WSL)':[entry('192.168.160.1')],'Ethernet 2':[entry('169.254.10.1')],'Wi-Fi 3':[entry('10.0.4.253')]},3210);
  expect(ranked.map(x=>x.address)).toEqual(['10.0.4.253','192.168.160.1']);
  expect(ranked[0]?.url).toBe('http://10.0.4.253:3210');
});
