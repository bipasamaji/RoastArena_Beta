const fs = require('fs');
const WebSocket = require('ws');

async function testMatchmaking() {
  // 1. We need to create a test token or fetch one.
  // Since we don't have OTP easily, maybe we can use the JWT secret to sign a token?
  // Let's just create a token using `jsonwebtoken` library.
  const jwt = require('jsonwebtoken');
  const payload1 = {
    sub: "user-1",
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    iss: "rhy-api",
    aud: "rhy-clients"
  };
  const payload2 = {
    sub: "user-2",
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    iss: "rhy-api",
    aud: "rhy-clients"
  };
  const secret = "rhy-gaming-secret-key-sdfkgjhsdkfgjhsdfoidshnlsdgh";
  
  const token1 = jwt.sign(payload1, secret, { keyid: "rhy-key-1" });
  const token2 = jwt.sign(payload2, secret, { keyid: "rhy-key-1" });

  const ws1 = new WebSocket(`ws://localhost:8081/ws?token=${token1}`);
  const ws2 = new WebSocket(`ws://localhost:8081/ws?token=${token2}`);

  ws1.on('open', () => {
    console.log('WS1 connected');
    ws1.send(JSON.stringify({ type: "find_match" }));
  });
  
  ws2.on('open', () => {
    console.log('WS2 connected');
    ws2.send(JSON.stringify({ type: "find_match" }));
  });

  ws1.on('message', (data) => console.log('WS1 msg:', data.toString()));
  ws2.on('message', (data) => console.log('WS2 msg:', data.toString()));

  ws1.on('close', (code, reason) => console.log('WS1 closed:', code, reason.toString()));
  ws2.on('close', (code, reason) => console.log('WS2 closed:', code, reason.toString()));
  
  setTimeout(() => {
    ws1.close();
    ws2.close();
  }, 3000);
}

testMatchmaking().catch(console.error);
