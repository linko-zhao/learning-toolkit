const net = require('node:net');
const http = require('node:http');
const https = require('node:https');
const blocked = () => { throw new Error('T10_NETWORK_BLOCKED'); };
net.connect = net.createConnection = blocked;
net.Socket.prototype.connect = blocked;
http.request = http.get = https.request = https.get = blocked;
