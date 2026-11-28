import { expect,test } from 'vitest';
import { createServer } from '../packages/backend/src/index';
import { ServerStateSchema,EventEnvelopeSchema } from '../packages/protocol/src/index';
test('actual backend state conforms to canonical cross-platform protocol',async()=>{
  const token='protocol-integration-host-token-123456';
  const server=createServer({databasePath:':memory:',hostToken:token});
  try {
    const response=await server.app.inject({url:'/api/v1/state',headers:{authorization:`Bearer ${token}`}});
    expect(response.statusCode).toBe(200);
    const state=ServerStateSchema.parse(response.json());
    expect(state.player.state).toBe('IDLE');
    expect(EventEnvelopeSchema.safeParse({eventId:crypto.randomUUID(),timestamp:new Date().toISOString(),sessionId:crypto.randomUUID(),schemaVersion:1,revision:state.revision,data:state}).success).toBe(true);
    expect(ServerStateSchema.safeParse({...state,revision:-1}).success).toBe(false);
  }finally{await server.close();}
});
