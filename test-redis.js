const { createClient } = require('redis');

(async () => {
  console.log('Testing Redis connection...');

  const client = createClient({
    url: 'redis://localhost:6379',
    socket: {
      connectTimeout: 5000,
    },
  });

  client.on('error', (err) => {
    console.log('❌ Redis Error:', err.message);
  });

  try {
    await client.connect();
    console.log('✅ Redis connected successfully');

    const pong = await client.ping();
    console.log('✅ PING response:', pong);

    await client.disconnect();
    console.log('✅ Redis disconnected');
    process.exit(0);
  } catch (error) {
    console.log('❌ Redis connection failed:', error.message);
    console.log('   Redis may not be installed or running');
    console.log('   To install: brew install redis');
    console.log('   To start: brew services start redis');
    process.exit(1);
  }
})();
