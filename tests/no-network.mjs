import net from 'node:net';
import dns from 'node:dns';

const blocked = () => { throw new Error('Network access is forbidden in validator tests'); };
net.Socket.prototype.connect = blocked;
net.connect = blocked;
net.createConnection = blocked;
dns.lookup = blocked;
globalThis.fetch = blocked;
